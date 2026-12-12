import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  TrendingUp,
  AlertOctagon,
  DollarSign,
  Search,
  Sliders,
  Activity,
  Loader2,
  Plus,
  Minus,
  Eye,
  Pencil,
  CalendarClock,
  History,
  ExternalLink,
} from "lucide-react";
import toast from "react-hot-toast";

import adminService from "../../services/adminService";
import Modal from "../common/Modal";
import StatCard from "../common/StatCard";
import SelectField from "../common/SelectField";

function formatDateTime(value, fallback = "—") {
  if (!value) return fallback;
  try {
    return new Date(value).toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return fallback;
  }
}

export default function LeadLimitManagement() {
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    pageSize: 25,
    totalPages: 1,
    hasNext: false,
    hasPrev: false,
  });
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [loadingTable, setLoadingTable] = useState(true);

  const [usageStats, setUsageStats] = useState(null);
  const [loadingStats, setLoadingStats] = useState(true);

  // Global Default Limit controls
  const [currentDefaultLimit, setCurrentDefaultLimit] = useState(15);
  const [editingDefault, setEditingDefault] = useState(false);
  const [defaultInput, setDefaultInput] = useState("15");
  const [confirmDefaultOpen, setConfirmDefaultOpen] = useState(false);
  const [savingDefault, setSavingDefault] = useState(false);

  // Individual Limit Modal: mode = 'increase' | 'decrease' | 'custom' | null
  const [limitModal, setLimitModal] = useState({
    open: false,
    mode: null,
    user: null,
    deltaInput: "5",
    customInput: "",
    error: "",
  });
  const [savingUserLimit, setSavingUserLimit] = useState(false);

  // User Usage Details Modal
  const [detailModal, setDetailModal] = useState({
    open: false,
    loading: false,
    userRow: null,
    data: null,
    error: "",
  });

  const isFirstLoad = useRef(true);

  const refreshStats = () => {
    adminService
      .getLeadUsageStats()
      .then((data) => {
        setUsageStats(data);
        if (data.defaultWeeklyLimit != null) {
          setCurrentDefaultLimit(Number(data.defaultWeeklyLimit));
          setDefaultInput(String(data.defaultWeeklyLimit));
        }
      })
      .catch((error) => {
        toast.error(error.response?.data?.message || "Failed to load lead usage statistics");
      })
      .finally(() => {
        setLoadingStats(false);
      });
  };

  const loadUsers = (targetSearch = search, targetRole = roleFilter, targetPage = page) => {
    setLoadingTable(true);
    adminService
      .getLeadLimits({
        search: targetSearch.trim() || undefined,
        role: targetRole !== "all" ? targetRole : undefined,
        page: targetPage,
        pageSize: 25,
      })
      .then((data) => {
        setUsers(data.users || []);
        if (data.pagination) {
          setPagination(data.pagination);
        }
        if (data.defaultWeeklyLimit != null) {
          setCurrentDefaultLimit(Number(data.defaultWeeklyLimit));
          if (!editingDefault) {
            setDefaultInput(String(data.defaultWeeklyLimit));
          }
        }
      })
      .catch((error) => {
        toast.error(error.response?.data?.message || "Failed to load user lead limits");
      })
      .finally(() => {
        setLoadingTable(false);
      });
  };

  useEffect(() => {
    let active = true;
    adminService
      .getLeadUsageStats()
      .then((data) => {
        if (!active) return;
        setUsageStats(data);
        if (data.defaultWeeklyLimit != null) {
          setCurrentDefaultLimit(Number(data.defaultWeeklyLimit));
          setDefaultInput(String(data.defaultWeeklyLimit));
        }
      })
      .catch((error) => {
        if (!active) return;
        toast.error(error.response?.data?.message || "Failed to load lead usage statistics");
      })
      .finally(() => {
        if (active) setLoadingStats(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const delay = isFirstLoad.current ? 0 : 300;
    isFirstLoad.current = false;
    const timer = setTimeout(() => {
      loadUsers(search, roleFilter, page);
    }, delay);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, roleFilter, page]);

  const handleRequestDefaultSave = (e) => {
    e.preventDefault();
    const parsed = Number(defaultInput);
    if (!Number.isInteger(parsed) || parsed < 0 || parsed > 100000) {
      toast.error("Default weekly limit must be an integer between 0 and 100000.");
      return;
    }
    setConfirmDefaultOpen(true);
  };

  const handleConfirmDefaultSave = async () => {
    if (savingDefault) return;
    const parsed = Number(defaultInput);
    try {
      setSavingDefault(true);
      const res = await adminService.updateDefaultLeadLimit(parsed);
      setCurrentDefaultLimit(Number(res.defaultWeeklyLimit));
      setDefaultInput(String(res.defaultWeeklyLimit));
      setConfirmDefaultOpen(false);
      setEditingDefault(false);
      toast.success(`Default weekly lead limit updated to ${res.defaultWeeklyLimit}.`);
      refreshStats();
      loadUsers(search, roleFilter, page);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update default limit");
    } finally {
      setSavingDefault(false);
    }
  };

  const openLimitModal = (mode, u) => {
    setLimitModal({
      open: true,
      mode,
      user: u,
      deltaInput: mode === "decrease" ? "5" : "5",
      customInput: String(u.weeklyLimit ?? 15),
      error: "",
    });
  };

  const computeProposedLimit = () => {
    const u = limitModal.user;
    if (!u) return { valid: false, proposed: 0, message: "" };
    const current = Number(u.weeklyLimit ?? 0);

    if (limitModal.mode === "increase") {
      const delta = Number(limitModal.deltaInput);
      if (!Number.isInteger(delta) || delta <= 0) {
        return { valid: false, proposed: current, message: "Enter a positive increment greater than 0." };
      }
      const proposed = current + delta;
      if (proposed > 100000) {
        return { valid: false, proposed, message: "Weekly limit cannot exceed 100,000." };
      }
      return { valid: true, proposed, message: "" };
    }

    if (limitModal.mode === "decrease") {
      const delta = Number(limitModal.deltaInput);
      if (!Number.isInteger(delta) || delta <= 0) {
        return { valid: false, proposed: current, message: "Enter a positive decrease amount greater than 0." };
      }
      const proposed = current - delta;
      if (proposed < 0) {
        return {
          valid: false,
          proposed,
          message: "Weekly limit cannot be reduced below 0.",
        };
      }
      return { valid: true, proposed, message: "" };
    }

    // custom
    const exact = Number(limitModal.customInput);
    if (limitModal.customInput === "" || !Number.isInteger(exact) || exact < 0 || exact > 100000) {
      return {
        valid: false,
        proposed: current,
        message: "Custom weekly limit must be an integer between 0 and 100,000.",
      };
    }
    return { valid: true, proposed: exact, message: "" };
  };

  const handleConfirmUserLimit = async (e) => {
    e.preventDefault();
    if (savingUserLimit || !limitModal.user) return;

    const { valid, proposed, message } = computeProposedLimit();
    if (!valid) {
      setLimitModal((prev) => ({ ...prev, error: message }));
      return;
    }

    const targetUser = limitModal.user;
    try {
      setSavingUserLimit(true);
      const res = await adminService.updateUserLeadLimit(targetUser.userId, proposed);
      setUsers((prev) =>
        prev.map((item) =>
          item.userId === targetUser.userId
            ? {
                ...item,
                weeklyLimit: res.weeklyLimit,
                used: res.used,
                remaining: res.remaining,
                lastLimitUpdate: res.lastLimitUpdate,
                lastActivityAt: res.lastLimitUpdate || item.lastActivityAt,
              }
            : item
        )
      );
      if (detailModal.open && detailModal.userRow?.userId === targetUser.userId) {
        openUserDetails(targetUser);
      }
      toast.success(
        `Updated weekly limit for ${targetUser.name} to ${res.weeklyLimit} (${res.remaining} remaining).`
      );
      setLimitModal({
        open: false,
        mode: null,
        user: null,
        deltaInput: "5",
        customInput: "",
        error: "",
      });
      refreshStats();
    } catch (error) {
      const msg = error.response?.data?.message || "Failed to update user weekly limit";
      setLimitModal((prev) => ({ ...prev, error: msg }));
      toast.error(msg);
    } finally {
      setSavingUserLimit(false);
    }
  };

  const openUserDetails = async (u) => {
    setDetailModal({
      open: true,
      loading: true,
      userRow: u,
      data: null,
      error: "",
    });
    try {
      const res = await adminService.getUserLeadLimit(u.userId);
      setDetailModal((prev) => ({
        ...prev,
        loading: false,
        data: res,
      }));
    } catch (error) {
      const msg = error.response?.data?.message || "Failed to load user usage details";
      setDetailModal((prev) => ({
        ...prev,
        loading: false,
        error: msg,
      }));
      toast.error(msg);
    }
  };

  const apiUsage = usageStats?.googleApiUsage || {};
  const preview = computeProposedLimit();
  const modalUsed = Number(limitModal.user?.used ?? 0);
  const modalRemainingAfter = Math.max(0, preview.proposed - modalUsed);

  return (
    <div className="page-shell w-full min-w-0">
      {/* Header */}
      <div className="page-header">
        <div>
          <div className="eyebrow">Super Admin Controls</div>
          <h1 className="page-title">Lead Limit Management</h1>
          <p className="page-description">
            Increase, decrease, or customize weekly lead allowances, manage the global default quota, and monitor usage.
          </p>
        </div>
      </div>

      {/* Global Default Weekly Lead Limit Section */}
      <section className="data-card border-l-4 border-l-[#2563EB] p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <div className="metric-icon mt-0.5">
              <Sliders size={18} />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                Default Weekly Lead Limit
              </p>
              <div className="mt-1 flex flex-wrap items-baseline gap-2">
                <span className="text-2xl font-bold text-[#0B1528] dark:text-white">
                  {loadingStats ? "..." : currentDefaultLimit}
                </span>
                <span className="text-sm text-slate-500 dark:text-slate-400">
                  leads / week for newly registered users
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Updating the global default affects new users only. Existing users retain their individually assigned limits and current weekly usage.
              </p>
            </div>
          </div>

          {!editingDefault ? (
            <button
              type="button"
              onClick={() => {
                setDefaultInput(String(currentDefaultLimit));
                setEditingDefault(true);
              }}
              className="btn-primary shrink-0 !bg-[#2563EB] hover:!bg-[#1d4ed8]"
            >
              <Pencil size={15} />
              Edit Default Limit
            </button>
          ) : (
            <form onSubmit={handleRequestDefaultSave} className="flex flex-wrap items-center gap-2">
              <input
                type="number"
                min="0"
                max="100000"
                required
                value={defaultInput}
                onChange={(e) => setDefaultInput(e.target.value)}
                aria-label="New default weekly limit"
                className="field w-32"
              />
              <button
                type="submit"
                disabled={savingDefault}
                className="btn-primary !bg-[#2563EB] hover:!bg-[#1d4ed8]"
              >
                Save Changes
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingDefault(false);
                  setDefaultInput(String(currentDefaultLimit));
                }}
                className="btn-secondary"
              >
                Cancel
              </button>
            </form>
          )}
        </div>
      </section>

      {/* Monitoring Stat Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Registered Users"
          value={loadingStats ? "..." : usageStats?.totalRegisteredUsers ?? 0}
          icon={Users}
        />
        <StatCard
          title="Saved This Week"
          value={loadingStats ? "..." : usageStats?.totalLeadsSavedThisWeek ?? 0}
          icon={TrendingUp}
        />
        <StatCard
          title="Exhausted Allowances"
          value={loadingStats ? "..." : usageStats?.exhaustedUsersCount ?? 0}
          icon={AlertOctagon}
        />
        <StatCard
          title="Est. Google API Spend"
          value={
            loadingStats
              ? "..."
              : `$${Number(apiUsage.estimatedCostUsd || 0).toFixed(3)}`
          }
          icon={DollarSign}
        />
      </div>

      {/* API Cost Monitor & Top Consumers */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="data-card p-5 space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="metric-icon">
              <Activity size={18} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#0B1528] dark:text-white">
                Google Places API Cost Monitor
              </h2>
              <p className="text-xs text-slate-500">
                {apiUsage.requestsThisWeek ?? 0} calls this week · {apiUsage.totalRequests ?? 0} total ({apiUsage.failedRequests ?? 0} failed)
              </p>
            </div>
          </div>

          {(apiUsage.breakdown || []).length === 0 ? (
            <p className="py-2 text-xs text-slate-400">No Google Places API calls logged yet.</p>
          ) : (
            <div className="space-y-2">
              {apiUsage.breakdown.map((row, idx) => (
                <div
                  key={`${row.endpoint_type}-${row.sku_tier}-${idx}`}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-950/60"
                >
                  <div>
                    <span className="font-semibold capitalize text-slate-700 dark:text-slate-200">
                      {String(row.endpoint_type).replace("_", " ")}
                    </span>
                    <span className="ml-2 rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#2563EB] dark:bg-blue-500/10 dark:text-blue-300">
                      {row.sku_tier}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="font-semibold text-slate-800 dark:text-slate-100">
                      {row.requests} reqs
                    </span>
                    <span className="ml-2 text-slate-500">
                      (${Number(row.estimatedCostUsd || 0).toFixed(3)})
                    </span>
                  </div>
                </div>
              ))}
              {(apiUsage.recentErrors || []).length > 0 && (
                <div className="mt-2 rounded-xl border border-red-200 bg-red-50/70 p-2.5 text-[11px] text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
                  <p className="font-semibold">Latest API Error ({apiUsage.recentErrors[0].httpStatus}):</p>
                  <p className="truncate">{apiUsage.recentErrors[0].errorMessage || "Request failed"}</p>
                </div>
              )}
            </div>
          )}
        </section>

        <section className="data-card p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#0B1528] dark:text-white">
            Top Consumers This Week
          </h2>
          {(usageStats?.topConsumers || []).length === 0 ? (
            <p className="py-2 text-xs text-slate-400">No leads saved from discovery this week.</p>
          ) : (
            <div className="space-y-2">
              {usageStats.topConsumers.slice(0, 5).map((item) => (
                <div
                  key={item.userId}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-950/60"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-800 dark:text-slate-200">
                      {item.name}
                    </p>
                    <p className="truncate text-[11px] text-slate-400">{item.email}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 font-semibold ${
                      item.remaining === 0
                        ? "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300"
                        : "bg-blue-50 text-[#2563EB] dark:bg-blue-500/15 dark:text-blue-300"
                    }`}
                  >
                    {item.used} / {item.weeklyLimit}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="toolbar">
        <div className="relative w-full sm:w-80">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search users by name or email..."
            className="field w-full !pl-9"
          />
        </div>

        <div className="w-full sm:w-44">
          <SelectField
            value={roleFilter}
            onChange={(val) => {
              setRoleFilter(val);
              setPage(1);
            }}
            options={[
              { value: "all", label: "All Roles" },
              { value: "lead_user", label: "Lead Users" },
              { value: "admin", label: "Admins" },
            ]}
          />
        </div>
      </div>

      {/* Individual User Limit Management Table */}
      <div className="data-card">
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>User Name</th>
                <th>Email Address</th>
                <th>Status</th>
                <th className="text-right">Weekly Limit</th>
                <th className="text-right">Used</th>
                <th className="text-right">Remaining</th>
                <th>Usage Progress</th>
                <th>Last Activity</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loadingTable ? (
                <tr>
                  <td colSpan="9" className="px-6 py-12 text-center text-sm text-slate-500">
                    <span className="inline-flex items-center gap-2">
                      <Loader2 size={16} className="animate-spin" />
                      Loading user limits...
                    </span>
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan="9" className="px-6 py-12 text-center text-sm text-slate-500">
                    No matching users found.
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const limit = Number(u.weeklyLimit ?? 0);
                  const used = Number(u.used ?? 0);
                  const remaining = Number(u.remaining ?? 0);
                  const pct =
                    limit > 0
                      ? Math.min(100, Math.round((used / limit) * 100))
                      : used > 0
                        ? 100
                        : 0;
                  const isExhausted = remaining === 0;

                  return (
                    <tr key={u.userId}>
                      <td>
                        <button
                          type="button"
                          onClick={() => openUserDetails(u)}
                          className="text-left font-semibold text-[#0B1528] hover:text-[#2563EB] hover:underline dark:text-white dark:hover:text-blue-400"
                        >
                          {u.name}
                        </button>
                        <p className="text-[11px] capitalize text-slate-400">
                          {String(u.role).replace("_", " ")}
                        </p>
                      </td>
                      <td className="text-xs text-slate-600 dark:text-slate-300">{u.email}</td>
                      <td>
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            u.isActive
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                              : "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300"
                          }`}
                        >
                          {u.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="text-right font-bold">{limit}</td>
                      <td className="text-right font-semibold text-[#2563EB]">{used}</td>
                      <td className="text-right">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            isExhausted
                              ? "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300"
                              : "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                          }`}
                        >
                          {remaining}
                        </span>
                      </td>
                      <td className="min-w-[130px]">
                        <div className="space-y-1">
                          <div className="flex justify-between text-[10px] font-semibold text-slate-500">
                            <span>{pct}%</span>
                            <span>
                              {used}/{limit}
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                            <div
                              className={`h-full rounded-full ${
                                isExhausted ? "bg-red-500" : "bg-[#2563EB]"
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="text-xs text-slate-500">
                        {formatDateTime(u.lastActivityAt || u.lastLimitUpdate, "No activity")}
                      </td>
                      <td className="text-right">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openLimitModal("increase", u)}
                            title="Increase Limit"
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                          >
                            <Plus size={13} />
                            <span className="hidden xl:inline">Increase</span>
                          </button>
                          <button
                            type="button"
                            disabled={limit <= 0}
                            onClick={() => openLimitModal("decrease", u)}
                            title="Decrease Limit"
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 text-xs font-semibold text-amber-700 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                          >
                            <Minus size={13} />
                            <span className="hidden xl:inline">Decrease</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openLimitModal("custom", u)}
                            title="Set Custom Limit"
                            className="btn-secondary !min-h-[2rem] !px-2.5 !py-1 text-xs"
                          >
                            <Sliders size={13} />
                            <span className="hidden xl:inline">Custom</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openUserDetails(u)}
                            title="View Usage Details"
                            className="btn-secondary !min-h-[2rem] !px-2.5 !py-1 text-xs"
                          >
                            <Eye size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {!loadingTable && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-4 py-3 text-xs text-slate-500 dark:border-slate-800 sm:px-6">
            <span>
              Showing <strong>{users.length}</strong> of <strong>{pagination.total}</strong> users
              {pagination.totalPages > 1 ? ` (Page ${pagination.page} of ${pagination.totalPages})` : ""}
            </span>
            {pagination.totalPages > 1 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!pagination.hasPrev}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="btn-secondary !min-h-[2rem] !px-3 !py-1 text-xs"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={!pagination.hasNext}
                  onClick={() => setPage((p) => p + 1)}
                  className="btn-secondary !min-h-[2rem] !px-3 !py-1 text-xs"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Confirm Global Default Limit Modal */}
      <Modal
        isOpen={confirmDefaultOpen}
        onClose={() => !savingDefault && setConfirmDefaultOpen(false)}
        title="Confirm Global Default Limit Change"
        description="This updates the starting weekly quota for newly registered users."
        size="sm"
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm dark:border-slate-800 dark:bg-slate-950">
            <div className="flex justify-between py-1">
              <span className="text-slate-500">Current default limit:</span>
              <strong className="text-slate-900 dark:text-white">{currentDefaultLimit}</strong>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-500">New default limit:</span>
              <strong className="text-[#2563EB]">{Number(defaultInput)}</strong>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-slate-500">
            Existing users will retain their individually assigned limits and their current weekly usage will not be reset.
          </p>
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              disabled={savingDefault}
              onClick={() => setConfirmDefaultOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={savingDefault}
              onClick={handleConfirmDefaultSave}
              className="btn-primary !bg-[#2563EB] hover:!bg-[#1d4ed8]"
            >
              {savingDefault ? "Saving..." : "Confirm Change"}
            </button>
          </div>
        </div>
      </Modal>

      {/* Increase / Decrease / Custom User Limit Modal */}
      <Modal
        isOpen={limitModal.open}
        onClose={() =>
          !savingUserLimit &&
          setLimitModal({
            open: false,
            mode: null,
            user: null,
            deltaInput: "5",
            customInput: "",
            error: "",
          })
        }
        title={
          limitModal.mode === "increase"
            ? "Increase Weekly Lead Limit"
            : limitModal.mode === "decrease"
              ? "Decrease Weekly Lead Limit"
              : "Set Custom Weekly Lead Limit"
        }
        description={
          limitModal.user
            ? `${limitModal.user.name} (${limitModal.user.email})`
            : undefined
        }
        size="sm"
      >
        {limitModal.user && (
          <form onSubmit={handleConfirmUserLimit} className="space-y-4">
            {limitModal.mode === "increase" && (
              <div className="space-y-3">
                <div>
                  <p className="mb-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Quick Increase Options
                  </p>
                  <div className="grid grid-cols-4 gap-2">
                    {[5, 10, 15, 25].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() =>
                          setLimitModal((prev) => ({
                            ...prev,
                            deltaInput: String(amt),
                            error: "",
                          }))
                        }
                        className={`rounded-xl border py-2 text-xs font-bold transition ${
                          Number(limitModal.deltaInput) === amt
                            ? "border-[#2563EB] bg-blue-50 text-[#2563EB] dark:bg-blue-500/20 dark:text-blue-300"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                        }`}
                      >
                        +{amt}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Custom Increase Amount (+)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="100000"
                    required
                    value={limitModal.deltaInput}
                    onChange={(e) =>
                      setLimitModal((prev) => ({ ...prev, deltaInput: e.target.value, error: "" }))
                    }
                    className="field w-full"
                  />
                </div>
              </div>
            )}

            {limitModal.mode === "decrease" && (
              <div className="space-y-3">
                <div>
                  <p className="mb-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Quick Decrease Options
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {[5, 10, 15].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() =>
                          setLimitModal((prev) => ({
                            ...prev,
                            deltaInput: String(amt),
                            error: "",
                          }))
                        }
                        className={`rounded-xl border py-2 text-xs font-bold transition ${
                          Number(limitModal.deltaInput) === amt
                            ? "border-amber-500 bg-amber-50 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                        }`}
                      >
                        -{amt}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Decrease Amount (-)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={Math.max(1, Number(limitModal.user.weeklyLimit || 0))}
                    required
                    value={limitModal.deltaInput}
                    onChange={(e) =>
                      setLimitModal((prev) => ({ ...prev, deltaInput: e.target.value, error: "" }))
                    }
                    className="field w-full"
                  />
                </div>
              </div>
            )}

            {limitModal.mode === "custom" && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Exact Weekly Lead Limit (0 or higher)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100000"
                  required
                  value={limitModal.customInput}
                  onChange={(e) =>
                    setLimitModal((prev) => ({ ...prev, customInput: e.target.value, error: "" }))
                  }
                  className="field w-full"
                />
              </div>
            )}

            {/* Live Confirmation Preview */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-950">
              <div className="flex justify-between py-1">
                <span className="text-slate-500">Current weekly limit:</span>
                <strong className="text-slate-900 dark:text-white">
                  {limitModal.user.weeklyLimit}
                </strong>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500">New weekly limit:</span>
                <strong className="text-[#2563EB]">
                  {preview.valid ? preview.proposed : "—"}
                </strong>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500">Leads already used:</span>
                <strong className="text-slate-800 dark:text-slate-200">{modalUsed}</strong>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-1.5 mt-1 dark:border-slate-800">
                <span className="text-slate-500">Remaining after update:</span>
                <strong
                  className={
                    modalRemainingAfter === 0
                      ? "text-red-600 dark:text-red-400"
                      : "text-emerald-600 dark:text-emerald-400"
                  }
                >
                  {preview.valid ? modalRemainingAfter : "—"}
                </strong>
              </div>
            </div>

            {preview.valid && preview.proposed < modalUsed && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                New limit is below leads already used ({modalUsed}). Remaining credits will become 0 without modifying or deleting existing saved leads.
              </div>
            )}

            {limitModal.error && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
                {limitModal.error}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={savingUserLimit}
                onClick={() =>
                  setLimitModal({
                    open: false,
                    mode: null,
                    user: null,
                    deltaInput: "5",
                    customInput: "",
                    error: "",
                  })
                }
                className="btn-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingUserLimit || !preview.valid}
                className="btn-primary !bg-[#2563EB] hover:!bg-[#1d4ed8]"
              >
                {savingUserLimit
                  ? "Updating..."
                  : limitModal.mode === "increase"
                    ? "Confirm Increase"
                    : limitModal.mode === "decrease"
                      ? "Confirm Decrease"
                      : "Confirm Custom Limit"}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* User Usage Details Modal */}
      <Modal
        isOpen={detailModal.open}
        onClose={() =>
          setDetailModal({ open: false, loading: false, userRow: null, data: null, error: "" })
        }
        title={detailModal.userRow?.name || "User Usage Details"}
        description={detailModal.userRow?.email}
        size="lg"
      >
        {detailModal.loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
            <Loader2 size={18} className="animate-spin text-[#2563EB]" />
            Loading user usage details...
          </div>
        ) : detailModal.error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
            {detailModal.error}
          </div>
        ) : detailModal.data ? (
          <div className="space-y-5">
            {/* Current Cycle Metrics */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DetailMetric label="Weekly Limit" value={detailModal.data.weeklyLimit} />
              <DetailMetric label="Saved This Week" value={detailModal.data.used} accent="blue" />
              <DetailMetric
                label="Remaining"
                value={detailModal.data.remaining}
                accent={detailModal.data.remaining === 0 ? "red" : "green"}
              />
              <DetailMetric
                label="Weekly Usage"
                value={`${detailModal.data.usagePercentage ?? 0}%`}
              />
            </div>

            {/* Week Window IST */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-950">
              <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <CalendarClock size={14} className="text-[#2563EB]" />
                Week Start: <strong>{formatDateTime(detailModal.data.weekStartAt)} IST</strong>
              </span>
              <span className="text-slate-600 dark:text-slate-300">
                Resets At: <strong>{formatDateTime(detailModal.data.resetAt)} IST</strong>
              </span>
            </div>

            {/* Quick Adjust Actions */}
            {detailModal.userRow && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => openLimitModal("increase", detailModal.userRow)}
                  className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                >
                  <Plus size={13} />
                  Increase Limit
                </button>
                <button
                  type="button"
                  disabled={Number(detailModal.data.weeklyLimit) <= 0}
                  onClick={() => openLimitModal("decrease", detailModal.userRow)}
                  className="inline-flex items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-100 disabled:opacity-40"
                >
                  <Minus size={13} />
                  Decrease Limit
                </button>
                <button
                  type="button"
                  onClick={() => openLimitModal("custom", detailModal.userRow)}
                  className="btn-secondary !min-h-[2rem] !px-3 !py-1 text-xs"
                >
                  <Sliders size={13} />
                  Set Custom Limit
                </button>
              </div>
            )}

            {/* Previous Weeks */}
            <div className="space-y-2">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                <History size={14} />
                Previous Weekly Usage
              </p>
              {(detailModal.data.previousWeeks || []).length === 0 ? (
                <p className="text-xs text-slate-400">No prior weekly usage records yet.</p>
              ) : (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {detailModal.data.previousWeeks.map((pw) => (
                    <div
                      key={pw.weekStart}
                      className="rounded-xl border border-slate-100 bg-slate-50/70 p-2.5 text-xs dark:border-slate-800 dark:bg-slate-950/60"
                    >
                      <p className="text-[11px] text-slate-400">Week of {pw.weekStart}</p>
                      <p className="mt-0.5 font-bold text-slate-800 dark:text-slate-100">
                        {pw.used} saved
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent Saved Leads */}
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Recent Saved Leads
              </p>
              {(detailModal.data.recentSavedLeads || []).length === 0 ? (
                <p className="text-xs text-slate-400">No leads saved by this user yet.</p>
              ) : (
                <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
                  {detailModal.data.recentSavedLeads.map((leadItem) => (
                    <div
                      key={leadItem.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-950/60"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-800 dark:text-slate-200">
                          {leadItem.name}
                        </p>
                        <p className="truncate text-[11px] text-slate-400">
                          {[leadItem.primaryDomain, leadItem.city, leadItem.source].filter(Boolean).join(" · ")}
                        </p>
                      </div>
                      <Link
                        to={`/admin/leads/${leadItem.id}`}
                        className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#2563EB] hover:underline"
                      >
                        View
                        <ExternalLink size={12} />
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

function DetailMetric({ label, value, accent = "default" }) {
  const color =
    accent === "blue"
      ? "text-[#2563EB]"
      : accent === "green"
        ? "text-emerald-600 dark:text-emerald-400"
        : accent === "red"
          ? "text-red-600 dark:text-red-400"
          : "text-[#0B1528] dark:text-white";
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/60">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{label}</p>
      <p className={`mt-1 text-xl font-bold ${color}`}>{value}</p>
    </div>
  );
}
