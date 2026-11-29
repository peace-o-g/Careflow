"""
FastAPI dependencies: current-user extraction from a Bearer JWT, and a
require_roles(...) factory for simple role-based access control.
"""
from __future__ import annotations

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from hashlib import sha256

import models
from database import get_db
from enums import Role
from services.security import TokenError, decode_access_token

bearer_scheme = HTTPBearer(
    auto_error=False,
    description="Paste the accessToken returned by POST /api/auth/login",
)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> models.User:
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated. Include 'Authorization: Bearer <token>'.",
        )
    try:
        payload = decode_access_token(credentials.credentials)
    except TokenError as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=str(exc)) from exc

    if db.get(models.RevokedSession, sha256(credentials.credentials.encode()).hexdigest()):
        raise HTTPException(401, "Session has ended. Sign in again.")
    user_id = payload.get("sub")
    user = db.get(models.User, user_id) if user_id else None
    if user is None or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Account no longer exists or is inactive.",
        )
    return user


def require_roles(*allowed_roles: Role | str):
    """Usage: Depends(require_roles(Role.ADMIN, Role.DOCTOR))"""
    allowed = {r.value if hasattr(r, "value") else r for r in allowed_roles}

    def _dependency(current_user: models.User = Depends(get_current_user)) -> models.User:
        role_value = current_user.role.value if hasattr(current_user.role, "value") else current_user.role
        if role_value not in allowed:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=(
                    f"Your role ({role_value}) is not permitted to perform this action. "
                    f"Allowed roles: {', '.join(sorted(allowed))}."
                ),
            )
        return current_user

    return _dependency
