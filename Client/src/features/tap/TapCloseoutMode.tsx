import { useState } from "react";
import { ChevronDown, ChevronUp, FolderCheck, Wrench } from "lucide-react";
import { formatLocalDateTime } from "@/lib/date";
import { RfidChip, ScannerChip, SeverityBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ImageGallery } from "@/components/ui/ImageGallery";
import type { TapPayload } from "@/types/tap";
import { DeviceDetailsCard } from "./DeviceDetailsCard";
import { ResolveTicketForm } from "./resolve/ResolveTicketForm";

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
    <div className="space-y-5">
      {/* Status Banner */}
      <div className="rounded-2xl border border-[#D99A45]/40 bg-[#F4ECE1] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Wrench className="h-4.5 w-4.5 text-[#b87a24]" />
            <span className="text-sm font-bold text-[#0F172A]">
              Device Details &amp; Active Ticket
            </span>
          </div>
          <ScannerChip code={payload.scanner_code} />
        </div>
        <p className="mt-1 text-xs text-[#6B7280]">
          RFID tag scanned at {formatLocalDateTime(payload.tapped_at)}. Review the complete device details below, then open the Resolve Ticket section when ready to close out.
        </p>
      </div>

      {/* Complete Device Details */}
      <DeviceDetailsCard asset={asset} onNavigateAway={onNavigateAway} />

      {/* Active Ticket Context */}
      <div className="rounded-2xl border border-[#E5E7EB] bg-[#F8F6F3] p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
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
      </div>

      {/* Resolve Ticket Section Below Device Details */}
      <div className="rounded-2xl border border-[#2E5D4B]/25 bg-white p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#E8F3EF] text-[#2E5D4B]">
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
            onClick={() => setShowResolveFolder((prev) => !prev)}
            rightIcon={
              showResolveFolder ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )
            }
          >
            {showResolveFolder ? "Hide Resolve Form" : "Resolve Ticket"}
          </Button>
        </div>

        {showResolveFolder && (
          <div className="border-t border-[#E5E7EB] pt-4">
            <ResolveTicketForm
              ticket={ticket}
              asset={asset}
              onResolved={onResolved}
            />
          </div>
        )}
      </div>
    </div>
  );
}
