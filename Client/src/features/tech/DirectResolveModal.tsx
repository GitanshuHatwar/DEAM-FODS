import React, { useState } from "react";
import { CheckCircle2, KeyRound, ShieldCheck } from "lucide-react";
import { useAuth } from "@/auth/AuthProvider";
import { getSupabaseClient, isMockMode } from "@/lib/supabase";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { ResolveTicketForm } from "@/features/tap/resolve/ResolveTicketForm";
import type { Asset } from "@/types/asset";
import type { TapAssetSummary, TapTicketSummary } from "@/types/tap";
import type { Ticket } from "@/types/ticket";

export function DirectResolveModal({
  open,
  onClose,
  ticket,
  asset,
}: {
  open: boolean;
  onClose: () => void;
  ticket: Ticket;
  asset?: Asset;
}) {
  const { user } = useAuth();
  const [password, setPassword] = useState("");
  const [verifiedPassword, setVerifiedPassword] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleClose = () => {
    setPassword("");
    setVerifiedPassword(null);
    setError(null);
    setVerifying(false);
    onClose();
  };

  const handleVerifyPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!password.trim()) {
      setError("Please enter your account password.");
      return;
    }

    if (!user?.email) {
      setError("Unable to identify signed-in technician.");
      return;
    }

    setVerifying(true);
    try {
      if (!isMockMode) {
        const supabase = getSupabaseClient();
        const { error: authErr } = await supabase.auth.signInWithPassword({
          email: user.email,
          password,
        });
        if (authErr) {
          setError("Incorrect password. Please try again.");
          return;
        }
      }
      setVerifiedPassword(password);
    } catch {
      setError("Unable to verify password. Please try again.");
    } finally {
      setVerifying(false);
    }
  };

  const ticketSummary: TapTicketSummary = {
    id: ticket.id,
    ticket_number: ticket.ticket_number,
    title: ticket.title,
    description: ticket.description,
    occurred_at: ticket.occurred_at,
    created_at: ticket.created_at,
    status: ticket.status,
    raised_by: { full_name: ticket.raised_by_name },
    images: ticket.images,
    severity: ticket.severity,
    priority_score: ticket.priority_score,
    priority_override: ticket.priority_override,
    priority: ticket.priority_score,
    triage: ticket.triage,
  };

  const assetSummary: TapAssetSummary = {
    rfid_uid: asset?.rfid_uid ?? ticket.asset_rfid,
    name: asset?.name ?? ticket.asset_name,
    model: asset?.model ?? ticket.asset_model ?? "",
    serial_no: asset?.serial_no ?? "",
    location: asset?.location ?? ticket.asset_location,
    criticality: asset?.criticality ?? ticket.asset_criticality ?? 3,
    status: asset?.status ?? "active",
    install_date: asset?.install_date ?? null,
    warranty_expiry: asset?.warranty_expiry ?? null,
    last_service_date: asset?.last_service_date ?? null,
    next_service_due: asset?.next_service_due ?? null,
    notes: asset?.notes ?? null,
    specs: asset?.specs ?? {},
    images: asset?.images.map((img) => img.url) ?? [],
    recent_incidents: asset?.recent_incidents ?? [],
    recent_maintenance: asset?.recent_maintenance ?? [],
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={`Resolve ${ticket.ticket_number} Without RFID`}
      description={
        verifiedPassword
          ? "Password verified. Complete the close-out & maintenance record below."
          : "Verify your technician password to resolve this ticket without tapping the physical RFID card."
      }
      size={verifiedPassword ? "lg" : "sm"}
    >
      {!verifiedPassword ? (
        <form onSubmit={handleVerifyPassword} className="space-y-4">
          <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F6F3] p-3.5 text-xs">
            <p className="text-[#6B7280]">Verifying technician account</p>
            <p className="mt-0.5 font-semibold text-[#0F172A]">
              {user?.full_name} ({user?.email})
            </p>
          </div>

          {error && (
            <div className="rounded-xl border border-[#DC6464]/35 bg-[#DC6464]/10 p-3 text-xs font-medium text-[#b94444]">
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="direct-resolve-password"
              className="block text-xs font-semibold uppercase tracking-wide text-[#6B7280]"
            >
              Technician Password *
            </label>
            <div className="relative mt-1.5">
              <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
              <input
                id="direct-resolve-password"
                type="password"
                autoFocus
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="input-field pl-9"
              />
            </div>
            {isMockMode && (
              <p className="mt-1.5 text-[11px] text-[#6B7280]">
                Demo mode: enter any non-empty password to verify.
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button type="button" variant="secondary" size="sm" onClick={handleClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={verifying}
              leftIcon={<ShieldCheck className="h-4 w-4" />}
            >
              Verify &amp; Continue
            </Button>
          </div>
        </form>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-2 rounded-xl border border-[#2E5D4B]/25 bg-[#E8F3EF] px-3.5 py-2.5 text-xs font-medium text-[#2E5D4B]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>
              Technician identity verified. Submitting will resolve the ticket without an RFID tap.
            </span>
          </div>

          <ResolveTicketForm
            ticket={ticketSummary}
            asset={assetSummary}
            directPassword={verifiedPassword}
            onResolved={handleClose}
          />
        </div>
      )}
    </Modal>
  );
}
