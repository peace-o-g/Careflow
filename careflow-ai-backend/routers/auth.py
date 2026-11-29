"""
Authentication endpoints.

POST /api/auth/login   — email + password + role -> JWT + user profile
POST /api/auth/logout  — revoke this session until its signed token expires.
GET  /api/auth/me      — resolve the current token back into a user profile
                         (used to restore a session after a page refresh).
POST /api/auth/register — Admin-only: create a new staff login.
"""
from __future__ import annotations

from hashlib import sha256
from time import time
from fastapi.security import HTTPAuthorizationCredentials
from services.deps import bearer_scheme
from services.security import decode_access_token

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

import models
from database import get_db
from enums import Role
from schemas import AuthUserOut, LoginRequest, RegisterUserRequest, SimpleOk, TokenResponse
from services.deps import get_current_user, require_roles
from services.formatting import avatar_initials
from services.id_gen import generate_next_id
from services.security import create_access_token, hash_password, verify_password

router = APIRouter(prefix="/auth", tags=["auth"])


def _user_to_auth_out(user: models.User) -> AuthUserOut:
    return AuthUserOut(
        id=user.id,
        name=user.name,
        email=user.email,
        role=user.role,
        avatar_initials=avatar_initials(user.name),
    )


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == payload.email.lower()).first()

    # Always run verify_password even on a missing user (against a dummy
    # hash) so that response timing doesn't reveal whether the email exists.
    dummy_hash = "$2b$12$CG6xRi3I0E1hLQyf4a6o5OQ0n3o8y2b7o9mG6o4r0m8sVYQ2h0m1u"
    ok = verify_password(payload.password, user.hashed_password if user else dummy_hash)

    if not user or not ok:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is disabled.")
    if user.role.value != payload.role.value:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"That account is registered as {user.role.value}, not {payload.role.value}.",
        )

    token = create_access_token(subject=user.id, extra_claims={"role": user.role.value})
    return TokenResponse(token=token, user=_user_to_auth_out(user))


@router.post("/logout", response_model=SimpleOk)
def logout(credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
           _user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    raw = credentials.credentials
    db.query(models.RevokedSession).filter(models.RevokedSession.expires_at <= int(time())).delete()
    db.merge(models.RevokedSession(token_hash=sha256(raw.encode()).hexdigest(),
                                   expires_at=decode_access_token(raw)["exp"]))
    db.commit()
    return SimpleOk()


@router.get("/me", response_model=AuthUserOut)
def me(current_user: models.User = Depends(get_current_user)):
    return _user_to_auth_out(current_user)


@router.post(
    "/register",
    response_model=AuthUserOut,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles(Role.ADMIN))],
)
def register(payload: RegisterUserRequest, db: Session = Depends(get_db)):
    if len(payload.password.encode("utf-8")) > 72:
        raise HTTPException(422, "Password must be at most 72 UTF-8 bytes.")
    existing = db.query(models.User).filter(models.User.email == payload.email.lower()).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already registered.")

    if payload.doctor_profile_id:
        doctor = db.get(models.Doctor, payload.doctor_profile_id)
        if doctor is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="doctorProfileId not found.")

    user = models.User(
        id=generate_next_id(db, models.User, "U"),
        name=payload.name,
        email=payload.email.lower(),
        hashed_password=hash_password(payload.password),
        role=payload.role,
        doctor_profile_id=payload.doctor_profile_id,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return _user_to_auth_out(user)
