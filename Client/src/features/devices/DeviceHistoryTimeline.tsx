import { useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertOctagon,
  Calendar,
  Clock,
  ExternalLink,
  History,
  Maximize2,
  Package,
  UserCheck,
  Wrench,
} from "lucide-react";
import { formatLocalDate, formatLocalDateTime, isDateOverdue } from "@/lib/date";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import type { AssetHistoryItem } from "@/types/asset";

export function DeviceHistoryTimeline({ items }: { items: AssetHistoryItem[] }) {
  const [filter, setFilter] = useState<"all" | "incident" | "maintenance">("all");
  const [selectedItem, setSelectedItem] = useState<AssetHistoryItem | null>(null);

  if (items.length === 0) {
    return (
      <EmptyState
        icon={<Wrench className="h-6 w-6" />}
        title="No service history recorded yet"
        description="Resolved fault incidents and standalone preventive maintenance logs will appear here chronologically."
      />
    );
  }

  const incidentCount = items.filter((i) => i.kind === "incident").length;
  const maintenanceCount = items.filter((i) => i.kind === "maintenance").length;
  const filteredItems = items.filter((i) =>
    filter === "all" ? true : i.kind === filter,
  );

  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-[#F8F6F3]/60 p-4 sm:p-5 space-y-4">
      {/* Timeline Container Header + Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-3.5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B7280]">
          <span className="font-semibold text-[#0F172A]">
            {items.length} Total {items.length === 1 ? "Entry" : "Entries"}
          </span>
          <span>·</span>
          <span>{incidentCount} Incidents</span>
          <span>·</span>
          <span>{maintenanceCount} Maintenance</span>
        </div>

        <div className="inline-flex rounded-xl border border-[#E5E7EB] bg-white p-1 text-xs">
          {(
            [
              { key: "all", label: `All (${items.length})` },
              { key: "incident", label: `Incidents (${incidentCount})` },
              { key: "maintenance", label: `Maintenance (${maintenanceCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={cn(
                "rounded-lg px-2.5 py-1 font-medium transition-colors",
                filter === tab.key
                  ? "bg-[#2E5D4B] text-white"
                  : "text-[#6B7280] hover:text-[#0F172A]",
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Chronological Timeline List */}
      <div className="relative space-y-4 pl-6 before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-0.5 before:bg-[#E5E7EB]">
        {filteredItems.map((item) => {
          if (item.kind === "incident") {
            const inc = item.data;
            return (
              <div key={item.id} className="relative">
                <span className="absolute -left-6 top-3 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#D99A45] text-white shadow-sm">
                  <AlertOctagon className="h-3.5 w-3.5" />
                </span>

                <button
                  type="button"
                  onClick={() => setSelectedItem(item)}
                  className="group w-full rounded-2xl border border-[#E5E7EB] bg-white p-4 text-left shadow-card transition-all hover:border-[#2E5D4B]/50 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[#2E5D4B]/30 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="error">Incident Resolution</Badge>
                      <span className="font-mono text-[11px] text-[#6B7280]">
                        {formatLocalDateTime(inc.resolved_at)}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#2E5D4B] opacity-80 group-hover:opacity-100">
                      <Maximize2 className="h-3 w-3" />
                      View full details
                    </span>
                  </div>

                  <h4 className="text-sm font-bold text-[#0F172A] line-clamp-2">
                    {inc.summary}
                  </h4>

                  {/* Structured Metadata Boxes */}
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4 text-xs">
                    <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F6F3] px-3 py-2">
                      <span className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-[#6B7280]">
                        <Clock className="h-3 w-3 text-[#2E5D4B]" />
                        Occurred &amp; Resolved
                      </span>
                      <p className="mt-0.5 font-medium text-[#0F172A]">
                        {formatLocalDate(inc.occurred_at)} → {formatLocalDate(inc.resolved_at)}
                      </p>
                    </div>

                    <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F6F3] px-3 py-2">
                      <span className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-[#6B7280]">
                        <UserCheck className="h-3 w-3 text-[#2E5D4B]" />
                        Reviewed By
                      </span>
                      <p className="mt-0.5 truncate font-medium text-[#0F172A]">
                        {inc.created_by_name || "Technician"}
                      </p>
                    </div>

                    <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F6F3] px-3 py-2">
                      <span className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-[#6B7280]">
                        <Calendar className="h-3 w-3 text-[#6B7280]" />
                        Next Due
                      </span>
                      <p className="mt-0.5 font-medium text-[#6B7280]">
                        See asset schedule
                      </p>
                    </div>

                    <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F6F3] px-3 py-2">
                      <span className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-[#6B7280]">
                        <History className="h-3 w-3 text-[#2E5D4B]" />
                        Timeline Ref
                      </span>
                      <p className="mt-0.5 truncate font-mono text-[11px] font-medium text-[#0F172A]">
                        {inc.ticket_id ? `Ticket ${inc.ticket_id.slice(0, 8)}` : "Incident"}
                      </p>
                    </div>
                  </div>

                  {/* Root Cause & Resolution Boxes */}
                  <div className="grid gap-2.5 sm:grid-cols-2 text-xs">
                    <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F6F3]/80 p-2.5">
                      <span className="text-[10px] font-semibold uppercase text-[#6B7280]">
                        Root Cause
                      </span>
                      <p className="mt-0.5 text-[#0F172A] line-clamp-2">
                        {inc.root_cause}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F6F3]/80 p-2.5">
                      <span className="text-[10px] font-semibold uppercase text-[#6B7280]">
                        Resolution Review
                      </span>
                      <p className="mt-0.5 text-[#0F172A] line-clamp-2">
                        {inc.resolution}
                      </p>
                    </div>
                  </div>

                  {inc.parts_replaced.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      <Package className="h-3.5 w-3.5 text-[#2E5D4B]" />
                      {inc.parts_replaced.map((p, idx) => (
                        <span
                          key={idx}
                          className="rounded-lg border border-[#E5E7EB] bg-[#F4ECE1]/70 px-2 py-0.5 text-[11px] font-medium text-[#0F172A]"
                        >
                          {p.name} <span className="font-mono">×{p.qty}</span>
                        </span>
                      ))}
                    </div>
                  )}
                </button>
              </div>
            );
          }

          const log = item.data;
          const typeTone =
            log.type === "preventive"
              ? "mint"
              : log.type === "inspection"
                ? "info"
                : "primary";
          const dueOverdue = isDateOverdue(log.next_due_date);

          return (
            <div key={item.id} className="relative">
              <span className="absolute -left-6 top-3 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#2E5D4B] text-white shadow-sm">
                <Wrench className="h-3.5 w-3.5" />
              </span>

              <button
                type="button"
                onClick={() => setSelectedItem(item)}
                className="group w-full rounded-2xl border border-[#E5E7EB] bg-white p-4 text-left shadow-card transition-all hover:border-[#2E5D4B]/50 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[#2E5D4B]/30 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={typeTone} className="capitalize">
                      {log.type} Maintenance
                    </Badge>
                    <span className="font-mono text-[11px] text-[#6B7280]">
                      {formatLocalDateTime(log.performed_at)}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#2E5D4B] opacity-80 group-hover:opacity-100">
                    <Maximize2 className="h-3 w-3" />
                    View full details
                  </span>
                </div>

                {/* Structured Metadata Boxes */}
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4 text-xs">
                  <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F6F3] px-3 py-2">
                    <span className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-[#6B7280]">
                      <Clock className="h-3 w-3 text-[#2E5D4B]" />
                      Performed Date
                    </span>
                    <p className="mt-0.5 font-medium text-[#0F172A]">
                      {formatLocalDate(log.performed_at)}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F6F3] px-3 py-2">
                    <span className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-[#6B7280]">
                      <Calendar className="h-3 w-3 text-[#2E5D4B]" />
                      Next Due
                    </span>
                    <p
                      className={cn(
                        "mt-0.5 font-semibold",
                        dueOverdue ? "text-[#D99A45]" : "text-[#0F172A]",
                      )}
                    >
                      {log.next_due_date
                        ? formatLocalDate(log.next_due_date)
                        : "Not scheduled"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F6F3] px-3 py-2">
                    <span className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-[#6B7280]">
                      <UserCheck className="h-3 w-3 text-[#2E5D4B]" />
                      Reviewed By
                    </span>
                    <p className="mt-0.5 truncate font-medium text-[#0F172A]">
                      {log.performed_by_name || "Technician"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F6F3] px-3 py-2">
                    <span className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-[#6B7280]">
                      <History className="h-3 w-3 text-[#2E5D4B]" />
                      Timeline Ref
                    </span>
                    <p className="mt-0.5 truncate font-mono text-[11px] font-medium text-[#0F172A]">
                      {log.ticket_id ? `Ticket ${log.ticket_id.slice(0, 8)}` : "Standalone Log"}
                    </p>
                  </div>
                </div>

                {/* Maintenance Report / Review Box */}
                <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F6F3]/80 p-3 text-xs">
                  <span className="text-[10px] font-semibold uppercase text-[#6B7280]">
                    Maintenance Review &amp; Report
                  </span>
                  <p className="mt-1 text-sm text-[#0F172A] leading-relaxed line-clamp-3">
                    {log.report}
                  </p>
                </div>

                {log.parts_replaced.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    <Package className="h-3.5 w-3.5 text-[#2E5D4B]" />
                    {log.parts_replaced.map((p, idx) => (
                      <span
                        key={idx}
                        className="rounded-lg border border-[#E5E7EB] bg-[#F4ECE1]/70 px-2 py-0.5 text-[11px] font-medium text-[#0F172A]"
                      >
                        {p.name} <span className="font-mono">×{p.qty}</span>
                      </span>
                    ))}
                  </div>
                )}
              </button>
            </div>
          );
        })}
      </div>

      {/* Full-Text Detail Popup Modal */}
      <Modal
        open={Boolean(selectedItem)}
        onClose={() => setSelectedItem(null)}
        title={
          selectedItem?.kind === "incident"
            ? "Incident Resolution Details"
            : selectedItem?.kind === "maintenance"
              ? "Maintenance Log Details"
              : undefined
        }
        description={
          selectedItem
            ? `Recorded ${formatLocalDateTime(selectedItem.timestamp)}`
            : undefined
        }
        size="lg"
      >
        {selectedItem?.kind === "incident" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge tone="error">Incident Resolution</Badge>
              {selectedItem.data.ticket_id && (
                <Link
                  to={`/tech/tickets/${selectedItem.data.ticket_id}`}
                  onClick={() => setSelectedItem(null)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#2E5D4B] hover:text-[#3F7A64]"
                >
                  Open Linked Ticket
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-3 text-xs">
              <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F6F3] p-3">
                <span className="text-[10px] font-semibold uppercase text-[#6B7280]">
                  Fault Occurred
                </span>
                <p className="mt-1 font-medium text-[#0F172A]">
                  {formatLocalDateTime(selectedItem.data.occurred_at)}
                </p>
              </div>
              <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F6F3] p-3">
                <span className="text-[10px] font-semibold uppercase text-[#6B7280]">
                  Resolved At
                </span>
                <p className="mt-1 font-medium text-[#0F172A]">
                  {formatLocalDateTime(selectedItem.data.resolved_at)}
                </p>
              </div>
              <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F6F3] p-3">
                <span className="text-[10px] font-semibold uppercase text-[#6B7280]">
                  Reviewed By
                </span>
                <p className="mt-1 font-medium text-[#0F172A]">
                  {selectedItem.data.created_by_name || "Technician"}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[#E5E7EB] bg-white p-4 space-y-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6B7280]">
                Incident Summary
              </span>
              <p className="whitespace-pre-line break-words text-sm font-semibold text-[#0F172A]">
                {selectedItem.data.summary}
              </p>
            </div>

            <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F6F3] p-4 space-y-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6B7280]">
                Root Cause
              </span>
              <p className="whitespace-pre-line break-words text-sm leading-relaxed text-[#0F172A]">
                {selectedItem.data.root_cause}
              </p>
            </div>

            <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F6F3] p-4 space-y-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6B7280]">
                Resolution Review
              </span>
              <p className="whitespace-pre-line break-words text-sm leading-relaxed text-[#0F172A]">
                {selectedItem.data.resolution}
              </p>
            </div>

            {selectedItem.data.parts_replaced.length > 0 && (
              <div className="rounded-xl border border-[#E5E7EB] bg-white p-4 space-y-2">
                <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#6B7280]">
                  <Package className="h-3.5 w-3.5 text-[#2E5D4B]" />
                  Parts Replaced
                </span>
                <div className="flex flex-wrap gap-2">
                  {selectedItem.data.parts_replaced.map((p, idx) => (
                    <span
                      key={idx}
                      className="rounded-lg border border-[#E5E7EB] bg-[#F4ECE1]/70 px-2.5 py-1 text-xs font-medium text-[#0F172A]"
                    >
                      {p.name} <span className="font-mono">×{p.qty}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {selectedItem?.kind === "maintenance" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge
                tone={
                  selectedItem.data.type === "preventive"
                    ? "mint"
                    : selectedItem.data.type === "inspection"
                      ? "info"
                      : "primary"
                }
                className="capitalize"
              >
                {selectedItem.data.type} Maintenance
              </Badge>
              {selectedItem.data.ticket_id && (
                <Link
                  to={`/tech/tickets/${selectedItem.data.ticket_id}`}
                  onClick={() => setSelectedItem(null)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#2E5D4B] hover:text-[#3F7A64]"
                >
                  Open Linked Ticket
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-3 text-xs">
              <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F6F3] p-3">
                <span className="text-[10px] font-semibold uppercase text-[#6B7280]">
                  Performed Date &amp; Time
                </span>
                <p className="mt-1 font-medium text-[#0F172A]">
                  {formatLocalDateTime(selectedItem.data.performed_at)}
                </p>
              </div>
              <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F6F3] p-3">
                <span className="text-[10px] font-semibold uppercase text-[#6B7280]">
                  Next Service Due
                </span>
                <p
                  className={cn(
                    "mt-1 font-semibold",
                    isDateOverdue(selectedItem.data.next_due_date)
                      ? "text-[#D99A45]"
                      : "text-[#0F172A]",
                  )}
                >
                  {selectedItem.data.next_due_date
                    ? formatLocalDate(selectedItem.data.next_due_date)
                    : "Not scheduled"}
                </p>
              </div>
              <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F6F3] p-3">
                <span className="text-[10px] font-semibold uppercase text-[#6B7280]">
                  Reviewed / Performed By
                </span>
                <p className="mt-1 font-medium text-[#0F172A]">
                  {selectedItem.data.performed_by_name || "Technician"}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F6F3] p-4 space-y-1.5">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6B7280]">
                Full Maintenance Report &amp; Review
              </span>
              <p className="whitespace-pre-line break-words text-sm leading-relaxed text-[#0F172A]">
                {selectedItem.data.report}
              </p>
            </div>

            {selectedItem.data.parts_replaced.length > 0 && (
              <div className="rounded-xl border border-[#E5E7EB] bg-white p-4 space-y-2">
                <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#6B7280]">
                  <Package className="h-3.5 w-3.5 text-[#2E5D4B]" />
                  Parts Replaced
                </span>
                <div className="flex flex-wrap gap-2">
                  {selectedItem.data.parts_replaced.map((p, idx) => (
                    <span
                      key={idx}
                      className="rounded-lg border border-[#E5E7EB] bg-[#F4ECE1]/70 px-2.5 py-1 text-xs font-medium text-[#0F172A]"
                    >
                      {p.name} <span className="font-mono">×{p.qty}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
