"""Forecast one remaining allocation window, including partial days."""
import numpy as np

TRIALS = 2000

def simulate(swipes: int, daily: list[float]) -> dict:
    # Four independent opportunities per day. The average is the user's input.
    # Fixed seed keeps the display stable when a student reloads the page.
    rng = np.random.default_rng(116)
    balance = np.full(TRIALS, swipes, dtype=int)
    line = [float(swipes)]
    for rate in daily:
        balance -= rng.binomial(4, rate / 4, size=TRIALS)
        line.append(round(float(np.maximum(balance, 0).mean()), 2))
    return {"line": line, "short": int(np.count_nonzero(balance < 0)), "runs": TRIALS}
