"""
Experimental alighting prediction module.
Rule-based baseline: estimates how many passengers might exit at next station.

IMPORTANT: All predictions are labeled EXPERIMENTAL until independently evaluated.
"""
from __future__ import annotations

from datetime import datetime, timezone
from dataclasses import dataclass


@dataclass
class AlightingResult:
    approach_count: int
    near_door_count: int
    experimental_estimated_alighting: int
    prediction_method: str
    prediction_status: str  # UNAVAILABLE | EXPERIMENTAL | VALIDATED
    supporting_observations: str
    confidence_status: str
    timestamp: datetime


class AlightingPredictor:
    """
    Rule-based alighting prediction.

    Uses observable features:
    - Number of unique persons moving toward the door
    - Number of persons near the door
    - Persistence of approach behavior

    Does NOT claim to know actual exit count.
    Does NOT use arbitrary coefficients presented as validated.
    """

    def __init__(self, min_observations: int = 3):
        self.min_observations = min_observations

    def predict(
        self,
        approach_count: int,
        near_door_count: int,
        moving_toward_count: int,
        total_tracked: int,
    ) -> AlightingResult:
        now = datetime.now(timezone.utc)

        # Not enough data
        if total_tracked < self.min_observations:
            return AlightingResult(
                approach_count=approach_count,
                near_door_count=near_door_count,
                experimental_estimated_alighting=0,
                prediction_method="rule_based_v1",
                prediction_status="UNAVAILABLE",
                supporting_observations=f"Insufficient tracking data ({total_tracked} tracked)",
                confidence_status="none",
                timestamp=now,
            )

        # Simple rule-based estimate:
        # People near the door + those persistently moving toward it
        # This is a LOWER BOUND estimate — not all will exit
        estimated = near_door_count + max(0, moving_toward_count)

        # Build observation summary
        observations = (
            f"{approach_count} unique persons approached door zone; "
            f"{near_door_count} currently near door; "
            f"{moving_toward_count} actively moving toward door; "
            f"{total_tracked} total tracked"
        )

        return AlightingResult(
            approach_count=approach_count,
            near_door_count=near_door_count,
            experimental_estimated_alighting=estimated,
            prediction_method="rule_based_v1",
            prediction_status="EXPERIMENTAL",
            supporting_observations=observations,
            confidence_status="low",
            timestamp=now,
        )
