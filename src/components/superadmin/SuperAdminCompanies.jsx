import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ChevronDown,
  Coins,
  Crown,
  FilterX,
  Gauge,
  IndianRupee,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users,
  UserX,
  Clock,
} from "lucide-react";
import toast from "react-hot-toast";

import adminService from "../../services/adminService";
import useAuthStore from "../../store/authStore";
import SelectField from "../common/SelectField";
import { AccountStatusModal, ManageCreditsModal } from "./UserAdminActionsModals";

function formatDate(value) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleDateString("en-IN", { dateStyle: "medium" });
  } catch {
    return "—";
  }
}

function formatInr(val) {
  const num = Number(val || 0);
  return `₹${num.toLocaleString("en-IN", { minimumFractionDigits: num % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 })}`;
}

const SUB_STATUS_BADGE = {
  active: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  cancelled_active: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  free: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  expired: "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300",
  cancelled: "bg-orange-50 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300",
  refunded: "bg-purple-50 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300",
};

const SUB_STATUS_LABEL = {
  active: "Active",
  cancelled_active: "Cancelled (Active)",
  free: "Free",
  expired: "Expired",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

function CreditMiniBar({ available = 0, allocated = 0, color = "#2563EB" }) {
  const denom = Math.max(1, Number(allocated || available || 1));
  const pct = Math.min(100, Math.max(0, Math.round((Number(available || 0) / denom) * 100)));
  return (
    <div className="w-full min-w-0">
      <div className="flex items-baseline justify-between gap-1 text-xs">
        <span className="font-semibold text-slate-900 dark:text-slate-100">{available}</span>
        <span className="text-[11px] text-slate-400">/ {allocated}</span>
      </div>
      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
        <div
          className="h-full rounded-full transition-all"
          style={{ width: `${pct}%`, backgroundColor: Number(available || 0) === 0 ? "#dc2626" : color }}
        />
      </div>
    </div>
  );
}

function SummaryMetricCard({ title, value, subtitle, icon: Icon, active, onClick, accent = "blue" }) {
  const accentStyles = {
    blue: "bg-blue-50 text-[#2563EB] dark:bg-blue-500/15 dark:text-blue-400",
    navy: "bg-slate-100 text-[#0B1528] dark:bg-slate-800 dark:text-slate-200",
    emerald: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400",
    amber: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400",
    red: "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-400",
  };
  const Comp = onClick ? "button" : "div";
  return (
    <Comp
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={`metric-card flex flex-col justify-between gap-2 text-left transition ${
        onClick ? "metric-card-clickable cursor-pointer" : ""
      } ${active ? "!border-[#2563EB] ring-2 ring-[#2563EB]/20" : ""}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {title}
          </p>
          <p className="mt-1 text-xl font-bold tracking-tight text-[#0B1528] dark:text-white sm:text-2xl">
            {value}
          </p>
        </div>
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${accentStyles[accent] || accentStyles.blue}`}>
          <Icon size={17} />
        </div>
      </div>
      {subtitle && <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{subtitle}</p>}
    </Comp>
  );
}

function SuperAdminCompanies() {
  const navigate = useNavigate();
  const me = useAuthStore((s) => s.user);
  const isSuperAdmin = me?.role === "super_admin";

  const [users, setUsers] = useState([]);
  const [summary, setSummary] = useState(null);
  const [availablePlans, setAvailablePlans] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [planFilter, setPlanFilter] = useState("all");
  const [subStatusFilter, setSubStatusFilter] = useState("all");
  const [accountStatusFilter, setAccountStatusFilter] = useState("all");
  const [registeredFrom, setRegisteredFrom] = useState("");
  const [registeredTo, setRegisteredTo] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    pageSize: 20,
    totalPages: 1,
    hasNext: false,
    hasPrev: false,
  });

  const [creditsModalUser, setCreditsModalUser] = useState(null);
  const [accountModalUser, setAccountModalUser] = useState(null);

  const isFirstLoad = useRef(true);

  const fetchUsers = async (targetPage = page) => {
    try {
      setLoading(true);
      if (isSuperAdmin) {
        const res = await adminService.getAdminUsersAnalytics({
          search: search.trim() || undefined,
          plan: planFilter !== "all" ? planFilter : undefined,
          subscriptionStatus: subStatusFilter !== "all" ? subStatusFilter : undefined,
          accountStatus: accountStatusFilter !== "all" ? accountStatusFilter : undefined,
          registeredFrom: registeredFrom || undefined,
          registeredTo: registeredTo || undefined,
          sort: sortBy,
          page: targetPage,
          pageSize: 20,
        });
        setUsers(res.users || []);
        setSummary(res.summary || null);
        setAvailablePlans(res.availablePlans || []);
        if (res.pagination) setPagination(res.pagination);
      } else {
        const res = await adminService.getCompanies({
          search: search.trim() || undefined,
          page: targetPage,
          pageSize: 25,
        });
        const mapped = (res.companies || []).map((c) => ({
          id: c.id,
          name: c.name || c.companyName,
          email: c.email,
          role: c.role,
          isActive: Boolean(c.isActive),
          createdAt: c.createdAt,
          savedLeadsCount: c.totalLeads || 0,
          totalSearches: 0,
          totalPaymentsInr: 0,
        }));
        setUsers(mapped);
        if (res.pagination) setPagination(res.pagination);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isFirstLoad.current) {
      isFirstLoad.current = false;
      fetchUsers(page);
      return;
    }
    const timeout = setTimeout(() => {
      fetchUsers(page);
    }, 300);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, planFilter, subStatusFilter, accountStatusFilter, registeredFrom, registeredTo, sortBy, page, isSuperAdmin]);

  const hasActiveFilters = Boolean(
    search.trim() ||
      planFilter !== "all" ||
      subStatusFilter !== "all" ||
      accountStatusFilter !== "all" ||
      registeredFrom ||
      registeredTo
  );

  const clearFilters = () => {
    setSearch("");
    setPlanFilter("all");
    setSubStatusFilter("all");
    setAccountStatusFilter("all");
    setRegisteredFrom("");
    setRegisteredTo("");
    setSortBy("newest");
    setPage(1);
  };

  return (
    <div className="page-shell">
      {/* Header */}
      <div className="page-header">
        <div>
          <div className="eyebrow">User Management & Analytics</div>
          <h1 className="page-title">Users</h1>
          <p className="page-description">
            Inspect user accounts, subscriptions, Search & Save credit balances, lead activity, payments, and coupons.
          </p>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          {isSuperAdmin && (
            <Link to="/admin/credits-management" className="btn-secondary flex-1 sm:flex-initial">
              <Gauge size={16} /> Credits & Plans
            </Link>
          )}
          <Link
            to="/admin/users/register"
            className="btn-primary flex-1 !bg-[#2563EB] hover:!bg-blue-700 sm:flex-initial"
          >
            <UserPlus size={16} /> Register User
          </Link>
        </div>
      </div>

      {/* Super Admin Dashboard Statistics */}
      {isSuperAdmin && summary && (
        <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
          <SummaryMetricCard
            title="Total Users"
            value={summary.totalUsers ?? 0}
            subtitle="Registered accounts"
            icon={Users}
            accent="navy"
            active={!hasActiveFilters}
            onClick={clearFilters}
          />
          <SummaryMetricCard
            title="Active Users"
            value={summary.activeUsers ?? 0}
            subtitle={`${summary.suspendedUsers ?? 0} suspended`}
            icon={UserCheck}
            accent="emerald"
            active={accountStatusFilter === "active" && subStatusFilter === "all"}
            onClick={() => {
              setAccountStatusFilter("active");
              setSubStatusFilter("all");
              setPage(1);
            }}
          />
          <SummaryMetricCard
            title="Free Plan"
            value={summary.freePlanUsers ?? 0}
            subtitle="Lifetime starter tier"
            icon={Coins}
            accent="navy"
            active={subStatusFilter === "free"}
            onClick={() => {
              setSubStatusFilter("free");
              setAccountStatusFilter("all");
              setPage(1);
            }}
          />
          <SummaryMetricCard
            title="Pro Subscribers"
            value={summary.proSubscribers ?? 0}
            subtitle="Active subscriptions"
            icon={Crown}
            accent="blue"
            active={subStatusFilter === "active"}
            onClick={() => {
              setSubStatusFilter("active");
              setAccountStatusFilter("all");
              setPage(1);
            }}
          />
          <SummaryMetricCard
            title="Expired Subs"
            value={summary.expiredSubscriptions ?? 0}
            subtitle="Needs renewal"
            icon={Clock}
            accent="red"
            active={subStatusFilter === "expired"}
            onClick={() => {
              setSubStatusFilter("expired");
              setAccountStatusFilter("all");
              setPage(1);
            }}
          />
          <SummaryMetricCard
            title="Total Revenue"
            value={formatInr(summary.totalRevenueInr)}
            subtitle="Verified INR payments"
            icon={IndianRupee}
            accent="blue"
          />
          <SummaryMetricCard
            title="Never Purchased"
            value={summary.neverPurchasedUsers ?? 0}
            subtitle="No paid orders yet"
            icon={UserX}
            accent="amber"
            active={subStatusFilter === "never_purchased"}
            onClick={() => {
              setSubStatusFilter("never_purchased");
              setAccountStatusFilter("all");
              setPage(1);
            }}
          />
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="data-card p-3 sm:p-4">
        <div className=" grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-12">
          <div className="relative lg:col-span-4">
            <Search size={16} className="field-icon" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by user name or email..."
              className="field w-full !pl-9"
            />
          </div>

          {isSuperAdmin && (
            <>
              <div className="lg:col-span-2">
                <SelectField
                
                  value={planFilter}
                  onChange={(v) => { setPlanFilter(v); setPage(1); }}
                  options={[
                    { value: "all", label: "All Plans" },
                    { value: "free", label: "Free Plan Only" },
                    ...availablePlans
                      .filter((p) => !p.isDefaultFree)
                      .map((p) => ({ value: p.code, label: p.name })),
                  ]}
                />
              </div>

              <div className="lg:col-span-2">
                <SelectField
                  value={subStatusFilter}
                  onChange={(v) => { setSubStatusFilter(v); setPage(1); }}
                  options={[
                    { value: "all", label: "All Sub Statuses" },
                    { value: "active", label: "Active Subscriptions" },
                    { value: "free", label: "Free Plan" },
                    { value: "expired", label: "Expired Subscriptions" },
                    { value: "cancelled", label: "Cancelled" },
                    { value: "never_purchased", label: "Never Purchased" },
                  ]}
                />
              </div>

              <div className="lg:col-span-2">
                <SelectField
                  value={accountStatusFilter}
                  onChange={(v) => { setAccountStatusFilter(v); setPage(1); }}
                  options={[
                    { value: "all", label: "Account: All" },
                    { value: "active", label: "Account: Active" },
                    { value: "suspended", label: "Account: Suspended" },
                  ]}
                />
              </div>

              <div className="lg:col-span-2">
                <SelectField
                  value={sortBy}
                  onChange={(v) => { setSortBy(v); setPage(1); }}
                  options={[
                    { value: "newest", label: "Sort: Newest" },
                    { value: "oldest", label: "Sort: Oldest" },
                    { value: "name", label: "Sort: Name (A-Z)" },
                  ]}
                />
              </div>
            </>
          )}
        </div>

        {isSuperAdmin && (
          <div className="mt-2.5 flex flex-col gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center">
              <div className="flex items-center gap-2">
                <span className="shrink-0 text-xs font-medium text-slate-500">Registered From</span>
                <input
                  type="date"
                  value={registeredFrom}
                  onChange={(e) => { setRegisteredFrom(e.target.value); setPage(1); }}
                  className="field w-full sm:w-auto"
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="shrink-0 text-xs font-medium text-slate-500">To</span>
                <input
                  type="date"
                  value={registeredTo}
                  onChange={(e) => { setRegisteredTo(e.target.value); setPage(1); }}
                  className="field w-full sm:w-auto"
                />
              </div>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="btn-secondary !min-h-[34px] text-xs"
              >
                <FilterX size={14} /> Clear Filters
              </button>
            )}
          </div>
        )}
      </div>

      {/* Results Container */}
      <div className="data-card">
        {loading ? (
          <div className="empty-state">Loading users...</div>
        ) : users.length === 0 ? (
          <div className="empty-state">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
              <Users size={20} className="text-slate-400" />
            </div>
            <p className="font-semibold text-slate-700 dark:text-slate-200">No matching users found</p>
            <p className="text-xs text-slate-500">Try clearing filters or updating your search query.</p>
          </div>
        ) : (
          <>
            {/* Mobile / Tablet Vertically Stacked Cards (< 1024px) */}
            <div className="divide-y divide-slate-100 dark:divide-slate-800 lg:hidden">
              {users.map((u) => {
                const effStatus = u.subscription?.effectiveStatus || "free";
                return (
                  <div key={u.id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0B1528] font-bold text-white dark:bg-[#2563EB]">
                          {u.name?.charAt(0)?.toUpperCase() || "?"}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-[#0B1528] dark:text-white">{u.name}</p>
                          <p className="truncate text-xs text-slate-500 dark:text-slate-400">{u.email}</p>
                        </div>
                      </div>
                      <span
                        className={`badge shrink-0 ${
                          u.isActive
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                            : "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300"
                        }`}
                      >
                        {u.isActive ? "Active" : "Suspended"}
                      </span>
                    </div>

                    {isSuperAdmin && (
                      <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40">
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                            Subscription
                          </p>
                          <p className="mt-0.5 truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                            {u.subscription?.planName || "Free Plan"}
                          </p>
                          <span className={`badge mt-1 ${SUB_STATUS_BADGE[effStatus] || SUB_STATUS_BADGE.free}`}>
                            {SUB_STATUS_LABEL[effStatus] || effStatus}
                          </span>
                        </div>
                        <div className="space-y-2">
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                              Search Credits
                            </p>
                            <CreditMiniBar
                              available={u.searchCredits?.available}
                              allocated={u.searchCredits?.allocated}
                              color="#2563EB"
                            />
                          </div>
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                              Save Credits
                            </p>
                            <CreditMiniBar
                              available={u.saveCredits?.available}
                              allocated={u.saveCredits?.allocated}
                              color="#0B1528"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Expandable Secondary Stats */}
                    <details className="group rounded-xl border border-slate-100 px-3 py-2 text-xs dark:border-slate-800">
                      <summary className="flex cursor-pointer list-none items-center justify-between font-medium text-slate-600 dark:text-slate-300">
                        <span>More account metrics</span>
                        <ChevronDown size={14} className="transition-transform group-open:rotate-180" />
                      </summary>
                      <div className="mt-2.5 grid grid-cols-2 gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                        <div>
                          <span className="text-slate-400">Registered:</span>{" "}
                          <span className="font-medium">{formatDate(u.createdAt)}</span>
                        </div>
                        <div>
                          <span className="text-slate-400">Role:</span>{" "}
                          <span className="font-medium capitalize">{u.role?.replace("_", " ")}</span>
                        </div>
                        <div>
                          <span className="text-slate-400">Saved Leads:</span>{" "}
                          <span className="font-semibold">{u.savedLeadsCount ?? 0}</span>
                        </div>
                        {isSuperAdmin && (
                          <>
                            <div>
                              <span className="text-slate-400">Searches:</span>{" "}
                              <span className="font-semibold">{u.totalSearches ?? 0}</span>
                            </div>
                            <div>
                              <span className="text-slate-400">Total Paid:</span>{" "}
                              <span className="font-semibold text-[#2563EB]">
                                {formatInr(u.totalPaymentsInr)}
                              </span>
                            </div>
                            <div>
                              <span className="text-slate-400">Auth:</span>{" "}
                              <span className="font-medium">{u.authMethodLabel}</span>
                            </div>
                          </>
                        )}
                      </div>
                    </details>

                    <div className="flex flex-wrap gap-2">
                      <Link
                        to={`/admin/users/${u.id}`}
                        className="btn-primary min-w-[140px] flex-1 !bg-[#2563EB] hover:!bg-blue-700"
                      >
                        View Details <ArrowRight size={14} />
                      </Link>
                      {isSuperAdmin && (
                        <button
                          type="button"
                          onClick={() => setCreditsModalUser(u)}
                          className="btn-secondary flex-1 min-[400px]:flex-initial"
                          aria-label={`Manage credits for ${u.name}`}
                        >
                          <Coins size={14} /> Credits
                        </button>
                      )}
                      {(u.role === "lead_user" || isSuperAdmin) && (
                        <button
                          type="button"
                          onClick={() => setAccountModalUser(u)}
                          className={`btn-secondary flex-1 min-[400px]:flex-initial ${u.isActive ? "!text-red-600" : "!text-emerald-700"}`}
                        >
                          {u.isActive ? <ShieldAlert size={14} /> : <ShieldCheck size={14} />}
                          {u.isActive ? "Suspend" : "Activate"}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table (>= 1024px) */}
            <div className="hidden lg:block">
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Registration</th>
                      {isSuperAdmin && (
                        <>
                          <th>Subscription</th>
                          <th>Sub Status</th>
                          <th>Search Credits</th>
                          <th>Save Credits</th>
                        </>
                      )}
                      <th>Saved Leads</th>
                      {isSuperAdmin && (
                        <>
                          <th>Searches</th>
                          <th>Total Payments</th>
                        </>
                      )}
                      <th>Account</th>
                      <th className="text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => {
                      const effStatus = u.subscription?.effectiveStatus || "free";
                      return (
                        <tr
                          key={u.id}
                          onClick={() => navigate(`/admin/users/${u.id}`)}
                          className="cursor-pointer"
                        >
                          <td>
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0B1528] text-xs font-bold text-white dark:bg-[#2563EB]">
                                {u.name?.charAt(0)?.toUpperCase() || "?"}
                              </div>
                              <div className="min-w-0 max-w-[200px]">
                                <p className="truncate font-semibold text-[#0B1528] dark:text-white">
                                  {u.name}
                                </p>
                                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                                  {u.email}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="whitespace-nowrap text-xs text-slate-600 dark:text-slate-300">
                            {formatDate(u.createdAt)}
                          </td>

                          {isSuperAdmin && (
                            <>
                              <td>
                                <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                                  {u.subscription?.planName || "Free Plan"}
                                </div>
                                {u.subscription?.isManuallyAssigned && (
                                  <span className="text-[10px] font-medium text-[#2563EB]">
                                    Manual
                                  </span>
                                )}
                              </td>
                              <td>
                                <span className={`badge ${SUB_STATUS_BADGE[effStatus] || SUB_STATUS_BADGE.free}`}>
                                  {SUB_STATUS_LABEL[effStatus] || effStatus}
                                </span>
                              </td>
                              <td>
                                <CreditMiniBar
                                  available={u.searchCredits?.available}
                                  allocated={u.searchCredits?.allocated}
                                  color="#2563EB"
                                />
                              </td>
                              <td>
                                <CreditMiniBar
                                  available={u.saveCredits?.available}
                                  allocated={u.saveCredits?.allocated}
                                  color="#0B1528"
                                />
                              </td>
                            </>
                          )}

                          <td className="font-semibold text-slate-800 dark:text-slate-100">
                            {u.savedLeadsCount ?? 0}
                          </td>

                          {isSuperAdmin && (
                            <>
                              <td className="font-semibold text-slate-800 dark:text-slate-100">
                                {u.totalSearches ?? 0}
                              </td>
                              <td className="whitespace-nowrap font-semibold text-[#0B1528] dark:text-white">
                                {formatInr(u.totalPaymentsInr)}
                              </td>
                            </>
                          )}

                          <td>
                            <span
                              className={`badge ${
                                u.isActive
                                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                                  : "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300"
                              }`}
                            >
                              {u.isActive ? "Active" : "Suspended"}
                            </span>
                          </td>

                          <td className="text-right" onClick={(e) => e.stopPropagation()}>
                            <div className="inline-flex items-center justify-end gap-1.5">
                              {isSuperAdmin && (
                                <button
                                  type="button"
                                  onClick={() => setCreditsModalUser(u)}
                                  title="Manage Credits"
                                  className="btn-secondary !min-h-[34px] !px-2.5 text-xs"
                                >
                                  <Coins size={13} />
                                </button>
                              )}
                              {(u.role === "lead_user" || isSuperAdmin) && (
                                <button
                                  type="button"
                                  onClick={() => setAccountModalUser(u)}
                                  className="btn-secondary !min-h-[34px] !px-2.5 text-xs"
                                >
                                  {u.isActive ? "Suspend" : "Activate"}
                                </button>
                              )}
                              <Link
                                to={`/admin/users/${u.id}`}
                                className="btn-primary !min-h-[34px] !bg-[#2563EB] !px-3 text-xs hover:!bg-blue-700"
                              >
                                View <ArrowRight size={13} />
                              </Link>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* Pagination */}
        {!loading && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3 text-xs text-slate-500 dark:border-slate-800">
            <span>
              Showing <span className="font-semibold text-slate-700 dark:text-slate-200">{users.length}</span> of{" "}
              <span className="font-semibold text-slate-700 dark:text-slate-200">{pagination.total}</span> users
              {pagination.totalPages > 1 ? ` (Page ${pagination.page} of ${pagination.totalPages})` : ""}
            </span>
            {pagination.totalPages > 1 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!pagination.hasPrev}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="btn-secondary !min-h-[34px] !px-3 text-xs disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={!pagination.hasNext}
                  onClick={() => setPage((p) => p + 1)}
                  className="btn-secondary !min-h-[34px] !px-3 text-xs disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Admin Action Modals */}
      <ManageCreditsModal
        isOpen={Boolean(creditsModalUser)}
        onClose={() => setCreditsModalUser(null)}
        user={creditsModalUser}
        searchBalance={creditsModalUser?.searchCredits?.available ?? 0}
        saveBalance={creditsModalUser?.saveCredits?.available ?? 0}
        onSuccess={() => fetchUsers(page)}
      />

      <AccountStatusModal
        isOpen={Boolean(accountModalUser)}
        onClose={() => setAccountModalUser(null)}
        user={accountModalUser}
        onSuccess={() => fetchUsers(page)}
      />
    </div>
  );
}

export default SuperAdminCompanies;
