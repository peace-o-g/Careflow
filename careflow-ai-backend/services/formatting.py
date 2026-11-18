def avatar_initials(name: str) -> str:
    parts = [p for p in name.strip().split(" ") if p]
    return "".join(p[0] for p in parts[:2]).upper()
