import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";
import { formatLocalDateTime } from "@/lib/date";
import { cn } from "@/lib/utils";
import {
  Badge,
  ScannerChip,
  SeverityBadge,
} from "@/components/ui/Badge";
import { ImageGallery } from "@/components/ui/ImageGallery";
import type { TapPayload, TapTicketSummary } from "@/types/tap";
import { DeviceDetailsCard } from "./DeviceDetailsCard";
import {
  TAP_EASE,
  tapBannerVariants,
  tapContainerVariants,
  tapSectionVariants,
} from "./tapMotion";

export function TapStartMode({
  payload,
  onNavigateAway,
}: {
  payload: TapPayload;
  onNavigateAway: () => void;
}) {
  const [activeTab, setActiveTab] = useState<"complaint" | "biodata">("complaint");
  const allTickets: TapTicketSummary[] = [
    ...(payload.ticket ? [payload.ticket] : []),
    ...(payload.other_open_tickets ?? []),
  ];
  const [selectedTicketId, setSelectedTicketId] = useState<string>(
    payload.ticket?.id ?? "",
  );

  const currentTicket =
    allTickets.find((t) => t.id === selectedTicketId) ?? payload.ticket;
  const asset = payload.asset;

  return (
    <motion.div
      variants={tapContainerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-4 sm:space-y-5"
    >
      {/* Banner */}
      <motion.div
        variants={tapBannerVariants}
        className="tap-scan-banner rounded-2xl border border-[#16A36A]/35 bg-gradient-to-br from-[#E8F3EF] via-[#ECF7F2] to-[#E2F1EA] p-4 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <motion.span
              initial={{ scale: 0.5, rotate: -15 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 500, damping: 24, delay: 0.08 }}
              className="inline-flex"
            >
              <CheckCircle2 className="h-5 w-5 text-[#16A36A]" />
            </motion.span>
            <span className="text-sm font-bold text-[#2E5D4B]">
              Work Started via RFID Tap
            </span>
          </div>
          <ScannerChip code={payload.scanner_code} />
        </div>
        <p className="mt-1.5 text-xs text-[#0F172A] leading-relaxed">
          Ticket transitioned to <span className="font-mono font-semibold">under_review</span> and pinned to Tier 1 at{" "}
          {formatLocalDateTime(payload.tapped_at)}.
        </p>
      </motion.div>

      {/* Other open tickets switcher if multiple open tickets on this asset */}
      {allTickets.length > 1 && (
        <motion.div
          variants={tapSectionVariants}
          className="rounded-xl border border-[#E5E7EB] bg-[#F8F6F3] p-3"
        >
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
            Open Tickets on this Equipment ({allTickets.length})
          </p>
          <div className="flex flex-wrap gap-1.5">
            {allTickets.map((t) => (
              <motion.button
                key={t.id}
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => setSelectedTicketId(t.id)}
                className={cn(
                  "rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all",
                  t.id === currentTicket?.id
                    ? "border-[#2E5D4B] bg-[#2E5D4B] text-white shadow-sm"
                    : "border-[#E5E7EB] bg-white text-[#0F172A] hover:border-[#2E5D4B]/40",
                )}
              >
                {t.ticket_number ?? t.id.slice(0, 8)} · {t.title.slice(0, 26)}
              </motion.button>
            ))}
          </div>
        </motion.div>
      )}

      {/* Primary / Secondary Tabs with sliding indicator */}
      <motion.div
        variants={tapSectionVariants}
        className="grid w-full grid-cols-2 rounded-xl border border-[#E5E7EB] bg-[#F8F6F3] p-1 sm:inline-flex sm:w-auto"
      >
        {(
          [
            { key: "complaint", label: "Fault Complaint" },
            { key: "biodata", label: "Device Biodata & History" },
          ] as const
        ).map((tabItem) => {
          const active = activeTab === tabItem.key;
          return (
            <button
              key={tabItem.key}
              type="button"
              onClick={() => setActiveTab(tabItem.key)}
              className={cn(
                "relative rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors sm:px-3.5",
                active
                  ? "text-[#2E5D4B]"
                  : "text-[#6B7280] hover:text-[#0F172A]",
              )}
            >
              {active && (
                <motion.span
                  layoutId="tap-start-mode-tab"
                  transition={{ type: "spring", stiffness: 460, damping: 34 }}
                  className="absolute inset-0 rounded-lg bg-white shadow-card"
                />
              )}
              <span className="relative z-10 truncate">{tabItem.label}</span>
            </button>
          );
        })}
      </motion.div>

      <AnimatePresence mode="wait">
        {activeTab === "complaint" && currentTicket ? (
          <motion.div
            key={`complaint-${currentTicket.id}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: TAP_EASE }}
            className="space-y-4"
          >
            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-card space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  {currentTicket.ticket_number && (
                    <span className="font-mono text-xs font-bold text-[#2E5D4B]">
                      {currentTicket.ticket_number}
                    </span>
                  )}
                  <SeverityBadge severity={currentTicket.severity} />
                  {currentTicket.triage?.safety_risk && (
                    <Badge tone="error">
                      <AlertTriangle className="h-3 w-3" />
                      Safety Risk
                    </Badge>
                  )}
                </div>
                <span className="rounded-lg bg-[#F8F6F3] px-2 py-0.5 font-mono text-xs font-semibold text-[#0F172A] border border-[#E5E7EB]">
                  Score {currentTicket.priority.toFixed(1)}
                </span>
              </div>

              <h3 className="text-base font-bold text-[#0F172A]">
                {currentTicket.title}
              </h3>
              <p className="whitespace-pre-line text-sm text-[#0F172A] leading-relaxed">
                {currentTicket.description}
              </p>

              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#6B7280] pt-1">
                <span>Reporter: {currentTicket.raised_by.full_name}</span>
                <span>Occurred: {formatLocalDateTime(currentTicket.occurred_at)}</span>
                {currentTicket.workstation && (
                  <span>Workstation: {currentTicket.workstation}</span>
                )}
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                Fault Photos ({currentTicket.images.length})
              </p>
              <ImageGallery images={currentTicket.images} />
            </div>

            <div className="flex flex-col items-start justify-between gap-2 rounded-xl border border-[#E5E7EB] bg-[#F4ECE1]/65 px-4 py-3 text-xs sm:flex-row sm:items-center">
              <span className="text-[#0F172A]">
                When repairs are complete, tap the asset RFID tag again to open Close-Out.
              </span>
              <Link
                to={`/tech/tickets/${currentTicket.id}`}
                onClick={onNavigateAway}
                className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#2E5D4B] hover:underline sm:ml-3"
              >
                Open Ticket
                <ExternalLink className="h-3 w-3" />
              </Link>
            </div>
          </motion.div>
        ) : asset ? (
          <motion.div
            key="biodata"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: TAP_EASE }}
          >
            <DeviceDetailsCard asset={asset} onNavigateAway={onNavigateAway} />
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.div>
  );
}
