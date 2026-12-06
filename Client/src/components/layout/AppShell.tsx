import React, { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  ChevronRight,
  Cpu,
  FileText,
  Layers,
  ListChecks,
  LogOut,
  Mail,
  Menu,
  PlusCircle,
  Radio,
  ShieldCheck,
  User as UserIcon,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "@/auth/AuthProvider";
import { Badge, RoleBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { ConnectionBadge } from "@/components/layout/ConnectionBadge";
import { LiveTapDrawer } from "@/features/tap/LiveTapDrawer";
import { MockTapSimulatorBar } from "@/features/tap/MockTapSimulatorBar";
import { useLiveTap } from "@/features/tap/useLiveTap";
import { formatLocalDate } from "@/lib/date";
import { isMockMode } from "@/lib/supabase";
import { cn } from "@/lib/utils";
import type { Role } from "@/types/auth";

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  end?: boolean;
}

function getNavItems(role: Role): NavItem[] {
  if (role === "customer") {
    return [
      {
        to: "/portal",
        label: "My Tickets",
        icon: <ListChecks className="h-4 w-4" />,
        end: true,
      },
      {
        to: "/portal/new",
        label: "Report a Fault",
        icon: <PlusCircle className="h-4 w-4" />,
      },
    ];
  }

  const techItems: NavItem[] = [
    {
      to: "/tech",
      label: "Priority Tasks",
      icon: <Layers className="h-4 w-4" />,
      end: true,
    },
    {
      to: "/tech/devices",
      label: "Equipment Registry",
      icon: <Cpu className="h-4 w-4" />,
    },
  ];

  if (role === "technician") {
    return techItems;
  }

  return [
    {
      to: "/admin",
      label: "Overview",
      icon: <Activity className="h-4 w-4" />,
      end: true,
    },
    ...techItems,
    {
      to: "/admin/devices",
      label: "Device Lifecycle",
      icon: <ShieldCheck className="h-4 w-4" />,
    },
    {
      to: "/admin/users",
      label: "Users & Techs",
      icon: <Users className="h-4 w-4" />,
    },
    {
      to: "/admin/scanners",
      label: "RFID Scanners",
      icon: <Radio className="h-4 w-4" />,
    },
    {
      to: "/admin/audit-log",
      label: "Audit Log",
      icon: <FileText className="h-4 w-4" />,
    },
  ];
}

export function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const isTechOrAdmin = user?.role === "technician" || user?.role === "admin";
  const tapState = useLiveTap(Boolean(isTechOrAdmin));

  if (!user) return null;

  const navItems = getNavItems(user.role);

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  const renderNavLinks = (onItemClick?: () => void) => (
    <nav className="space-y-1" aria-label="Primary navigation">
      {navItems.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          onClick={onItemClick}
          className={({ isActive }) =>
            cn(
              "group relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all",
              isActive
                ? "bg-[#E8F3EF] text-[#2E5D4B] font-semibold"
                : "text-[#6B7280] hover:bg-[#F8F6F3] hover:text-[#0F172A]",
            )
          }
        >
          {({ isActive }) => (
            <>
              {isActive && (
                <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-[#2E5D4B]" />
              )}
              <span
                className={cn(
                  "shrink-0 transition-colors",
                  isActive
                    ? "text-[#2E5D4B]"
                    : "text-[#6B7280] group-hover:text-[#0F172A]",
                )}
              >
                {item.icon}
              </span>
              <span className="truncate">{item.label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#F8F6F3] text-[#0F172A]">
      {/* Translucent Sticky Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E5E7EB]/85 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-2 px-3 sm:h-16 sm:gap-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-xl border border-[#E5E7EB] bg-white p-2 text-[#0F172A] transition-colors hover:bg-[#F8F6F3] lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link to="/" className="flex min-w-0 items-center gap-2 sm:gap-2.5 group">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#2E5D4B] text-white shadow-sm transition-transform group-hover:scale-[1.03] sm:h-9 sm:w-9">
                <Radio className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
              </div>
              <div className="min-w-0 leading-tight">
                <span className="block truncate text-sm font-bold tracking-tight text-[#0F172A]">
                  AutoFix
                </span>
                <span className="hidden text-[11px] text-[#6B7280] sm:block">
                  Smart Lab Maintenance &amp; RFID Ticketing
                </span>
              </div>
            </Link>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
            {isTechOrAdmin && (
              <>
                <ConnectionBadge state={tapState.connectionStatus} />
                <motion.div whileTap={{ scale: 0.96 }}>
                  <Button
                    variant={tapState.latestTap ? "mint" : "secondary"}
                    size="sm"
                    className={cn(
                      "relative px-2.5 sm:px-3.5",
                      tapState.latestTap && "ring-1 ring-[#2E5D4B]/25 shadow-sm",
                    )}
                    leftIcon={
                      <span className="relative inline-flex">
                        {tapState.latestTap && (
                          <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-[#16A36A] animate-ping" />
                        )}
                        <Radio className="h-3.5 w-3.5" />
                      </span>
                    }
                    onClick={() => tapState.setDrawerOpen(true)}
                  >
                    <span className="hidden sm:inline">Live Tap</span>
                    {!tapState.latestTap && (
                      <span className="sm:hidden">Tap</span>
                    )}
                    <AnimatePresence mode="popLayout">
                      {tapState.latestTap && (
                        <motion.span
                          key={`${tapState.latestTap.rfid_uid}-${tapState.latestTap.tapped_at}`}
                          initial={{ scale: 0.75, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0.8, opacity: 0 }}
                          transition={{ type: "spring", stiffness: 450, damping: 25 }}
                          className="ml-1 rounded-md bg-[#2E5D4B] px-1.5 py-0.5 font-mono text-[10px] text-white"
                        >
                          {tapState.latestTap.rfid_uid}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </Button>
                </motion.div>
              </>
            )}

            <div className="hidden items-center gap-2.5 rounded-xl border border-[#E5E7EB] bg-white/90 px-3 py-1.5 sm:flex">
              <div className="text-right leading-tight">
                <p className="text-xs font-semibold text-[#0F172A]">
                  {user.full_name}
                </p>
                <p className="text-[11px] text-[#6B7280]">{user.email}</p>
              </div>
              <RoleBadge role={user.role} />
            </div>

            <Button
              variant="ghost"
              size="sm"
              className="px-2 sm:px-3"
              onClick={handleLogout}
              title="Sign Out"
              aria-label="Sign Out"
              leftIcon={<LogOut className="h-4 w-4" />}
            >
              <span className="hidden md:inline">Sign Out</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content Shell */}
      <div className="mx-auto flex max-w-[1440px] gap-6 px-3 py-4 sm:px-6 sm:py-6">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 lg:block">
          <div className="sticky top-20 flex h-[calc(100vh-6rem)] flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-white/95 p-3.5 shadow-card backdrop-blur-sm">
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-0.5">
              <div>
                <p className="px-3 pb-2 pt-1 text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                  Workspace
                </p>
                {renderNavLinks()}
              </div>

              {isTechOrAdmin && isMockMode && (
                <MockTapSimulatorBar
                  onTapSimulated={(payload) => tapState.pushSimulatedTap(payload)}
                />
              )}
            </div>

            {/* Bottom Profile & Sign Out */}
            <div className="mt-3 space-y-2 border-t border-[#E5E7EB] pt-3">
              <button
                type="button"
                onClick={() => setProfileOpen(true)}
                className="group flex w-full items-center gap-2.5 rounded-xl border border-[#E5E7EB] bg-[#F8F6F3]/80 p-2.5 text-left transition-all hover:border-[#2E5D4B]/40 hover:bg-[#E8F3EF]/60"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#2E5D4B] text-xs font-bold text-white">
                  {user.full_name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-[#0F172A]">
                    {user.full_name}
                  </p>
                  <p className="truncate text-[11px] text-[#6B7280]">
                    {user.email}
                  </p>
                </div>
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#6B7280] transition-transform group-hover:translate-x-0.5 group-hover:text-[#2E5D4B]" />
              </button>

              <Button
                variant="secondary"
                size="sm"
                className="w-full justify-center"
                leftIcon={<LogOut className="h-4 w-4" />}
                onClick={handleLogout}
              >
                Sign Out
              </Button>
            </div>
          </div>
        </aside>

        {/* Main Viewport */}
        <main className="min-w-0 flex-1 pb-12">
          {isTechOrAdmin && isMockMode && (
            <div className="mb-4 lg:hidden">
              <MockTapSimulatorBar
                compact
                onTapSimulated={(payload) => tapState.pushSimulatedTap(payload)}
              />
            </div>
          )}

          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-[#0F172A]/35 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col justify-between overflow-y-auto bg-white p-4 shadow-2xl"
            >
              <div>
                <div className="mb-5 flex items-center justify-between border-b border-[#E5E7EB] pb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2E5D4B] text-white">
                      <Radio className="h-4.5 w-4.5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#0F172A]">AutoFix</p>
                      <RoleBadge role={user.role} />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Close navigation menu"
                    className="rounded-lg p-1.5 text-[#6B7280] hover:bg-[#F8F6F3]"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {renderNavLinks(() => setMobileMenuOpen(false))}
              </div>

              <div className="border-t border-[#E5E7EB] pt-4 space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setProfileOpen(true);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl border border-[#E5E7EB] bg-[#F8F6F3] p-3 text-left transition-colors hover:border-[#2E5D4B]/40"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#2E5D4B] text-xs font-bold text-white">
                    {user.full_name
                      .split(" ")
                      .map((n) => n[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-[#0F172A]">
                      {user.full_name}
                    </p>
                    <p className="truncate text-[11px] text-[#6B7280]">
                      {user.email}
                    </p>
                  </div>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#6B7280]" />
                </button>
                <Button
                  variant="secondary"
                  className="w-full"
                  leftIcon={<LogOut className="h-4 w-4" />}
                  onClick={handleLogout}
                >
                  Sign Out
                </Button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Global Live RFID Tap Slide-Over Drawer for Tech & Admin */}
      {isTechOrAdmin && (
        <LiveTapDrawer
          open={tapState.drawerOpen}
          payload={tapState.latestTap}
          onClose={() => tapState.setDrawerOpen(false)}
          onResolved={() => tapState.clearLatestTap()}
        />
      )}

      {/* User Profile Modal */}
      <Modal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        title="Account Profile"
        description="Your signed-in AutoFix workspace credentials and role."
        size="sm"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-3.5 rounded-2xl border border-[#E5E7EB] bg-[#F8F6F3] p-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#2E5D4B] text-base font-bold text-white shadow-sm">
              {user.full_name
                .split(" ")
                .map((n) => n[0])
                .join("")
                .slice(0, 2)
                .toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-base font-bold text-[#0F172A]">
                {user.full_name}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <RoleBadge role={user.role} />
                <Badge tone={user.is_active ? "success" : "error"}>
                  {user.is_active ? "Active" : "Deactivated"}
                </Badge>
              </div>
            </div>
          </div>

          <div className="space-y-2.5 rounded-2xl border border-[#E5E7EB] bg-white p-4 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-[#6B7280]">
                <Mail className="h-3.5 w-3.5" />
                Email
              </span>
              <span className="font-medium text-[#0F172A]">{user.email}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-[#6B7280]">
                <UserIcon className="h-3.5 w-3.5" />
                User ID
              </span>
              <span className="font-mono text-[11px] text-[#0F172A]">
                {user.id}
              </span>
            </div>
            {user.created_at && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#6B7280]">Member Since</span>
                <span className="font-medium text-[#0F172A]">
                  {formatLocalDate(user.created_at)}
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setProfileOpen(false)}
            >
              Close
            </Button>
            <Button
              variant="danger"
              size="sm"
              leftIcon={<LogOut className="h-3.5 w-3.5" />}
              onClick={() => {
                setProfileOpen(false);
                void handleLogout();
              }}
            >
              Sign Out
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
