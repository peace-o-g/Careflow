"""
Generates short, human-readable primary keys consistent with the frontend's
original mock-data convention (P001, D7, F9, DP9, PR029, E7, N11, U1, ...)
instead of opaque UUIDs — purely cosmetic, but keeps the demo data readable
on screen and in /docs.
"""
from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session


def generate_next_id(db: Session, model, prefix: str, width: int = 0) -> str:
    rows = db.execute(select(model.id).where(model.id.like(f"{prefix}%"))).scalars().all()
    max_n = 0
    for existing_id in rows:
        suffix = existing_id[len(prefix):]
        if suffix.isdigit():
            max_n = max(max_n, int(suffix))
    next_n = max_n + 1
    number = str(next_n).zfill(width) if width else str(next_n)
    return f"{prefix}{number}"
