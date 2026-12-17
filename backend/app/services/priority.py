# Computes ticket criticality, base priority, and time-aged effective priority scores.
from datetime import datetime, timezone

def compute_aggregate_criticality_score(work_disturbance: int, hardware_damage: int) -> float:
    """Compute aggregate criticality score (0-100).
    Work stopped / disturbance (1-5) has higher weightage (14 pts/level, max 70).
    Hardware criticality damage (1-3, 3=severe) has lower priority (10 pts/level, max 30).
    """
    disturbance = max(1, min(5, int(work_disturbance)))
    damage = max(1, min(3, int(hardware_damage)))
    return float(min(100, disturbance * 14 + damage * 10))

def compute_base_priority(ai_score: float, criticality: int, safety_risk: bool) -> float:
    score = 0.6 * ai_score + 6 * criticality
    if safety_risk:
        score += 25
    return min(score, 100.0)

def compute_combined_priority_score(
    base_matrix_score: float, aggregate_criticality_score: float | None
) -> float:
    """Blend user-reported criticality/work-stopped score (70%) with AI/asset matrix score (30%)."""
    matrix = min(100.0, max(0.0, float(base_matrix_score)))
    if aggregate_criticality_score is None:
        return round(matrix, 2)
    agg = min(100.0, max(0.0, float(aggregate_criticality_score)))
    return round(0.7 * agg + 0.3 * matrix, 2)


def compute_effective_priority(base_priority: float, created_at: datetime, override: float | None) -> float:
    if override is not None:
        return float(override)
    now = datetime.now(timezone.utc)
    if created_at.tzinfo is None:
        created_at = created_at.replace(tzinfo=timezone.utc)
    hours_open = (now - created_at).total_seconds() / 3600
    # Minimal aging tie-breaker (+0.01/hr, max +1.0) so high-priority jobs always stay on top
    aging = max(0.0, min(hours_open * 0.01, 1.0))
    return base_priority + aging
