import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, FolderCheck, Wrench } from "lucide-react";
import { formatLocalDateTime } from "@/lib/date";
import { cn } from "@/lib/utils";
import { RfidChip, ScannerChip, SeverityBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ImageGallery } from "@/components/ui/ImageGallery";
import type { TapPayload } from "@/types/tap";
import { DeviceDetailsCard } from "./DeviceDetailsCard";
import { ResolveTicketForm } from "./resolve/ResolveTicketForm";
import {
  TAP_EASE,
  tapBannerVariants,
  tapContainerVariants,
  tapSectionVariants,
} from "./tapMotion";

export function TapCloseoutMode({
  payload,
  onResolved,
  onNavigateAway,
}: {
  payload: TapPayload;
  onResolved: () => void;
  onNavigateAway?: () => void;
}) {
  const [showResolveFolder, setShowResolveFolder] = useState(false);
  const ticket = payload.ticket;
  const asset = payload.asset;

  if (!ticket || !asset) return null;

  return (
    <motion.div
      variants={tapContainerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-4 sm:space-y-5"
    >
      {/* Status Banner */}
      <motion.div
        variants={tapBannerVariants}
        className="tap-scan-banner rounded-2xl border border-[#D99A45]/45 bg-gradient-to-br from-[#F4ECE1] via-[#F7F1E7] to-[#EFE4D4] p-4 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <motion.span
              initial={{ rotate: -20, scale: 0.7 }}
              animate={{ rotate: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 450, damping: 24, delay: 0.08 }}
              className="inline-flex"
            >
              <Wrench className="h-4.5 w-4.5 text-[#b87a24]" />
            </motion.span>
            <span className="text-sm font-bold text-[#0F172A]">
              Device Details &amp; Active Ticket
            </span>
          </div>
          <ScannerChip code={payload.scanner_code} />
        </div>
        <p className="mt-1.5 text-xs text-[#6B7280] leading-relaxed">
          RFID tag scanned at {formatLocalDateTime(payload.tapped_at)}. Review the complete device details below, then open the Resolve Ticket section when ready to close out.
        </p>
      </motion.div>

      {/* Complete Device Details */}
      <motion.div variants={tapSectionVariants}>
        <DeviceDetailsCard asset={asset} onNavigateAway={onNavigateAway} />
      </motion.div>

      {/* Active Ticket Context */}
      <motion.div
        variants={tapSectionVariants}
        className="rounded-2xl border border-[#E5E7EB] bg-[#F8F6F3] p-4 space-y-2.5 shadow-card"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-bold text-[#2E5D4B]">
              {ticket.ticket_number ?? ticket.id.slice(0, 8)}
            </span>
            <SeverityBadge severity={ticket.severity} />
            <RfidChip uid={asset.rfid_uid} />
          </div>
          <span className="text-xs font-medium text-[#6B7280]">
            Status: <span className="font-mono text-[#0F172A]">{ticket.status}</span>
          </span>
        </div>

        <h3 className="text-sm font-bold text-[#0F172A]">{ticket.title}</h3>
        <p className="text-xs leading-relaxed text-[#6B7280]">
          {ticket.description}
        </p>
        {ticket.images.length > 0 && <ImageGallery images={ticket.images} />}
      </motion.div>

      {/* Resolve Ticket Section Below Device Details */}
      <motion.div
        variants={tapSectionVariants}
        className={cn(
          "rounded-2xl border bg-white p-4 space-y-4 transition-all duration-200",
          showResolveFolder
            ? "border-[#2E5D4B]/45 shadow-md ring-1 ring-[#2E5D4B]/10"
            : "border-[#2E5D4B]/25 shadow-card",
        )}
      >
        <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#E8F3EF] text-[#2E5D4B]">
              <FolderCheck className="h-4 w-4" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-[#0F172A]">
                Resolve Ticket
              </h4>
              <p className="text-xs text-[#6B7280]">
                Submit root cause, parts replaced, and close out {ticket.ticket_number ?? "ticket"}
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant={showResolveFolder ? "secondary" : "primary"}
            size="sm"
            className="w-full sm:w-auto"
            onClick={() => setShowResolveFolder((prev) => !prev)}
            rightIcon={
              <motion.span
                animate={{ rotate: showResolveFolder ? 180 : 0 }}
                transition={{ duration: 0.2 }}
                className="inline-flex"
              >
                <ChevronDown className="h-4 w-4" />
              </motion.span>
            }
          >
            {showResolveFolder ? "Hide Resolve Form" : "Resolve Ticket"}
          </Button>
        </div>

        <AnimatePresence initial={false}>
          {showResolveFolder && (
            <motion.div
              key="resolve-folder"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.28, ease: TAP_EASE }}
              className="overflow-hidden"
            >
              <div className="border-t border-[#E5E7EB] pt-4">
                <ResolveTicketForm
                  ticket={ticket}
                  asset={asset}
                  onResolved={onResolved}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}
