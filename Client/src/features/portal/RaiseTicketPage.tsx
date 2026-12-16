import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Send } from "lucide-react";
import { api } from "@/lib/api";
import { toLocalDateTimeInputValue } from "@/lib/date";
import type { CompressedImageResult } from "@/lib/imageCompression";
import { computeAggregateCriticalityScore } from "@/lib/priority";
import { queryKeys } from "@/lib/queryClient";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useToast } from "@/components/ui/ToastProvider";
import type { Asset } from "@/types/asset";
import type { HardwareDamageLevel, WorkDisturbanceLevel } from "@/types/ticket";
import { DeviceSelector } from "./DeviceSelector";
import { ImageDropzone } from "./ImageDropzone";

const EXAMPLE_ISSUES = [
  "Printer Offline",
  "Monitor No Signal",
  "Abnormal Noise / Heat",
  "Calibration Drift",
];

const WORK_DISTURBANCE_OPTIONS: Array<{
  value: WorkDisturbanceLevel;
  label: string;
  hint: string;
}> = [
  { value: 1, label: "1 · Minimal", hint: "Work continues normally" },
  { value: 2, label: "2 · Minor", hint: "Slight slowdown" },
  { value: 3, label: "3 · Moderate", hint: "Workaround needed" },
  { value: 4, label: "4 · Major", hint: "Most tasks blocked" },
  { value: 5, label: "5 · Work Stopped", hint: "Complete halt" },
];

const HARDWARE_DAMAGE_OPTIONS: Array<{
  value: HardwareDamageLevel;
  label: string;
  hint: string;
}> = [
  { value: 1, label: "1 · Minor", hint: "Cosmetic / low risk" },
  { value: 2, label: "2 · Moderate", hint: "Needs repair soon" },
  { value: 3, label: "3 · Severe Damage", hint: "Critical hardware failure" },
];

export function RaiseTicketPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();

  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [workstation, setWorkstation] = useState("");
  const [title, setTitle] = useState("");
  const [occurredAtLocal, setOccurredAtLocal] = useState(() =>
    toLocalDateTimeInputValue(),
  );
  const [description, setDescription] = useState("");
  const [workDisturbance, setWorkDisturbance] =
    useState<WorkDisturbanceLevel>(3);
  const [hardwareDamage, setHardwareDamage] =
    useState<HardwareDamageLevel>(1);
  const [images, setImages] = useState<CompressedImageResult[]>([]);
  const [formError, setFormError] = useState<string | null>(null);

  const aggregateCriticalityScore = computeAggregateCriticalityScore(
    workDisturbance,
    hardwareDamage,
  );

  const createMutation = useMutation({
    mutationFn: () => {
      if (!selectedAsset) {
        throw new Error("Please select or validate an active equipment RFID.");
      }
      const occurredIso = occurredAtLocal
        ? new Date(occurredAtLocal).toISOString()
        : new Date().toISOString();

      return api.tickets.create({
        asset_rfid: selectedAsset.rfid_uid,
        title,
        description,
        occurred_at: occurredIso,
        workstation: workstation.trim() || undefined,
        work_disturbance: workDisturbance,
        hardware_damage: hardwareDamage,
        images: images.map((i) => i.file),
      });
    },
    onSuccess: (created) => {
      void qc.invalidateQueries({ queryKey: queryKeys.tickets() });
      toast.success(
        `Ticket ${created.ticket_number} submitted`,
        `Assigned ${created.severity.toUpperCase()} priority and queued for technician triage.`,
      );
      navigate("/portal");
    },
    onError: (err) => {
      setFormError(
        err instanceof Error ? err.message : "Unable to submit maintenance ticket.",
      );
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!selectedAsset) {
      setFormError("Step 1: Select an equipment item or validate a valid RFID UID.");
      return;
    }
    if (title.trim().length < 4) {
      setFormError("Step 2: Enter a concise issue title (at least 4 characters).");
      return;
    }
    if (description.trim().length < 10) {
      setFormError(
        "Step 4: Please describe the observed symptoms (at least 10 characters).",
      );
      return;
    }
    createMutation.mutate();
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Link
            to="/portal"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B7280] hover:text-[#2E5D4B]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to My Tickets
          </Link>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#0F172A]">
            Report Equipment Fault
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Submit an equipment issue in under 2 minutes. Our triage engine prioritizes safety and critical downtime automatically.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {formError && (
          <div className="rounded-2xl border border-[#DC6464]/35 bg-[#DC6464]/10 px-4 py-3 text-sm font-medium text-[#b94444]">
            {formError}
          </div>
        )}

        {/* Section 1: Device or Equipment Details */}
        <Card padding="lg">
          <div className="mb-4 flex items-center gap-3">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#2E5D4B] text-xs font-bold text-white">
              1
            </span>
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">
                Device or Equipment Details
              </h2>
              <p className="text-xs text-[#6B7280]">
                Choose from active equipment or scan/type the asset&apos;s RFID tag UID.
              </p>
            </div>
          </div>

          <DeviceSelector
            selectedAsset={selectedAsset}
            onSelect={setSelectedAsset}
          />

          <div className="mt-4">
            <label
              htmlFor="workstation-context"
              className="block text-xs font-semibold uppercase tracking-wide text-[#6B7280]"
            >
              Workstation / Desk Context (Optional)
            </label>
            <input
              id="workstation-context"
              type="text"
              value={workstation}
              onChange={(e) => setWorkstation(e.target.value)}
              placeholder="e.g. Desk D · Lab Bench 4"
              className="input-field mt-1.5"
            />
          </div>
        </Card>

        {/* Section 2: What is the Issue */}
        <Card padding="lg">
          <div className="mb-4 flex items-center gap-3">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#2E5D4B] text-xs font-bold text-white">
              2
            </span>
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">
                What is the Issue?
              </h2>
              <p className="text-xs text-[#6B7280]">
                Provide a short summary and when you noticed the fault.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="issue-title"
                className="block text-xs font-semibold uppercase tracking-wide text-[#6B7280]"
              >
                Issue Summary *
              </label>
              <input
                id="issue-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Printer offline and amber warning LED flashing"
                className="input-field mt-1.5"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {EXAMPLE_ISSUES.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setTitle(chip)}
                    className="rounded-lg border border-[#E5E7EB] bg-[#F8F6F3] px-2.5 py-1 text-xs font-medium text-[#6B7280] transition hover:border-[#2E5D4B]/30 hover:bg-[#E8F3EF] hover:text-[#2E5D4B]"
                  >
                    + {chip}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="occurred-at"
                className="block text-xs font-semibold uppercase tracking-wide text-[#6B7280]"
              >
                Issue Occurred At
              </label>
              <input
                id="occurred-at"
                type="datetime-local"
                value={occurredAtLocal}
                onChange={(e) => setOccurredAtLocal(e.target.value)}
                className="input-field mt-1.5 sm:max-w-xs"
              />
            </div>
          </div>
        </Card>

        {/* Section 3: Device Criticality Rating */}
        <Card padding="lg">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#2E5D4B] text-xs font-bold text-white">
                3
              </span>
              <div>
                <h2 className="text-base font-semibold text-[#0F172A]">
                  Device Criticality Rating
                </h2>
                <p className="text-xs text-[#6B7280]">
                  Rate operational disturbance and hardware damage to compute your ticket&apos;s aggregate criticality score.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[#2E5D4B]/25 bg-[#E8F3EF] px-3 py-1.5 text-right">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#2E5D4B]">
                Aggregate Score
              </p>
              <p className="font-mono text-lg font-bold text-[#0F172A]">
                {aggregateCriticalityScore}
                <span className="text-xs font-normal text-[#6B7280]">/100</span>
              </p>
            </div>
          </div>

          <div className="space-y-5">
            {/* Scale 1: Work Stopped / Disturbance (1-5, higher weightage) */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold uppercase tracking-wide text-[#0F172A]">
                  1. Work Stopped / Disturbance (1–5) *
                </label>
                <span className="rounded-full bg-[#E8F3EF] px-2.5 py-0.5 text-[11px] font-semibold text-[#2E5D4B]">
                  Higher Weightage (70% max)
                </span>
              </div>
              <div className="mt-2 grid gap-2 sm:grid-cols-5">
                {WORK_DISTURBANCE_OPTIONS.map((opt) => {
                  const selected = workDisturbance === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setWorkDisturbance(opt.value)}
                      aria-pressed={selected}
                      className={cn(
                        "rounded-xl border p-2.5 text-left transition-all",
                        selected
                          ? "border-[#2E5D4B] bg-[#E8F3EF] ring-1 ring-[#2E5D4B]/30"
                          : "border-[#E5E7EB] bg-white hover:border-[#2E5D4B]/40",
                      )}
                    >
                      <p
                        className={cn(
                          "text-xs font-bold",
                          selected ? "text-[#2E5D4B]" : "text-[#0F172A]",
                        )}
                      >
                        {opt.label}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#6B7280]">
                        {opt.hint}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Scale 2: Hardware Criticality Damage (1-3, lower priority) */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold uppercase tracking-wide text-[#0F172A]">
                  2. Hardware Criticality / Damage (1–3) *
                </label>
                <span className="rounded-full bg-[#F8F6F3] border border-[#E5E7EB] px-2.5 py-0.5 text-[11px] font-medium text-[#6B7280]">
                  Lower Priority (30% max)
                </span>
              </div>
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                {HARDWARE_DAMAGE_OPTIONS.map((opt) => {
                  const selected = hardwareDamage === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setHardwareDamage(opt.value)}
                      aria-pressed={selected}
                      className={cn(
                        "rounded-xl border p-3 text-left transition-all",
                        selected
                          ? opt.value === 3
                            ? "border-[#DC6464] bg-[#FEF2F2] ring-1 ring-[#DC6464]/30"
                            : "border-[#2E5D4B] bg-[#E8F3EF] ring-1 ring-[#2E5D4B]/30"
                          : "border-[#E5E7EB] bg-white hover:border-[#2E5D4B]/40",
                      )}
                    >
                      <p
                        className={cn(
                          "text-xs font-bold",
                          selected
                            ? opt.value === 3
                              ? "text-[#b94444]"
                              : "text-[#2E5D4B]"
                            : "text-[#0F172A]",
                        )}
                      >
                        {opt.label}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#6B7280]">
                        {opt.hint}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </Card>

        {/* Section 4: Describe the Fault & Optional Photo */}
        <Card padding="lg">
          <div className="mb-4 flex items-center gap-3">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#2E5D4B] text-xs font-bold text-white">
              4
            </span>
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">
                Describe the Fault &amp; Optional Photo
              </h2>
              <p className="text-xs text-[#6B7280]">
                Include error codes, strange sounds, heat/smoke signs, or steps before failure.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="fault-description"
                className="block text-xs font-semibold uppercase tracking-wide text-[#6B7280]"
              >
                Detailed Fault Description *
              </label>
              <textarea
                id="fault-description"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what happened, any error message on the display, and whether it prevents lab work from continuing…"
                className="input-field mt-1.5"
              />
              <p className="mt-1 text-right text-[11px] text-[#6B7280]">
                {description.trim().length} characters
              </p>
            </div>

            <ImageDropzone items={images} onChange={setImages} maxFiles={2} />
          </div>
        </Card>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
          <Button
            variant="secondary"
            className="w-full sm:w-auto"
            onClick={() => navigate("/portal")}
            disabled={createMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full sm:w-auto"
            isLoading={createMutation.isPending}
            leftIcon={<Send className="h-4 w-4" />}
          >
            Submit Maintenance Ticket
          </Button>
        </div>
      </form>
    </div>
  );
}
