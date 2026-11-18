"""
Parsing helpers for the free-text vital-sign values the UI stores
("88 bpm", "37.8°C", "142/92", "95%").
"""
from __future__ import annotations

import re

_NUM = re.compile(r"-?\d+(?:\.\d+)?")


def first_number(raw: str) -> float | None:
    m = _NUM.search(raw or "")
    return float(m.group(0)) if m else None


def parse_blood_pressure(raw: str) -> tuple[float, float] | None:
    """'142/92' -> (142.0, 92.0)"""
    nums = _NUM.findall(raw or "")
    if len(nums) >= 2:
        return float(nums[0]), float(nums[1])
    return None
