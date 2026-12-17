import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  LayoutGrid,
  Pin,
  RefreshCw,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Table2,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/auth/AuthProvider";
import { api } from "@/lib/api";
import { formatRelativeAge } from "@/lib/date";
import {
  computeDynamicQueueScore,
  getHoursOpen,
  partitionAndSortQueue,
} from "@/lib/priority";
import { queryKeys } from "@/lib/queryClient";
import { cn } from "@/lib/utils";
import { PriorityDistributionChart } from "@/components/charts/PriorityDistributionChart";
import {
  Badge,
  RfidChip,
  SeverityBadge,
  TicketStatusBadge,
} from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { GlassPanel } from "@/components/ui/GlassPanel";
import { CardListSkeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/ToastProvider";
import type { Ticket } from "@/types/ticket";
import { QueueTicketCard } from "./QueueTicketCard";

export function TechQueuePage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const qc = useQueryClient();
  const toast = useToast();
  const [tab, setTab] = useState<"active" | "resolved">("active");
  const [viewMode, setViewMode] = useState<"table" | "cards">("table");
  const [search, setSearch] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Ticket | null>(null);

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.tickets.remove(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["tickets"] });
      void qc.invalidateQueries({ queryKey: ["admin", "audit-log"] });
      toast.success(
        "Ticket deleted",
        "Removed from the ticket log without affecting previous logs or device details.",
      );
      setDeleteTarget(null);
    },
    onError: (err) => {
      toast.error(
        "Delete failed",
        err instanceof Error ? err.message : "Could not delete ticket.",
      );
    },
  });

  const {
    data: tickets = [],
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: queryKeys.tickets({ scope: "queue" }),
    queryFn: () => api.tickets.list(),
    refetchInterval: 15_000,
  });

  const { pinnedActive, waitingQueue, resolvedTickets } =
    partitionAndSortQueue(tickets);

  const matchesSearch = (t: (typeof tickets)[number]) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      t.title.toLowerCase().includes(q) ||
      t.asset_name.toLowerCase().includes(q) ||
      t.asset_rfid.toLowerCase().includes(q) ||
      t.ticket_number.toLowerCase().includes(q) ||
      t.raised_by_name.toLowerCase().includes(q)
    );
  };

  const filteredPinned = pinnedActive.filter(matchesSearch);
  const filteredWaiting = waitingQueue.filter(matchesSearch);
  const filteredResolved = resolvedTickets.filter(matchesSearch);

  const criticalCount = [...pinnedActive, ...waitingQueue].filter(
    (t) => t.severity === "critical" || t.triage.safety_risk,
  ).length;

  return (
    <div className="space-y-6">
      {/* Header + Live Refresh */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2E5D4B]">
            Technician Operations
          </p>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-[#0F172A]">
            Dynamic Job Queue
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Active repairs remain pinned at the top while incoming tasks dynamically arrange below by aggregate criticality score.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          className="w-full sm:w-auto"
          onClick={() => refetch()}
          leftIcon={
            <RefreshCw
              className={cn("h-3.5 w-3.5", isFetching && "animate-spin")}
            />
          }
        >
          {isFetching ? "Refreshing…" : "Refresh Queue"}
        </Button>
      </div>

      {/* Analytics Summary Bar + Chart */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="grid gap-3 sm:grid-cols-3 lg:col-span-7">
          <GlassPanel padding="md">
            <p className="text-xs font-medium text-[#6B7280]">
              Active In Progress
            </p>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-3xl font-bold text-[#0F172A]">
                {pinnedActive.length}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#D99A45]/15 px-2.5 py-0.5 text-xs font-semibold text-[#b87a24]">
                <Pin className="h-3 w-3" />
                Pinned
              </span>
            </div>
            <p className="mt-2 text-xs text-[#6B7280]">
              Tap tag again to open close-out
            </p>
          </GlassPanel>

          <GlassPanel padding="md">
            <p className="text-xs font-medium text-[#6B7280]">
              Waiting in Queue
            </p>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-3xl font-bold text-[#0F172A]">
                {waitingQueue.length}
              </span>
              <span className="rounded-full bg-[#E8F3EF] px-2.5 py-0.5 text-xs font-semibold text-[#2E5D4B]">
                Ranked
              </span>
            </div>
            <p className="mt-2 text-xs text-[#6B7280]">
              Auto-refreshes every 15s
            </p>
          </GlassPanel>

          <GlassPanel padding="md">
            <p className="text-xs font-medium text-[#6B7280]">
              Critical / Safety Alerts
            </p>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-3xl font-bold text-[#DC6464]">
                {criticalCount}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#DC6464]/12 px-2.5 py-0.5 text-xs font-semibold text-[#b94444]">
                <ShieldAlert className="h-3 w-3" />
                Urgent
              </span>
            </div>
            <p className="mt-2 text-xs text-[#6B7280]">
              Immediate inspection advised
            </p>
          </GlassPanel>
        </div>

        <GlassPanel padding="md" className="lg:col-span-5">
          <div className="mb-1 flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
              Open Queue by Severity
            </p>
            <span className="text-[11px] font-medium text-[#2E5D4B]">
              {pinnedActive.length + waitingQueue.length} total open
            </span>
          </div>
          <PriorityDistributionChart tickets={tickets} />
        </GlassPanel>
      </div>

      {/* Tabs & Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid w-full grid-cols-2 rounded-xl border border-[#E5E7EB] bg-white p-1 shadow-card sm:inline-flex sm:w-auto">
          <button
            type="button"
            onClick={() => setTab("active")}
            className={cn(
              "rounded-lg px-3 py-1.5 text-xs font-semibold transition-all sm:px-4",
              tab === "active"
                ? "bg-[#E8F3EF] text-[#2E5D4B]"
                : "text-[#6B7280] hover:text-[#0F172A]",
            )}
          >
            Active Queue ({pinnedActive.length + waitingQueue.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("resolved")}
            className={cn(
              "rounded-lg px-3 py-1.5 text-xs font-semibold transition-all sm:px-4",
              tab === "resolved"
                ? "bg-[#E8F3EF] text-[#2E5D4B]"
                : "text-[#6B7280] hover:text-[#0F172A]",
            )}
          >
            Resolved Archive ({resolvedTickets.length})
          </button>
        </div>

        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
          <div className="inline-flex rounded-xl border border-[#E5E7EB] bg-white p-1 shadow-card">
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all",
                viewMode === "table"
                  ? "bg-[#E8F3EF] text-[#2E5D4B]"
                  : "text-[#6B7280] hover:text-[#0F172A]",
              )}
            >
              <Table2 className="h-3.5 w-3.5" />
              Table
            </button>
            <button
              type="button"
              onClick={() => setViewMode("cards")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all",
                viewMode === "cards"
                  ? "bg-[#E8F3EF] text-[#2E5D4B]"
                  : "text-[#6B7280] hover:text-[#0F172A]",
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Cards
            </button>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-[#6B7280]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by ticket #, RFID, asset, or user…"
              className="input-field py-2 pl-10 text-xs"
            />
          </div>
        </div>
      </div>

      {/* Queue List */}
      {isLoading ? (
        <CardListSkeleton count={4} />
      ) : isError ? (
        <ErrorState
          message={
            error instanceof Error ? error.message : "Failed to load queue."
          }
          onRetry={() => refetch()}
        />
      ) : tab === "active" ? (
        <div className="space-y-6">
          {/* Tier 1: Pinned In-Progress */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D99A45]/30 bg-[#F4ECE1]/70 px-4 py-2.5">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#D99A45]" />
                <h2 className="text-sm font-semibold text-[#0F172A]">
                  Tier 1 · Pinned Active Work ({filteredPinned.length})
                </h2>
              </div>
              <span className="text-xs text-[#6B7280]">
                Non-preemptive: remains pinned above higher-scoring waiting tickets
              </span>
            </div>

            {filteredPinned.length === 0 ? (
              <Card variant="warm" padding="md" className="text-center text-xs text-[#6B7280]">
                No ticket is currently in progress. Tap an asset&apos;s RFID tag to start work on the next ticket.
              </Card>
            ) : viewMode === "table" ? (
              <SequencedQueueTable
                tickets={filteredPinned}
                pinned
                onDelete={isAdmin ? (t) => setDeleteTarget(t) : undefined}
              />
            ) : (
              <div className="space-y-3">
                {filteredPinned.map((ticket) => (
                  <QueueTicketCard
                    key={ticket.id}
                    ticket={ticket}
                    pinned
                    onDelete={isAdmin ? (t) => setDeleteTarget(t) : undefined}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Tier 2: Priority Waiting Queue */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-1 px-1">
              <h2 className="text-sm font-semibold text-[#0F172A]">
                Tier 2 · Priority Waiting Queue ({filteredWaiting.length})
              </h2>
              <span className="text-xs text-[#6B7280]">
                Ranked by criticality, work stopped, AI matrix score &amp; time aging
              </span>
            </div>

            {filteredWaiting.length === 0 ? (
              <EmptyState
                icon={<CheckCircle2 className="h-6 w-6" />}
                title="Waiting queue is clear"
                description="All pending maintenance tickets have been claimed or resolved."
              />
            ) : viewMode === "table" ? (
              <SequencedQueueTable
                tickets={filteredWaiting}
                onDelete={isAdmin ? (t) => setDeleteTarget(t) : undefined}
              />
            ) : (
              <div className="space-y-3">
                {filteredWaiting.map((ticket, index) => (
                  <QueueTicketCard
                    key={ticket.id}
                    ticket={ticket}
                    rank={index + 1}
                    onDelete={isAdmin ? (t) => setDeleteTarget(t) : undefined}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      ) : filteredResolved.length === 0 ? (
        <EmptyState
          icon={<AlertTriangle className="h-6 w-6" />}
          title="No resolved tickets found"
          description="Resolved maintenance tickets appear here after atomic close-out."
        />
      ) : viewMode === "table" ? (
        <SequencedQueueTable
          tickets={filteredResolved}
          onDelete={isAdmin ? (t) => setDeleteTarget(t) : undefined}
        />
      ) : (
        <div className="space-y-3">
          {filteredResolved.map((ticket) => (
            <QueueTicketCard
              key={ticket.id}
              ticket={ticket}
              onDelete={isAdmin ? (t) => setDeleteTarget(t) : undefined}
            />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
        }}
        title={`Delete Ticket ${deleteTarget?.ticket_number ?? ""}?`}
        description="This will only remove the submitted ticket from the ticket log and will not affect any other previous logs or device details."
        confirmLabel="Delete Ticket"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}

function SequencedQueueTable({
  tickets,
  pinned = false,
  onDelete,
}: {
  tickets: Ticket[];
  pinned?: boolean;
  onDelete?: (ticket: Ticket) => void;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-card">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-[#E5E7EB] text-left text-xs">
          <thead className="bg-[#F8F6F3] text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
            <tr>
              <th className="px-4 py-3">Seq</th>
              <th className="px-4 py-3">Ticket &amp; Issue</th>
              <th className="px-4 py-3">Equipment</th>
              <th className="px-4 py-3">User Criticality</th>
              <th className="px-4 py-3">AI Matrix</th>
              <th className="px-4 py-3">Time Open</th>
              <th className="px-4 py-3 text-right">Priority Score</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB] bg-white">
            {tickets.map((ticket, index) => {
              const queueScore = computeDynamicQueueScore(ticket);
              const agingBonus = Math.min(
                1,
                getHoursOpen(ticket.created_at) * 0.01,
              );
              const aiMatrix = Number(
                ticket.triage?.base_score ?? ticket.priority_score ?? 50,
              );

              return (
                <tr
                  key={ticket.id}
                  className={cn(
                    "transition-colors hover:bg-[#F8F6F3]/70",
                    pinned && "bg-[#FFFDF9]",
                  )}
                >
                  <td className="whitespace-nowrap px-4 py-3 font-mono font-bold text-[#0F172A]">
                    {pinned ? (
                      <Badge tone="warning">
                        <Pin className="h-3 w-3" />
                        Active #{index + 1}
                      </Badge>
                    ) : (
                      <span className="inline-flex h-6 min-w-7 items-center justify-center rounded-lg border border-[#E5E7EB] bg-[#F8F6F3] px-1.5 text-xs font-bold text-[#0F172A]">
                        #{index + 1}
                      </span>
                    )}
                  </td>

                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono font-semibold text-[#2E5D4B]">
                        {ticket.ticket_number}
                      </span>
                      <TicketStatusBadge status={ticket.status} />
                      <SeverityBadge severity={ticket.severity} />
                      {ticket.triage.safety_risk && (
                        <Badge tone="error">
                          <AlertTriangle className="h-3 w-3" />
                          Safety
                        </Badge>
                      )}
                    </div>
                    <Link
                      to={`/tech/tickets/${ticket.id}`}
                      className="mt-1 block font-semibold text-[#0F172A] hover:text-[#2E5D4B]"
                    >
                      {ticket.title}
                    </Link>
                    <p className="text-[11px] text-[#6B7280]">
                      Raised by {ticket.raised_by_name}
                    </p>
                  </td>

                  <td className="whitespace-nowrap px-4 py-3">
                    <div className="font-medium text-[#0F172A]">
                      {ticket.asset_name}
                    </div>
                    <div className="mt-1 flex items-center gap-1.5">
                      <RfidChip uid={ticket.asset_rfid} />
                      {ticket.asset_location && (
                        <span className="text-[11px] text-[#6B7280]">
                          {ticket.asset_location}
                        </span>
                      )}
                    </div>
                  </td>

                  <td className="whitespace-nowrap px-4 py-3">
                    {ticket.aggregate_criticality_score != null ? (
                      <div className="mb-1 text-xs font-semibold text-[#0F172A]">
                        User Score:{" "}
                        {Number(ticket.aggregate_criticality_score).toFixed(0)}
                        /100
                      </div>
                    ) : (
                      ticket.work_disturbance == null &&
                      ticket.hardware_damage == null && (
                        <span className="text-[11px] text-[#6B7280]">
                          Not specified
                        </span>
                      )
                    )}
                    <div className="flex flex-wrap gap-1">
                      {ticket.work_disturbance != null && (
                        <Badge
                          tone={
                            ticket.work_disturbance >= 4 ? "error" : "neutral"
                          }
                        >
                          Work Stop {ticket.work_disturbance}/5
                        </Badge>
                      )}
                      {ticket.hardware_damage != null && (
                        <Badge
                          tone={ticket.hardware_damage === 3 ? "error" : "neutral"}
                        >
                          Damage {ticket.hardware_damage}/3
                        </Badge>
                      )}
                    </div>
                  </td>

                  <td className="whitespace-nowrap px-4 py-3 font-mono text-[#0F172A]">
                    <div>{aiMatrix.toFixed(1)}</div>
                    <div className="text-[11px] font-sans text-[#6B7280]">
                      {ticket.triage.mode === "gemini" ? "AI Triage" : "Rule-Based"}
                    </div>
                  </td>

                  <td className="whitespace-nowrap px-4 py-3 text-[#6B7280]">
                    <div className="inline-flex items-center gap-1 font-medium text-[#0F172A]">
                      <Clock className="h-3 w-3 text-[#6B7280]" />
                      {formatRelativeAge(ticket.created_at)}
                    </div>
                    <div className="text-[11px]">
                      +{agingBonus.toFixed(2)} aging
                    </div>
                  </td>

                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <span className="font-mono text-base font-bold text-[#0F172A]">
                      {queueScore.toFixed(1)}
                    </span>
                    {ticket.priority_override !== null && (
                      <div className="mt-0.5 inline-flex items-center gap-1 rounded bg-[#F4ECE1] px-1.5 py-0.5 text-[10px] font-semibold text-[#926018]">
                        <SlidersHorizontal className="h-2.5 w-2.5" />
                        Override
                      </div>
                    )}
                  </td>

                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      {onDelete && (
                        <button
                          type="button"
                          title="Delete ticket from log"
                          aria-label={`Delete ticket ${ticket.ticket_number}`}
                          onClick={() => onDelete(ticket)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#DC6464]/30 bg-white text-[#DC6464] transition-colors hover:bg-[#FEF2F2]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <Link
                        to={`/tech/tickets/${ticket.id}`}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E5E7EB] bg-[#F8F6F3] px-2.5 font-semibold text-[#2E5D4B] transition-colors hover:bg-[#2E5D4B] hover:text-white"
                      >
                        Open
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
