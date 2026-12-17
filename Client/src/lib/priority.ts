import type { Ticket, TicketSeverity, TriageMetadata } from "@/types/ticket";
import type { Asset } from "@/types/asset";

export interface PriorityQueuePartition {
  pinnedActive: Ticket[];
  waitingQueue: Ticket[];
  resolvedTickets: Ticket[];
}

/**
 * Computes hours elapsed since ticket creation (clamped >= 0).
 */
export function getHoursOpen(createdAt: string, nowMs = Date.now()): number {
  const createdMs = new Date(createdAt).getTime();
  if (Number.isNaN(createdMs)) return 0;
  return Math.max(0, (nowMs - createdMs) / 3_600_000);
}

/**
 * Computes effective priority matching backend specification:
 * COALESCE(priority_override, LEAST(100, priority_score) + LEAST(1, hours_open * 0.01))
 */
export function computeEffectivePriority(
  ticket: Pick<Ticket, "priority_score" | "priority_override" | "created_at">,
  nowMs = Date.now(),
): number {
  if (ticket.priority_override !== null && ticket.priority_override !== undefined) {
    return Number(ticket.priority_override.toFixed(1));
  }
  const base = Math.min(100, Math.max(0, ticket.priority_score));
  const agingBonus = Math.min(1, getHoursOpen(ticket.created_at, nowMs) * 0.01);
  return Number((base + agingBonus).toFixed(2));
}

/**
 * Computes the Aggregate Criticality Score (0-100) from the two user-rated scales:
 * 1. Work Stopped / Disturbance (1-5): higher weightage (14 pts per level, max 70)
 * 2. Hardware Criticality Damage (1-3, 3 = severe): lower priority than work stopped (10 pts per level, max 30)
 */
export function computeAggregateCriticalityScore(
  workDisturbance: number,
  hardwareDamage: number,
): number {
  const disturbance = Math.min(5, Math.max(1, Math.round(workDisturbance)));
  const damage = Math.min(3, Math.max(1, Math.round(hardwareDamage)));
  return Math.min(100, disturbance * 14 + damage * 10);
}

/**
 * Computes the score used to dynamically arrange the technician job queue.
 * Respects manual priority_override first, otherwise blends:
 * - User-reported aggregate criticality (work stopped + hardware damage, 70%)
 * - Current AI/asset matrix score (30%)
 * - Minimal time aging tie-breaker (+0.01/hr, capped at +1)
 */
export function computeDynamicQueueScore(
  ticket: Pick<
    Ticket,
    "priority_score" | "priority_override" | "created_at" | "aggregate_criticality_score"
  > & { triage?: Pick<TriageMetadata, "base_score"> },
  nowMs = Date.now(),
): number {
  if (ticket.priority_override !== null && ticket.priority_override !== undefined) {
    return Number(ticket.priority_override.toFixed(1));
  }
  const matrixScore = Math.min(
    100,
    Math.max(0, ticket.priority_score ?? ticket.triage?.base_score ?? 50),
  );
  const base =
    ticket.aggregate_criticality_score !== null &&
    ticket.aggregate_criticality_score !== undefined
      ? 0.7 * Math.min(100, Math.max(0, ticket.aggregate_criticality_score)) +
        0.3 * matrixScore
      : matrixScore;
  const agingBonus = Math.min(1, getHoursOpen(ticket.created_at, nowMs) * 0.01);
  return Number((base + agingBonus).toFixed(2));
}

export function deriveSeverityFromScore(score: number): TicketSeverity {
  if (score >= 80) return "critical";
  if (score >= 60) return "high";
  if (score >= 35) return "medium";
  return "low";
}

/**
 * Deterministic Phase 1 Rule-Based Triage Engine.
 * Used in mock engine and frontend breakdown preview.
 */
export function evaluateRuleBasedTriage(params: {
  title: string;
  description: string;
  workstation?: string;
  asset: Pick<Asset, "criticality" | "next_service_due">;
  hasImages: boolean;
  workDisturbance?: number;
  hardwareDamage?: number;
  nowMs?: number;
}): { score: number; severity: TicketSeverity; triage: TriageMetadata } {
  const nowMs = params.nowMs ?? Date.now();
  const text = `${params.title} ${params.description} ${params.workstation ?? ""}`.toLowerCase();
  const factors: { label: string; points: number }[] = [];

  const criticalityPts = params.asset.criticality * 6;
  factors.push({
    label: `Device Criticality (${params.asset.criticality}/5 × 6)`,
    points: criticalityPts,
  });

  const safetyKeywords = ["smoke", "burning", "spark", "shock", "leak", "overheat", "fire", "short circuit"];
  const outageKeywords = ["offline", "not turning on", "dead", "blank", "jam", "stopped", "unresponsive", "failed"];
  const degradedKeywords = ["slow", "flicker", "noise", "intermittent", "error", "warning"];

  let safetyRisk = false;
  let faultPts = 12;
  let faultLabel = "General Fault Baseline";

  if (safetyKeywords.some((kw) => text.includes(kw))) {
    safetyRisk = true;
    faultPts = 45;
    faultLabel = "Safety / Hazard Keyword Boost";
  } else if (outageKeywords.some((kw) => text.includes(kw))) {
    faultPts = 32;
    faultLabel = "Complete Stoppage / Offline Impact";
  } else if (degradedKeywords.some((kw) => text.includes(kw))) {
    faultPts = 20;
    faultLabel = "Degraded Performance Indicator";
  }
  factors.push({ label: faultLabel, points: faultPts });

  const sharedImpactKeywords = ["lab", "printer", "server", "cnc", "laser", "shared", "bench", "network"];
  let impactPts = 0;
  if (sharedImpactKeywords.some((kw) => text.includes(kw))) {
    impactPts = 10;
    factors.push({ label: "Shared Lab / Operational Impact", points: impactPts });
  }

  let photoPts = 0;
  if (params.hasImages) {
    photoPts = 5;
    factors.push({ label: "Diagnostic Photo Attached", points: photoPts });
  }

  let overduePts = 0;
  if (params.asset.next_service_due) {
    const dueMs = new Date(params.asset.next_service_due).getTime();
    if (!Number.isNaN(dueMs) && dueMs < nowMs) {
      overduePts = 5;
      factors.push({ label: "Maintenance Service Overdue", points: overduePts });
    }
  }

  const rawScore = criticalityPts + faultPts + impactPts + photoPts + overduePts;
  let score = Math.min(100, Math.max(0, rawScore));
  if (
    params.workDisturbance !== undefined &&
    params.hardwareDamage !== undefined
  ) {
    const aggScore = computeAggregateCriticalityScore(
      params.workDisturbance,
      params.hardwareDamage,
    );
    factors.unshift(
      {
        label: `Work Stopped / Disturbance (${params.workDisturbance}/5 × 14)`,
        points: params.workDisturbance * 14,
      },
      {
        label: `Hardware Criticality Damage (${params.hardwareDamage}/3 × 10)`,
        points: params.hardwareDamage * 10,
      },
    );
    score = Math.min(100, Math.max(0, Math.round(aggScore * 0.7 + score * 0.3)));
  }
  const severity = deriveSeverityFromScore(score);

  return {
    score,
    severity,
    triage: {
      mode: "rule_based",
      ai_status: "done",
      severity,
      base_score: score,
      safety_risk: safetyRisk,
      probable_cause: safetyRisk
        ? "Potential thermal or electrical hazard requiring immediate isolation."
        : null,
      summary: `${severity.toUpperCase()} priority assigned via deterministic rule engine (${factors.length} signals).`,
      factors,
    },
  };
}

/**
 * Enforces the Non-Preemptive Priority Queue Invariant:
 * 1. Tier 1 (`under_review`) stays pinned above Tier 2 (`pending_review`),
 *    even when a waiting ticket has a higher effective priority.
 * 2. Tier 2 (`pending_review`) is strictly sorted by descending effective priority,
 *    tie-broken by oldest `created_at`.
 * 3. Tier 3 (`resolved`) is sorted by most recent `resolved_at` descending.
 */
export function partitionAndSortQueue(
  tickets: Ticket[],
  nowMs = Date.now(),
): PriorityQueuePartition {
  const pinnedActive = tickets
    .filter((t) => t.status === "under_review")
    .sort((a, b) => {
      const aStarted = new Date(a.started_at ?? a.created_at).getTime();
      const bStarted = new Date(b.started_at ?? b.created_at).getTime();
      return aStarted - bStarted;
    });

  const waitingQueue = tickets
    .filter((t) => t.status === "pending_review")
    .sort((a, b) => {
      const queueDiff =
        computeDynamicQueueScore(b, nowMs) - computeDynamicQueueScore(a, nowMs);
      if (Math.abs(queueDiff) > 0.001) return queueDiff;
      const diff =
        computeEffectivePriority(b, nowMs) - computeEffectivePriority(a, nowMs);
      if (Math.abs(diff) > 0.001) return diff;
      return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
    });

  const resolvedTickets = tickets
    .filter((t) => t.status === "resolved")
    .sort((a, b) => {
      const aResolved = new Date(a.resolved_at ?? a.created_at).getTime();
      const bResolved = new Date(b.resolved_at ?? b.created_at).getTime();
      return bResolved - aResolved;
    });

  return { pinnedActive, waitingQueue, resolvedTickets };
}
