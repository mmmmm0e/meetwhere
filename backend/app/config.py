import math
import os
from pathlib import Path

DATA_DIR = Path(__file__).resolve().parents[2] / "data"


def transfer_minutes() -> float:
    value = float(os.getenv("MEETWHERE_TRANSFER_MINUTES", "4"))
    if not math.isfinite(value) or not 0.01 <= value <= 120:
        raise ValueError("MEETWHERE_TRANSFER_MINUTES must be between 0.01 and 120")
    return round(value, 2)
