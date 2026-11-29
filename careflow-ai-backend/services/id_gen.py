"""Compact random identifiers avoid scanning tables or racing on MAX(id)."""
from secrets import token_hex


def generate_next_id(db, model, prefix: str, width: int = 0) -> str:
    return prefix + token_hex(7)[:16 - len(prefix)]
