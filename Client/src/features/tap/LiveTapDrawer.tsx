import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Radio, Sparkles, X } from "lucide-react";
import { RfidChip } from "@/components/ui/Badge";
import type { TapPayload } from "@/types/tap";
import { TapArchivedTagMode } from "./TapArchivedTagMode";
import { TapAssetOnlyMode } from "./TapAssetOnlyMode";
import { TapCloseoutMode } from "./TapCloseoutMode";
import { TapStartMode } from "./TapStartMode";
import { TapUnknownTagMode } from "./TapUnknownTagMode";
import { TAP_EASE } from "./tapMotion";

const MODE_ACCENT: Record<TapPayload["mode"], string> = {
  start: "from-[#16A36A] via-[#7BE0B4] to-[#2E5D4B]",
  closeout: "from-[#D99A45] via-[#F2C37E] to-[#2E5D4B]",
  asset_only: "from-[#648DAA] via-[#92B8D3] to-[#2E5D4B]",
  unknown_tag: "from-[#DC6464] via-[#F09A9A] to-[#D99A45]",
  archived_tag: "from-[#D99A45] via-[#E5B874] to-[#6B7280]",
};

export function LiveTapDrawer({
  open,
  payload,
  onClose,
  onResolved,
}: {
  open: boolean;
  payload: TapPayload | null;
  onClose: () => void;
  onResolved: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const tapKey = payload
    ? `${payload.mode}-${payload.rfid_uid}-${payload.tapped_at}`
    : "empty";

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Live RFID Tap Panel"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0F172A]/35 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 360, damping: 35, mass: 0.9 }}
            className="relative z-10 flex h-full w-full max-w-2xl flex-col border-l border-[#E5E7EB] bg-white/94 backdrop-blur-md shadow-drawer"
          >
            {/* Header */}
            <div className="relative flex items-center justify-between gap-2 border-b border-[#E5E7EB] bg-white/85 px-4 py-3.5 sm:px-5 sm:py-4">
              <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E8F3EF] text-[#2E5D4B] ring-1 ring-[#2E5D4B]/15">
                  {payload && (
                    <motion.span
                      key={`pulse-${tapKey}`}
                      initial={{ scale: 0.8, opacity: 0.7 }}
                      animate={{ scale: 1.75, opacity: 0 }}
                      transition={{ duration: 0.9, ease: "easeOut" }}
                      className="pointer-events-none absolute inset-0 rounded-xl bg-[#16A36A]/35"
                    />
                  )}
                  <Radio className="relative z-10 h-4.5 w-4.5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="truncate text-sm font-bold text-[#0F172A]">
                      Live RFID Tap Panel
                    </h2>
                    {payload && (
                      <span className="hidden items-center gap-1 rounded-full bg-[#E8F3EF] px-2 py-0.5 text-[10px] font-semibold text-[#16A36A] sm:inline-flex">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#16A36A] animate-pulse" />
                        Live
                      </span>
                    )}
                  </div>
                  <p className="truncate text-[11px] text-[#6B7280]">
                    Real-time SSE equipment &amp; ticket action stream
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                <AnimatePresence mode="popLayout">
                  {payload && (
                    <motion.div
                      key={`chip-${tapKey}`}
                      initial={{ scale: 0.82, opacity: 0, y: -4 }}
                      animate={{ scale: 1, opacity: 1, y: 0 }}
                      exit={{ scale: 0.88, opacity: 0 }}
                      transition={{ type: "spring", stiffness: 450, damping: 28 }}
                    >
                      <RfidChip uid={payload.rfid_uid} />
                    </motion.div>
                  )}
                </AnimatePresence>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close Live Tap Drawer"
                  className="rounded-xl p-2 text-[#6B7280] transition-colors hover:bg-[#F8F6F3] hover:text-[#0F172A] active:scale-95"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>

              {/* Animated Scan Progress Beam on each tap */}
              {payload && (
                <motion.div
                  key={`beam-${tapKey}`}
                  initial={{ scaleX: 0, opacity: 1 }}
                  animate={{ scaleX: 1, opacity: 0 }}
                  transition={{ duration: 0.95, ease: TAP_EASE }}
                  style={{ transformOrigin: "0% 50%" }}
                  className={`pointer-events-none absolute inset-x-0 -bottom-[1px] h-[2px] bg-gradient-to-r ${MODE_ACCENT[payload.mode]}`}
                />
              )}
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5">
              <AnimatePresence mode="wait">
                {!payload ? (
                  <motion.div
                    key="waiting"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.25, ease: TAP_EASE }}
                    className="flex h-full min-h-[340px] flex-col items-center justify-center px-4 text-center sm:px-6"
                  >
                    <div className="relative flex h-20 w-20 items-center justify-center">
                      <motion.span
                        animate={{ scale: [0.9, 1.55], opacity: [0.45, 0] }}
                        transition={{
                          duration: 2.2,
                          repeat: Infinity,
                          ease: "easeOut",
                        }}
                        className="absolute inset-0 rounded-3xl border border-[#2E5D4B]/40 bg-[#E8F3EF]/50"
                      />
                      <motion.span
                        animate={{ scale: [0.9, 1.85], opacity: [0.3, 0] }}
                        transition={{
                          duration: 2.2,
                          repeat: Infinity,
                          delay: 0.65,
                          ease: "easeOut",
                        }}
                        className="absolute inset-0 rounded-3xl border border-[#7BE0B4]/50"
                      />
                      <motion.div
                        animate={{ y: [0, -3, 0] }}
                        transition={{
                          duration: 3,
                          repeat: Infinity,
                          ease: "easeInOut",
                        }}
                        className="relative z-10 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E8F3EF] text-[#2E5D4B] shadow-sm ring-1 ring-[#2E5D4B]/20"
                      >
                        <Radio className="h-7 w-7" />
                      </motion.div>
                    </div>

                    <div className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-[#2E5D4B]/20 bg-[#E8F3EF]/70 px-3 py-1 text-[11px] font-semibold text-[#2E5D4B]">
                      <Sparkles className="h-3 w-3" />
                      13.56 MHz Reader Ready
                    </div>

                    <h3 className="mt-3 text-base font-semibold text-[#0F172A]">
                      Waiting for Hardware RFID Tap
                    </h3>
                    <p className="mt-1.5 max-w-sm text-sm text-[#6B7280] leading-relaxed">
                      Tap any equipment&apos;s 13.56 MHz RFID tag with an ESP32 scanner (or use the Mock Tap Simulator) to automatically start tickets, inspect biodata, or open close-out.
                    </p>
                  </motion.div>
                ) : (
                  <motion.div
                    key={tapKey}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.24, ease: TAP_EASE }}
                  >
                    {payload.mode === "start" ? (
                      <TapStartMode payload={payload} onNavigateAway={onClose} />
                    ) : payload.mode === "closeout" ? (
                      <TapCloseoutMode
                        payload={payload}
                        onResolved={onResolved}
                        onNavigateAway={onClose}
                      />
                    ) : payload.mode === "asset_only" ? (
                      <TapAssetOnlyMode
                        payload={payload}
                        onNavigateAway={onClose}
                      />
                    ) : payload.mode === "unknown_tag" ? (
                      <TapUnknownTagMode
                        payload={payload}
                        onNavigateAway={onClose}
                      />
                    ) : (
                      <TapArchivedTagMode
                        payload={payload}
                        onRestored={onResolved}
                      />
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
