import { Link } from "react-router-dom";
import { Calendar, Cpu, ExternalLink, MapPin, Radio, Wrench } from "lucide-react";
import { AssetStatusBadge, RfidChip } from "@/components/ui/Badge";
import { ImageGallery } from "@/components/ui/ImageGallery";
import { formatLocalDate, isDateOverdue } from "@/lib/date";
import { cn } from "@/lib/utils";
import type { TapAssetSummary } from "@/types/tap";

export function DeviceDetailsCard({
  asset,
  onNavigateAway,
}: {
  asset: TapAssetSummary;
  onNavigateAway?: () => void;
}) {
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 space-y-4 shadow-card">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Cpu className="h-4 w-4 shrink-0 text-[#2E5D4B]" />
              <h3 className="text-base font-bold text-[#0F172A]">{asset.name}</h3>
            </div>
            <p className="mt-0.5 text-xs text-[#6B7280]">
              {asset.model || "No model"}
              {asset.serial_no ? ` · SN ${asset.serial_no}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <AssetStatusBadge status={asset.status} />
            <RfidChip uid={asset.rfid_uid} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#E5E7EB] bg-[#F8F6F3] p-3 text-xs sm:grid-cols-2">
          <div>
            <span className="block text-[#6B7280]">Location</span>
            <span className="mt-0.5 flex items-center gap-1 font-medium text-[#0F172A]">
              <MapPin className="h-3 w-3 text-[#2E5D4B]" />
              {asset.location || "—"}
            </span>
          </div>
          <div>
            <span className="block text-[#6B7280]">Criticality</span>
            <span className="mt-0.5 block font-mono font-semibold text-[#0F172A]">
              Tier {asset.criticality} / 5
            </span>
          </div>
          <div>
            <span className="block text-[#6B7280]">Install Date</span>
            <span className="mt-0.5 block font-medium text-[#0F172A]">
              {formatLocalDate(asset.install_date)}
            </span>
          </div>
          <div>
            <span className="block text-[#6B7280]">Warranty Expiry</span>
            <span className="mt-0.5 block font-medium text-[#0F172A]">
              {formatLocalDate(asset.warranty_expiry)}
            </span>
          </div>
          <div>
            <span className="block text-[#6B7280]">Last Serviced</span>
            <span className="mt-0.5 block font-medium text-[#0F172A]">
              {formatLocalDate(asset.last_service_date)}
            </span>
          </div>
          <div>
            <span className="block text-[#6B7280]">Next Service Due</span>
            <span
              className={cn(
                "mt-0.5 block font-medium",
                isDateOverdue(asset.next_service_due)
                  ? "font-semibold text-[#D99A45]"
                  : "text-[#0F172A]",
              )}
            >
              {formatLocalDate(asset.next_service_due)}
            </span>
          </div>
        </div>

        {asset.notes && (
          <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F6F3]/60 px-3 py-2 text-xs">
            <span className="font-semibold text-[#6B7280]">Notes: </span>
            <span className="text-[#0F172A]">{asset.notes}</span>
          </div>
        )}

        {asset.specs && Object.keys(asset.specs).length > 0 && (
          <div>
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
              Technical Specifications
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {Object.entries(asset.specs).map(([k, v]) => (
                <div
                  key={k}
                  className="rounded-lg border border-[#E5E7EB] bg-[#F8F6F3]/60 px-2.5 py-1.5 text-xs transition-colors hover:border-[#2E5D4B]/30"
                >
                  <span className="text-[#6B7280]">{k}: </span>
                  <span className="font-medium text-[#0F172A]">{v}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {asset.images.length > 0 && (
          <div>
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
              Device Photos ({asset.images.length})
            </p>
            <ImageGallery images={asset.images} />
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
            Recent Incidents &amp; Maintenance
          </p>
          <Link
            to={`/tech/devices/${asset.rfid_uid}`}
            onClick={onNavigateAway}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#2E5D4B] hover:underline"
          >
            Full History
            <ExternalLink className="h-3 w-3" />
          </Link>
        </div>

        {asset.recent_incidents.length === 0 && asset.recent_maintenance.length === 0 ? (
          <p className="text-xs text-[#6B7280]">
            No prior incidents or maintenance records.
          </p>
        ) : (
          <div className="space-y-2">
            {asset.recent_incidents.slice(0, 3).map((inc) => (
              <div
                key={inc.id}
                className="rounded-xl border border-[#E5E7EB] bg-[#F8F6F3] p-2.5 text-xs"
              >
                <p className="flex items-center gap-1.5 font-semibold text-[#0F172A]">
                  <Radio className="h-3 w-3 text-[#D99A45]" />
                  {inc.summary}
                </p>
                {inc.resolution && (
                  <p className="mt-0.5 text-[#6B7280]">{inc.resolution}</p>
                )}
              </div>
            ))}
            {asset.recent_maintenance.slice(0, 3).map((log) => (
              <div
                key={log.id}
                className="rounded-xl border border-[#E5E7EB] bg-white p-2.5 text-xs"
              >
                <p className="flex items-center gap-1.5 font-semibold capitalize text-[#2E5D4B]">
                  <Wrench className="h-3 w-3" />
                  {log.type} Maintenance ·{" "}
                  <Calendar className="h-3 w-3 text-[#6B7280]" />
                  {formatLocalDate(log.performed_at)}
                </p>
                {log.report && (
                  <p className="mt-0.5 text-[#6B7280]">{log.report}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
