import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { AlertCircle, PlusCircle } from "lucide-react";
import { formatLocalDateTime } from "@/lib/date";
import { RfidChip, ScannerChip } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import type { TapPayload } from "@/types/tap";
import {
  tapBannerVariants,
  tapContainerVariants,
  tapSectionVariants,
} from "./tapMotion";

export function TapUnknownTagMode({
  payload,
  onNavigateAway,
}: {
  payload: TapPayload;
  onNavigateAway: () => void;
}) {
  return (
    <motion.div
      variants={tapContainerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-4 sm:space-y-5"
    >
      <motion.div
        variants={tapBannerVariants}
        className="tap-scan-banner rounded-2xl border border-[#DC6464]/40 bg-gradient-to-br from-[#DC6464]/12 via-[#FDF2F2] to-[#DC6464]/5 p-5 space-y-3 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 text-[#b94444]">
            <motion.span
              animate={{ scale: [1, 1.12, 1] }}
              transition={{ duration: 1.4, repeat: 2, ease: "easeInOut" }}
              className="inline-flex"
            >
              <AlertCircle className="h-5 w-5" />
            </motion.span>
            <h3 className="text-base font-bold">Unregistered RFID Tag Scanned</h3>
          </div>
          <ScannerChip code={payload.scanner_code} />
        </div>

        <p className="text-sm text-[#0F172A] leading-relaxed">
          No active or archived equipment matches this RFID UID in the registry.
          Verify whether this is a newly tagged machine ready for onboarding.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <RfidChip uid={payload.rfid_uid} />
          <span className="text-xs text-[#6B7280]">
            Scanned {formatLocalDateTime(payload.tapped_at)}
          </span>
        </div>
      </motion.div>

      <motion.div variants={tapSectionVariants}>
        <Link
          to={`/tech/devices/new?rfid=${encodeURIComponent(payload.rfid_uid)}`}
          onClick={onNavigateAway}
          className="block"
        >
          <Button
            variant="primary"
            size="lg"
            className="w-full"
            leftIcon={<PlusCircle className="h-4 w-4" />}
          >
            Add Device with RFID {payload.rfid_uid}
          </Button>
        </Link>
      </motion.div>
    </motion.div>
  );
}
