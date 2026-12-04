import { describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AuthContext, type AuthContextValue } from "@/auth/AuthProvider";
import { ToastProvider } from "@/components/ui/ToastProvider";
import { LiveTapDrawer } from "@/features/tap/LiveTapDrawer";
import type { UserProfile } from "@/types/auth";
import type { TapPayload } from "@/types/tap";

function renderDrawer(payload: TapPayload | null) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const user: UserProfile = {
    id: "user-tech-1",
    email: "tech@autofix.local",
    full_name: "Arjun Mehta",
    role: "technician",
    is_active: true,
    created_at: "2026-11-26T00:00:00Z",
  };
  const auth: AuthContextValue = {
    user,
    isLoading: false,
    isDeactivated: false,
    authError: null,
    loginWithPassword: vi.fn(),
    signupCustomer: vi.fn(),
    quickLoginAs: vi.fn(),
    resetDemoWorkspace: vi.fn(),
    logout: vi.fn(),
    refreshProfile: vi.fn(),
  };

  return render(
    <QueryClientProvider client={qc}>
      <ToastProvider>
        <AuthContext.Provider value={auth}>
          <MemoryRouter>
            <LiveTapDrawer
              open
              payload={payload}
              onClose={vi.fn()}
              onResolved={vi.fn()}
            />
          </MemoryRouter>
        </AuthContext.Provider>
      </ToastProvider>
    </QueryClientProvider>,
  );
}

describe("LiveTapDrawer UI & interactions", () => {
  const baseAsset = {
    rfid_uid: "04A3B2C1",
    name: "Lab LaserJet Printer 04",
    model: "HP-M404dn",
    location: "Lab B · Desk 4",
    criticality: 4,
    status: "active" as const,
    install_date: "2024-03-01",
    warranty_expiry: "2027-03-01",
    last_service_date: "2026-08-10",
    next_service_due: "2026-11-10",
    images: [],
    recent_incidents: [],
    recent_maintenance: [],
  };

  const baseTicket = {
    id: "tkt-105",
    ticket_number: "TKT-105",
    title: "Printer offline at Desk 4",
    description: "Blinking amber fault LED",
    occurred_at: "2026-11-26T09:30:00Z",
    status: "under_review" as const,
    raised_by: { full_name: "Maya Lin" },
    images: [],
    severity: "high" as const,
    priority_score: 76,
    priority: 78.4,
  };

  it("renders waiting state when no tap payload is present", () => {
    renderDrawer(null);
    expect(screen.getByText(/Waiting for Hardware RFID Tap/i)).toBeInTheDocument();
    expect(screen.getByText(/13\.56 MHz Reader Ready/i)).toBeInTheDocument();
  });

  it("switches smoothly between Fault Complaint and Device Biodata tabs in start mode", async () => {
    const user = userEvent.setup();
    renderDrawer({
      mode: "start",
      rfid_uid: "04A3B2C1",
      tapped_at: new Date().toISOString(),
      scanner_code: "SCN-001",
      ticket: baseTicket,
      asset: baseAsset,
    });

    expect(screen.getByText(/Work Started via RFID Tap/i)).toBeInTheDocument();
    expect(screen.getByText("Blinking amber fault LED")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Device Biodata & History/i }));
    expect(await screen.findByText("Lab LaserJet Printer 04")).toBeInTheDocument();
  });

  it("reveals ResolveTicketForm smoothly when clicking Resolve Ticket in closeout mode", async () => {
    const user = userEvent.setup();
    renderDrawer({
      mode: "closeout",
      rfid_uid: "04A3B2C1",
      tapped_at: new Date().toISOString(),
      scanner_code: "SCN-001",
      ticket: baseTicket,
      asset: baseAsset,
    });

    await user.click(screen.getByRole("button", { name: /Resolve Ticket/i }));
    expect(
      await screen.findByText(/Submit Atomic Close-Out & Resolve Ticket/i),
    ).toBeInTheDocument();
  });
});
