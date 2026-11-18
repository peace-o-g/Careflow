"""
SQLAlchemy engine/session setup.

Uses SQLite for local development (per project requirements). Swapping to
another database later (e.g. PostgreSQL/MySQL) only requires changing
DATABASE_URL in .env — no other code in this file needs to change, since
SQLAlchemy abstracts the dialect.
"""
from __future__ import annotations

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from config import settings

connect_args = {"check_same_thread": False} if settings.DATABASE_URL.startswith("sqlite") else {}

engine = create_engine(settings.DATABASE_URL, connect_args=connect_args)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


def get_db():
    """FastAPI dependency that yields a DB session and always closes it."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db() -> None:
    """Create all tables if they do not already exist."""
    # Importing models here (rather than at module load time) avoids a
    # circular import between database.py and models.py.
    import models  # noqa: F401

    Base.metadata.create_all(bind=engine)
