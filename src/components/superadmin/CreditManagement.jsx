import { useEffect, useRef, useState } from "react";
import {
  Activity,
  AlertOctagon,
  CheckCircle2,
  Coins,
  Crown,
  DollarSign,
  Eye,
  History,
  Loader2,
  Minus,
  Plus,
  Receipt,
  RefreshCw,
  Search,
  Sliders,
  Ticket,
  Trash2,
  Users,
  Sparkles,
} from "lucide-react";
import toast from "react-hot-toast";

import adminService from "../../services/adminService";
import AISettingsPanel from "./AISettingsPanel";
import CouponManagementPanel from "./CouponManagementPanel";
import Modal from "../common/Modal";
import SelectField from "../common/SelectField";
import StatCard from "../common/StatCard";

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

export default function CreditManagement() {
  const [activeTab, setActiveTab] = useState("users"); // "users" | "plans" | "billing" | "api"

  // Config & Plans
  const [configForm, setConfigForm] = useState({
    freeSearchCredits: "5",
    freeSaveCredits: "15",
    lowSearchCreditThreshold: "2",
    lowSaveCreditThreshold: "5",
  });
  const [savingConfig, setSavingConfig] = useState(false);
  const [gatewayConfig, setGatewayConfig] = useState({
    activeGateway: "cashfree",
    cashfree: { enabled: true, active: true, configured: false, mode: "sandbox" },
    razorpay: { enabled: false, active: false, configured: false, temporarilyDisabled: true },
  });
  const [savingGateway, setSavingGateway] = useState(false);

  const [plans, setPlans] = useState([]);
  const [planDrafts, setPlanDrafts] = useState({});
  const [savingPlanId, setSavingPlanId] = useState(null);
  const [deletingPlanId, setDeletingPlanId] = useState(null);
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [createPkgModal, setCreatePkgModal] = useState({
    open: false,
    code: "",
    name: "",
    description: "",
    priceInr: "99",
    searchCredits: "25",
    saveCredits: "100",
    sortOrder: "40",
    badge: "",
    isVisible: true,
    isActive: true,
    saving: false,
  });

  // User Credits Table
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [userPage, setUserPage] = useState(1);
  const [userPagination, setUserPagination] = useState({
    total: 0,
    page: 1,
    totalPages: 1,
    hasNext: false,
    hasPrev: false,
  });
  const [loadingUsers, setLoadingUsers] = useState(true);

  // Adjust Credits Modal
  const [adjustModal, setAdjustModal] = useState({
    open: false,
    user: null,
    category: "search",
    action: "add",
    amount: "10",
    reason: "",
    error: "",
  });
  const [savingAdjust, setSavingAdjust] = useState(false);

  // User Detail Modal
  const [detailModal, setDetailModal] = useState({
    open: false,
    loading: false,
    userRow: null,
    data: null,
    error: "",
  });

  // Subscriptions & Payments Tab
  const [subsData, setSubsData] = useState({ summary: {}, subscriptions: [], pagination: {} });
  const [paymentsData, setPaymentsData] = useState({ payments: [], pagination: {} });
  const [loadingBilling, setLoadingBilling] = useState(false);
  const [refundingId, setRefundingId] = useState(null);

  // Google API Monitor Tab
  const [apiStats, setApiStats] = useState(null);
  const [loadingApiStats, setLoadingApiStats] = useState(false);

  const isFirstLoad = useRef(true);

  const applyConfigResponse = (res) => {
    if (res.config) {
      setConfigForm({
        freeSearchCredits: String(res.config.freeSearchCredits ?? 5),
        freeSaveCredits: String(res.config.freeSaveCredits ?? 15),
        lowSearchCreditThreshold: String(res.config.lowSearchCreditThreshold ?? 2),
        lowSaveCreditThreshold: String(res.config.lowSaveCreditThreshold ?? 5),
      });
    }
    if (res.gatewayConfig) {
      setGatewayConfig(res.gatewayConfig);
    }
    const loadedPlans = res.plans || [];
    setPlans(loadedPlans);
    const drafts = {};
    for (const p of loadedPlans) {
      drafts[p.id] = {
        name: p.name,
        description: p.description || "",
        priceInr: String(p.priceInr),
        searchCredits: String(p.searchCredits),
        saveCredits: String(p.saveCredits),
        sortOrder: String(p.sortOrder ?? 10),
        isVisible: p.isVisible !== undefined ? Boolean(p.isVisible) : true,
        isActive: Boolean(p.isActive),
      };
    }
    setPlanDrafts(drafts);
  };

  const loadConfigAndPlans = () => {
    setLoadingConfig(true);
    adminService
      .getCreditConfig()
      .then(applyConfigResponse)
      .catch((err) => {
        toast.error(err.response?.data?.message || "Failed to load credit configuration");
      })
      .finally(() => setLoadingConfig(false));
  };

  const loadUsers = (search = userSearch, role = roleFilter, page = userPage) => {
    setLoadingUsers(true);
    adminService
      .getAdminUserCredits({
        search: search.trim() || undefined,
        role: role !== "all" ? role : undefined,
        page,
        pageSize: 20,
      })
      .then((res) => {
        setUsers(res.users || []);
        if (res.pagination) setUserPagination(res.pagination);
      })
      .catch((err) => {
        toast.error(err.response?.data?.message || "Failed to load user credit balances");
      })
      .finally(() => setLoadingUsers(false));
  };

  const loadBilling = () => {
    setLoadingBilling(true);
    Promise.all([
      adminService.getAdminSubscriptions({ pageSize: 25 }),
      adminService.getAdminPayments({ pageSize: 25 }),
    ])
      .then(([subRes, payRes]) => {
        setSubsData(subRes);
        setPaymentsData(payRes);
      })
      .catch((err) => {
        toast.error(err.response?.data?.message || "Failed to load subscriptions and payments");
      })
      .finally(() => setLoadingBilling(false));
  };

  useEffect(() => {
    let active = true;
    adminService
      .getCreditConfig()
      .then((res) => {
        if (active) applyConfigResponse(res);
      })
      .catch((err) => {
        if (active) toast.error(err.response?.data?.message || "Failed to load credit configuration");
      })
      .finally(() => {
        if (active) setLoadingConfig(false);
      });

    Promise.all([
      adminService.getAdminSubscriptions({ pageSize: 25 }),
      adminService.getAdminPayments({ pageSize: 25 }),
    ])
      .then(([subRes, payRes]) => {
        if (!active) return;
        setSubsData(subRes);
        setPaymentsData(payRes);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingBilling(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const delay = isFirstLoad.current ? 0 : 280;
    isFirstLoad.current = false;
    const t = setTimeout(() => {
      loadUsers(userSearch, roleFilter, userPage);
    }, delay);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userSearch, roleFilter, userPage]);

  useEffect(() => {
    let active = true;
    if (activeTab === "api" && !apiStats) {
      adminService
        .getLeadUsageStats()
        .then((res) => {
          if (active) setApiStats(res);
        })
        .catch((err) => {
          if (active) toast.error(err.response?.data?.message || "Failed to load Google API stats");
        })
        .finally(() => {
          if (active) setLoadingApiStats(false);
        });
    }
    if (activeTab === "billing") {
      Promise.all([
        adminService.getAdminSubscriptions({ pageSize: 25 }),
        adminService.getAdminPayments({ pageSize: 25 }),
      ])
        .then(([subRes, payRes]) => {
          if (!active) return;
          setSubsData(subRes);
          setPaymentsData(payRes);
        })
        .catch(() => {})
        .finally(() => {
          if (active) setLoadingBilling(false);
        });
    }
    return () => {
      active = false;
    };
  }, [activeTab, apiStats]);

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    if (savingConfig) return;
    try {
      setSavingConfig(true);
      await adminService.updateCreditConfig({
        freeSearchCredits: Number(configForm.freeSearchCredits),
        freeSaveCredits: Number(configForm.freeSaveCredits),
        lowSearchCreditThreshold: Number(configForm.lowSearchCreditThreshold),
        lowSaveCreditThreshold: Number(configForm.lowSaveCreditThreshold),
      });
      toast.success("Free Plan & threshold configuration updated.");
      loadConfigAndPlans();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update configuration");
    } finally {
      setSavingConfig(false);
    }
  };

  const handleSavePlan = async (plan) => {
    if (savingPlanId) return;
    const draft = planDrafts[plan.id];
    if (!draft) return;
    try {
      setSavingPlanId(plan.id);
      await adminService.updateAdminPlan(plan.id, {
        name: draft.name,
        description: draft.description,
        priceInr: Number(draft.priceInr),
        searchCredits: Number(draft.searchCredits),
        saveCredits: Number(draft.saveCredits),
        sortOrder: Number(draft.sortOrder || 0),
        isVisible: Boolean(draft.isVisible),
        isActive: Boolean(draft.isActive),
      });
      toast.success(`${plan.name} updated. Existing purchase snapshots remain unchanged.`);
      loadConfigAndPlans();
      loadUsers(userSearch, roleFilter, userPage);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update credit package");
    } finally {
      setSavingPlanId(null);
    }
  };

  const handleCreatePackage = async (e) => {
    e.preventDefault();
    if (createPkgModal.saving) return;
    const cleanCode = (createPkgModal.code || "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, "_");
    if (!cleanCode || !createPkgModal.name.trim()) {
      toast.error("Package code and name are required.");
      return;
    }
    try {
      setCreatePkgModal((p) => ({ ...p, saving: true }));
      await adminService.createAdminPlan({
        code: cleanCode,
        name: createPkgModal.name.trim(),
        description: createPkgModal.description.trim(),
        priceInr: Number(createPkgModal.priceInr),
        searchCredits: Number(createPkgModal.searchCredits),
        saveCredits: Number(createPkgModal.saveCredits),
        sortOrder: Number(createPkgModal.sortOrder || 40),
        purchaseType: "one_time",
        billingPeriod: "one_time",
        durationDays: 0,
        isVisible: Boolean(createPkgModal.isVisible),
        isActive: Boolean(createPkgModal.isActive),
        metadata: {
          ...(createPkgModal.badge.trim() ? { badge: createPkgModal.badge.trim() } : {}),
          features: [
            `${createPkgModal.searchCredits} Search Credits (never expire)`,
            `${createPkgModal.saveCredits} Save Credits (never expire)`,
            "One-time payment · No recurring fee",
          ],
        },
      });
      toast.success(`Package "${createPkgModal.name.trim()}" created.`);
      setCreatePkgModal({
        open: false,
        code: "",
        name: "",
        description: "",
        priceInr: "99",
        searchCredits: "25",
        saveCredits: "100",
        sortOrder: "40",
        badge: "",
        isVisible: true,
        isActive: true,
        saving: false,
      });
      loadConfigAndPlans();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to create credit package");
      setCreatePkgModal((p) => ({ ...p, saving: false }));
    }
  };

  const handleDeletePackage = async (plan) => {
    if (deletingPlanId) return;
    if (!window.confirm(`Delete credit package "${plan.name}" (${plan.code})?`)) return;
    try {
      setDeletingPlanId(plan.id);
      const res = await adminService.deleteAdminPlan(plan.id);
      toast.success(res.message || "Credit package deleted.");
      loadConfigAndPlans();
    } catch (err) {
      toast.error(err.response?.data?.message || "Cannot delete this package.");
    } finally {
      setDeletingPlanId(null);
    }
  };

  const openAdjustModal = (userRow, action = "add", category = "search") => {
    setAdjustModal({
      open: true,
      user: userRow,
      category,
      action,
      amount: "10",
      reason: "",
      error: "",
    });
  };

  const handleConfirmAdjust = async (e) => {
    e.preventDefault();
    if (savingAdjust || !adjustModal.user) return;
    const amount = Number(adjustModal.amount);
    if (!Number.isInteger(amount) || amount <= 0) {
      setAdjustModal((p) => ({ ...p, error: "Enter a positive integer amount greater than 0." }));
      return;
    }
    if (!adjustModal.reason.trim()) {
      setAdjustModal((p) => ({ ...p, error: "A clear reason is mandatory for audit logging." }));
      return;
    }

    try {
      setSavingAdjust(true);
      const res = await adminService.adjustUserCredits(adjustModal.user.userId, {
        category: adjustModal.category,
        action: adjustModal.action,
        amount,
        reason: adjustModal.reason.trim(),
      });
      toast.success(res.message || "Credits adjusted.");
      setAdjustModal({
        open: false,
        user: null,
        category: "search",
        action: "add",
        amount: "10",
        reason: "",
        error: "",
      });
      loadUsers(userSearch, roleFilter, userPage);
      if (detailModal.open && detailModal.userRow?.userId === adjustModal.user.userId) {
        openUserDetail(adjustModal.user);
      }
    } catch (err) {
      const msg = err.response?.data?.message || "Failed to adjust user credits";
      setAdjustModal((p) => ({ ...p, error: msg }));
      toast.error(msg);
    } finally {
      setSavingAdjust(false);
    }
  };

  const openUserDetail = async (userRow) => {
    setDetailModal({
      open: true,
      loading: true,
      userRow,
      data: null,
      error: "",
    });
    try {
      const res = await adminService.getAdminUserCreditDetail(userRow.userId);
      setDetailModal((p) => ({ ...p, loading: false, data: res }));
    } catch (err) {
      const msg = err.response?.data?.message || "Failed to load user credit history";
      setDetailModal((p) => ({ ...p, loading: false, error: msg }));
      toast.error(msg);
    }
  };

  const handleUpdateGateway = async (payload) => {
    if (savingGateway) return;
    setSavingGateway(true);
    try {
      const res = await adminService.updatePaymentGatewayConfig(payload);
      if (res.gateway) {
        setGatewayConfig(res.gateway);
      }
      toast.success(res.message || "Payment gateway configuration updated.");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update payment gateway setting.");
    } finally {
      setSavingGateway(false);
    }
  };

  const handleRefundPayment = async (payment) => {
    if (refundingId) return;
    const orderRef = payment.gatewayOrderId || payment.razorpayOrderId;
    if (!window.confirm(`Reverse credits and mark order ${orderRef} as refunded?`)) {
      return;
    }
    try {
      setRefundingId(payment.id);
      const res = await adminService.refundAdminPayment(
        payment.id,
        "Refund processed by Super Admin"
      );
      toast.success(res.message || "Refund processed.");
      loadBilling();
      loadUsers(userSearch, roleFilter, userPage);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to process refund");
    } finally {
      setRefundingId(null);
    }
  };

  const summary = subsData.summary || {};
  const googleApiUsage = apiStats?.googleApiUsage || {};

  return (
    <div className="page-shell w-full min-w-0">
      <div className="page-header">
        <div>
          <div className="eyebrow">Super Admin Controls</div>
          <h1 className="page-title">Credit Packages, Wallets & Payments</h1>
          <p className="page-description">
            Configure one-time credit packages, manage Free starter credits, switch active payment gateways, adjust user wallets with audit logs, and monitor purchases.
          </p>
        </div>
      </div>

      {/* Top Summary Metrics */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Managed Users"
          value={userPagination.total || users.length}
          icon={Users}
        />
        <StatCard
          title="Verified Purchases"
          value={summary.totalPurchases ?? 0}
          description={summary.activeSubscriptions > 0 ? `${summary.activeSubscriptions} legacy sub active` : "Pay-as-you-go orders"}
          icon={Coins}
        />
        <StatCard
          title="Verified Revenue (INR)"
          value={`₹${Number(summary.totalRevenueInr || 0).toFixed(0)}`}
          icon={Receipt}
        />
        <StatCard
          title="Active Credit Packages"
          value={plans.filter((p) => !p.isDefaultFree && p.isActive && p.purchaseType !== "subscription").length}
          icon={Crown}
        />
      </div>

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5 dark:border-slate-800 dark:bg-slate-900">
        {[
          { id: "users", label: "User Credit Balances", icon: Users },
          { id: "plans", label: "Credit Packages & Free Config", icon: Sliders },
          { id: "coupons", label: "Coupon Management", icon: Ticket },
          { id: "billing", label: "Purchases & Payments", icon: Receipt },
          { id: "ai", label: "AI Sales Assistant", icon: Sparkles },
          { id: "api", label: "Google API Cost Monitor", icon: Activity },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                active
                  ? "bg-[#0B1528] text-white dark:bg-[#2563EB]"
                  : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              }`}
            >
              <Icon size={14} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: USER CREDIT BALANCES */}
      {activeTab === "users" && (
        <div className="space-y-4">
          <div className="toolbar">
            <div className="relative w-full sm:w-80">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={userSearch}
                onChange={(e) => {
                  setUserSearch(e.target.value);
                  setUserPage(1);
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
                  setUserPage(1);
                }}
                options={[
                  { value: "all", label: "All Roles" },
                  { value: "lead_user", label: "Lead Users" },
                  { value: "admin", label: "Admins" },
                ]}
              />
            </div>
          </div>

          <div className="data-card">
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Plan Status</th>
                    <th className="text-right">Search Credits</th>
                    <th className="text-right">Save Credits</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingUsers ? (
                    <tr>
                      <td colSpan="5" className="px-6 py-12 text-center text-sm text-slate-500">
                        <span className="inline-flex items-center gap-2">
                          <Loader2 size={16} className="animate-spin" />
                          Loading user credit wallets...
                        </span>
                      </td>
                    </tr>
                  ) : users.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="px-6 py-12 text-center text-sm text-slate-500">
                        No matching users found.
                      </td>
                    </tr>
                  ) : (
                    users.map((u) => {
                      const sc = u.wallet?.searchCredits || {};
                      const svc = u.wallet?.saveCredits || {};
                      const sub = u.subscription;

                      return (
                        <tr key={u.userId}>
                          <td>
                            <button
                              type="button"
                              onClick={() => openUserDetail(u)}
                              className="text-left font-semibold text-[#0B1528] hover:text-[#2563EB] hover:underline dark:text-white dark:hover:text-blue-400"
                            >
                              {u.name}
                            </button>
                            <p className="text-xs text-slate-400">{u.email}</p>
                          </td>
                          <td>
                            {sub ? (
                              <div>
                                <span className="inline-flex rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#2563EB] dark:bg-blue-500/15 dark:text-blue-300">
                                  {sub.planName} · {sub.status}
                                </span>
                                <p className="mt-0.5 text-[11px] text-slate-400">
                                  Ends {formatDateTime(sub.endsAt)}
                                </p>
                              </div>
                            ) : (
                              <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                Free Plan
                              </span>
                            )}
                          </td>
                          <td className="text-right">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                                sc.available <= 0
                                  ? "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300"
                                  : "bg-blue-50 text-[#2563EB] dark:bg-blue-500/15 dark:text-blue-300"
                              }`}
                            >
                              {sc.available ?? 0} avail
                            </span>
                            <p className="mt-0.5 text-[11px] text-slate-400">
                              {sc.consumed ?? 0} used / {sc.allocated ?? 0} alloc
                            </p>
                          </td>
                          <td className="text-right">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                                svc.available <= 0
                                  ? "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300"
                                  : "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                              }`}
                            >
                              {svc.available ?? 0} avail
                            </span>
                            <p className="mt-0.5 text-[11px] text-slate-400">
                              {svc.consumed ?? 0} used / {svc.allocated ?? 0} alloc
                            </p>
                          </td>
                          <td className="text-right">
                            <div className="flex flex-wrap items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => openAdjustModal(u, "add", "search")}
                                className="inline-flex h-8 items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                              >
                                <Plus size={13} />
                                Add
                              </button>
                              <button
                                type="button"
                                onClick={() => openAdjustModal(u, "deduct", "search")}
                                className="inline-flex h-8 items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 text-xs font-semibold text-amber-700 transition hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                              >
                                <Minus size={13} />
                                Deduct
                              </button>
                              <button
                                type="button"
                                onClick={() => openUserDetail(u)}
                                className="btn-secondary !min-h-[2rem] !px-2.5 !py-1 text-xs"
                                title="View Credit, Subscription & Payment History"
                              >
                                <Eye size={13} />
                                Details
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

            {!loadingUsers && userPagination.totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-4 py-3 text-xs text-slate-500 dark:border-slate-800 sm:px-6">
                <span>
                  Page {userPagination.page} of {userPagination.totalPages} ({userPagination.total} users)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!userPagination.hasPrev}
                    onClick={() => setUserPage((p) => Math.max(1, p - 1))}
                    className="btn-secondary !min-h-[2rem] !px-3 !py-1 text-xs"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={!userPagination.hasNext}
                    onClick={() => setUserPage((p) => p + 1)}
                    className="btn-secondary !min-h-[2rem] !px-3 !py-1 text-xs"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: PLAN & CREDIT CONFIGURATION */}
      {activeTab === "plans" && (
        <div className="space-y-5">
          <form onSubmit={handleSaveConfig} className="data-card border-l-4 border-l-[#2563EB] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-[#0B1528] dark:text-white">
                  Free Plan & Low-Balance Warning Configuration
                </h2>
                <p className="text-xs text-slate-500">
                  Controls the one-time lifetime credits granted to newly registered users and low-balance warning thresholds.
                </p>
              </div>
              <button
                type="submit"
                disabled={savingConfig || loadingConfig}
                className="btn-primary !bg-[#2563EB] hover:!bg-[#1d4ed8]"
              >
                {savingConfig ? "Saving..." : "Save Free Plan Config"}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Free Search Credits
                </label>
                <input
                  type="number"
                  min="0"
                  value={configForm.freeSearchCredits}
                  onChange={(e) => setConfigForm((f) => ({ ...f, freeSearchCredits: e.target.value }))}
                  className="field w-full"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Free Save Credits
                </label>
                <input
                  type="number"
                  min="0"
                  value={configForm.freeSaveCredits}
                  onChange={(e) => setConfigForm((f) => ({ ...f, freeSaveCredits: e.target.value }))}
                  className="field w-full"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Low Search Warning Threshold
                </label>
                <input
                  type="number"
                  min="0"
                  value={configForm.lowSearchCreditThreshold}
                  onChange={(e) =>
                    setConfigForm((f) => ({ ...f, lowSearchCreditThreshold: e.target.value }))
                  }
                  className="field w-full"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Low Save Warning Threshold
                </label>
                <input
                  type="number"
                  min="0"
                  value={configForm.lowSaveCreditThreshold}
                  onChange={(e) =>
                    setConfigForm((f) => ({ ...f, lowSaveCreditThreshold: e.target.value }))
                  }
                  className="field w-full"
                  required
                />
              </div>
            </div>
          </form>

          {/* Central Payment Gateway Control */}
          <div className="data-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-[#0B1528] dark:text-white">
                  Payment Gateway Configuration
                </h2>
                <p className="text-xs text-slate-500">
                  Cashfree is the primary active gateway. Razorpay integration and historical records stay intact when temporarily disabled.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold capitalize text-[#2563EB] dark:bg-blue-500/15 dark:text-blue-300">
                Active: {gatewayConfig.activeGateway || "cashfree"}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#0B1528] dark:text-white">Cashfree PG</h3>
                    <p className="text-[11px] text-slate-500">
                      Mode: <span className="font-semibold uppercase">{gatewayConfig.cashfree?.mode || "sandbox"}</span> ·{" "}
                      {gatewayConfig.cashfree?.configured ? "Credentials detected" : "Credentials missing in env"}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      gatewayConfig.cashfree?.active
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                        : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {gatewayConfig.cashfree?.active ? "Primary Active" : gatewayConfig.cashfree?.enabled ? "Enabled" : "Disabled"}
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {gatewayConfig.activeGateway !== "cashfree" && (
                    <button
                      type="button"
                      disabled={savingGateway}
                      onClick={() =>
                        handleUpdateGateway({
                          activeGateway: "cashfree",
                          cashfreeEnabled: true,
                        })
                      }
                      className="btn-primary !min-h-[2rem] !bg-[#2563EB] !px-3 !py-1 text-xs hover:!bg-[#1d4ed8]"
                    >
                      Set Cashfree Active
                    </button>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#0B1528] dark:text-white">Razorpay</h3>
                    <p className="text-[11px] text-slate-500">
                      {gatewayConfig.razorpay?.configured ? "Credentials detected" : "Credentials not set"} · Historical orders & webhooks preserved
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      gatewayConfig.razorpay?.enabled
                        ? gatewayConfig.razorpay?.active
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                          : "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300"
                        : "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                    }`}
                  >
                    {gatewayConfig.razorpay?.active
                      ? "Primary Active"
                      : gatewayConfig.razorpay?.enabled
                        ? "Standby Enabled"
                        : "Temporarily Disabled"}
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {gatewayConfig.razorpay?.enabled ? (
                    <>
                      {gatewayConfig.activeGateway !== "razorpay" && (
                        <button
                          type="button"
                          disabled={savingGateway}
                          onClick={() => handleUpdateGateway({ activeGateway: "razorpay", razorpayEnabled: true })}
                          className="btn-secondary !min-h-[2rem] !px-3 !py-1 text-xs"
                        >
                          Switch Primary to Razorpay
                        </button>
                      )}
                      {gatewayConfig.cashfree?.enabled && (
                        <button
                          type="button"
                          disabled={savingGateway}
                          onClick={() =>
                            handleUpdateGateway({
                              activeGateway: "cashfree",
                              cashfreeEnabled: true,
                              razorpayEnabled: false,
                            })
                          }
                          className="btn-secondary !min-h-[2rem] !px-3 !py-1 text-xs text-amber-700"
                        >
                          Disable Razorpay Checkout
                        </button>
                      )}
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={savingGateway}
                      onClick={() => handleUpdateGateway({ razorpayEnabled: true })}
                      className="btn-secondary !min-h-[2rem] !px-3 !py-1 text-xs"
                    >
                      Re-enable Razorpay
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* One-Time Credit Packages Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-[#0B1528] dark:text-white">
                One-Time Credit Packages
              </h2>
              <p className="text-xs text-slate-500">
                Package edits only apply to new purchases; historical payment records always retain their original snapshot.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCreatePkgModal((p) => ({ ...p, open: true }))}
              className="btn-primary !bg-[#2563EB] hover:!bg-[#1d4ed8]"
            >
              <Plus size={15} /> Create Credit Package
            </button>
          </div>

          {/* Packages Editor */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {plans
              .filter((p) => !p.isDefaultFree)
              .map((plan) => {
                const draft = planDrafts[plan.id] || {};
                const isLegacySub = plan.purchaseType === "subscription";
                return (
                  <div key={plan.id} className="data-card p-5 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
                            {plan.code}
                          </span>
                          {isLegacySub && (
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                              Legacy Subscription Record
                            </span>
                          )}
                        </div>
                        <h3 className="text-base font-bold text-[#0B1528] dark:text-white">
                          {plan.name}
                        </h3>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
                        <label className="inline-flex cursor-pointer items-center gap-1.5">
                          <input
                            type="checkbox"
                            checked={Boolean(draft.isVisible)}
                            onChange={(e) =>
                              setPlanDrafts((prev) => ({
                                ...prev,
                                [plan.id]: { ...prev[plan.id], isVisible: e.target.checked },
                              }))
                            }
                          />
                          Visible
                        </label>
                        <label className="inline-flex cursor-pointer items-center gap-1.5">
                          <input
                            type="checkbox"
                            checked={Boolean(draft.isActive)}
                            onChange={(e) =>
                              setPlanDrafts((prev) => ({
                                ...prev,
                                [plan.id]: { ...prev[plan.id], isActive: e.target.checked },
                              }))
                            }
                          />
                          Active
                        </label>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                          Package Name
                        </label>
                        <input
                          value={draft.name || ""}
                          onChange={(e) =>
                            setPlanDrafts((prev) => ({
                              ...prev,
                              [plan.id]: { ...prev[plan.id], name: e.target.value },
                            }))
                          }
                          className="field w-full"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                          Price (INR ₹)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="1"
                          value={draft.priceInr || "0"}
                          onChange={(e) =>
                            setPlanDrafts((prev) => ({
                              ...prev,
                              [plan.id]: { ...prev[plan.id], priceInr: e.target.value },
                            }))
                          }
                          className="field w-full"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                          Search Credits
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={draft.searchCredits || "0"}
                          onChange={(e) =>
                            setPlanDrafts((prev) => ({
                              ...prev,
                              [plan.id]: { ...prev[plan.id], searchCredits: e.target.value },
                            }))
                          }
                          className="field w-full"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                          Save Credits
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={draft.saveCredits || "0"}
                          onChange={(e) =>
                            setPlanDrafts((prev) => ({
                              ...prev,
                              [plan.id]: { ...prev[plan.id], saveCredits: e.target.value },
                            }))
                          }
                          className="field w-full"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                          Display Order
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={draft.sortOrder || "0"}
                          onChange={(e) =>
                            setPlanDrafts((prev) => ({
                              ...prev,
                              [plan.id]: { ...prev[plan.id], sortOrder: e.target.value },
                            }))
                          }
                          className="field w-full"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                          Description
                        </label>
                        <input
                          value={draft.description || ""}
                          onChange={(e) =>
                            setPlanDrafts((prev) => ({
                              ...prev,
                              [plan.id]: { ...prev[plan.id], description: e.target.value },
                            }))
                          }
                          className="field w-full"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                      <button
                        type="button"
                        disabled={deletingPlanId === plan.id}
                        onClick={() => handleDeletePackage(plan)}
                        className="btn-secondary !min-h-[2rem] !px-2.5 text-xs text-red-600"
                      >
                        <Trash2 size={13} />
                        {deletingPlanId === plan.id ? "Deleting..." : "Delete"}
                      </button>
                      <button
                        type="button"
                        disabled={savingPlanId === plan.id}
                        onClick={() => handleSavePlan(plan)}
                        className="btn-primary shrink-0 !bg-[#2563EB] hover:!bg-[#1d4ed8]"
                      >
                        {savingPlanId === plan.id ? "Saving..." : "Update Package"}
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* TAB 2B: COUPON MANAGEMENT */}
      {activeTab === "coupons" && <CouponManagementPanel plans={plans} />}

      {/* TAB 3: SUBSCRIPTIONS & PAYMENTS */}
      {activeTab === "billing" && (
        <div className="space-y-5">
          <div className="data-card">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
              <h2 className="text-sm font-bold text-[#0B1528] dark:text-white">
                User Subscriptions
              </h2>
              <button
                type="button"
                onClick={loadBilling}
                className="btn-secondary !min-h-[2rem] !px-2.5 !py-1 text-xs"
              >
                <RefreshCw size={13} />
                Refresh
              </button>
            </div>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Plan</th>
                    <th>Status</th>
                    <th>Cycle Quotas</th>
                    <th>Starts</th>
                    <th>Ends</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingBilling ? (
                    <tr>
                      <td colSpan="6" className="px-6 py-8 text-center text-xs text-slate-500">
                        Loading subscriptions...
                      </td>
                    </tr>
                  ) : (subsData.subscriptions || []).length === 0 ? (
                    <tr>
                      <td colSpan="6" className="px-6 py-8 text-center text-xs text-slate-400">
                        No paid subscriptions created yet.
                      </td>
                    </tr>
                  ) : (
                    (subsData.subscriptions || []).map((s) => (
                      <tr key={s.id}>
                        <td>
                          <p className="font-semibold">{s.user?.name || "User"}</p>
                          <p className="text-[11px] text-slate-400">{s.user?.email}</p>
                        </td>
                        <td className="text-xs font-semibold">
                          {s.planName} (₹{Number(s.pricePaidInr || 0).toFixed(0)})
                        </td>
                        <td>
                          <span className="inline-flex rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold capitalize text-[#2563EB] dark:bg-blue-500/15 dark:text-blue-300">
                            {s.status}
                            {s.cancelAtPeriodEnd ? " (Cancels)" : ""}
                          </span>
                        </td>
                        <td className="text-xs">
                          {s.allocatedSearchCredits} Search · {s.allocatedSaveCredits} Save
                        </td>
                        <td className="text-xs text-slate-500">{formatDateTime(s.startsAt)}</td>
                        <td className="text-xs text-slate-500">{formatDateTime(s.endsAt)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="data-card">
            <div className="border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
              <h2 className="text-sm font-bold text-[#0B1528] dark:text-white">
                Payment Gateway Records
              </h2>
            </div>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>User</th>
                    <th>Gateway</th>
                    <th>Package & Credits</th>
                    <th>Order ID</th>
                    <th>Payment ID</th>
                    <th className="text-right">Amount</th>
                    <th>Status</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {(paymentsData.payments || []).length === 0 ? (
                    <tr>
                      <td colSpan="9" className="px-6 py-8 text-center text-xs text-slate-400">
                        No payment orders recorded yet.
                      </td>
                    </tr>
                  ) : (
                    (paymentsData.payments || []).map((p) => (
                      <tr key={p.id}>
                        <td className="text-xs text-slate-500">
                          {formatDateTime(p.paidAt || p.createdAt)}
                        </td>
                        <td>
                          <p className="font-semibold">{p.user?.name || "User"}</p>
                          <p className="text-[11px] text-slate-400">{p.user?.email}</p>
                        </td>
                        <td>
                          <span className="inline-flex rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold uppercase text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            {p.gateway || (p.razorpayOrderId ? "razorpay" : "cashfree")}
                          </span>
                        </td>
                        <td className="text-xs">
                          <div className="font-semibold">{p.packageName || p.planName}</div>
                          <div className="text-[11px] text-slate-400">
                            +{p.purchasedSearchCredits ?? 0} Search · +{p.purchasedSaveCredits ?? 0} Save
                          </div>
                        </td>
                        <td className="font-mono text-xs">{p.gatewayOrderId || p.razorpayOrderId}</td>
                        <td className="font-mono text-xs text-slate-500">
                          {p.gatewayPaymentId || p.razorpayPaymentId || "—"}
                        </td>
                        <td className="text-right font-bold">
                          ₹{Number(p.amountInr || 0).toFixed(2)}
                        </td>
                        <td>
                          <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold capitalize dark:bg-slate-800">
                            {p.status}
                          </span>
                        </td>
                        <td className="text-right">
                          {p.status === "successful" && (
                            <button
                              type="button"
                              disabled={refundingId === p.id}
                              onClick={() => handleRefundPayment(p)}
                              className="btn-secondary !min-h-[1.8rem] !px-2.5 !py-0.5 text-[11px] text-red-600"
                            >
                              {refundingId === p.id ? "Reversing..." : "Refund & Reverse"}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: GOOGLE API COST MONITOR (Preserved) */}
      {activeTab === "api" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <StatCard
              title="Total Google API Calls"
              value={loadingApiStats ? "..." : googleApiUsage.totalRequests ?? 0}
              icon={Activity}
            />
            <StatCard
              title="Failed Calls"
              value={loadingApiStats ? "..." : googleApiUsage.failedRequests ?? 0}
              icon={AlertOctagon}
            />
            <StatCard
              title="Est. Google API Spend"
              value={
                loadingApiStats
                  ? "..."
                  : `$${Number(googleApiUsage.estimatedCostUsd || 0).toFixed(3)}`
              }
              icon={DollarSign}
            />
          </div>

          <section className="data-card p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#0B1528] dark:text-white">
              Endpoint & SKU Tier Breakdown
            </h2>
            {(googleApiUsage.breakdown || []).length === 0 ? (
              <p className="text-xs text-slate-400">No Google Places API calls logged yet.</p>
            ) : (
              <div className="space-y-2">
                {googleApiUsage.breakdown.map((row, idx) => (
                  <div
                    key={`${row.endpoint_type}-${row.sku_tier}-${idx}`}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-950/60"
                  >
                    <div>
                      <span className="font-semibold capitalize">
                        {String(row.endpoint_type).replace("_", " ")}
                      </span>
                      <span className="ml-2 rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#2563EB] dark:bg-blue-500/10 dark:text-blue-300">
                        {row.sku_tier}
                      </span>
                    </div>
                    <div>
                      <span className="font-semibold">{row.requests} reqs</span>
                      <span className="ml-2 text-slate-500">
                        (${Number(row.estimatedCostUsd || 0).toFixed(3)})
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB: AI SALES ASSISTANT CONTROLS */}
      {activeTab === "ai" && <AISettingsPanel />}

      {/* MANUAL CREDIT ADJUSTMENT MODAL */}
      <Modal
        isOpen={adjustModal.open}
        onClose={() => !savingAdjust && setAdjustModal((p) => ({ ...p, open: false }))}
        title={`${adjustModal.action === "add" ? "Add" : "Deduct"} Credits — ${adjustModal.user?.name || ""}`}
        description="Every manual credit adjustment requires a category, amount, and audit reason."
        size="sm"
      >
        <form onSubmit={handleConfirmAdjust} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                Action
              </label>
              <SelectField
                value={adjustModal.action}
                onChange={(val) => setAdjustModal((p) => ({ ...p, action: val, error: "" }))}
                options={[
                  { value: "add", label: "Add Credits" },
                  { value: "deduct", label: "Deduct Credits" },
                ]}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                Credit Category
              </label>
              <SelectField
                value={adjustModal.category}
                onChange={(val) => setAdjustModal((p) => ({ ...p, category: val, error: "" }))}
                options={[
                  { value: "search", label: "Search Credits" },
                  { value: "save", label: "Save Credits" },
                ]}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
              Amount
            </label>
            <input
              type="number"
              min="1"
              max="1000000"
              required
              value={adjustModal.amount}
              onChange={(e) => setAdjustModal((p) => ({ ...p, amount: e.target.value, error: "" }))}
              className="field w-full"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
              Reason (Required for Audit Trail)
            </label>
            <textarea
              required
              rows={3}
              value={adjustModal.reason}
              onChange={(e) => setAdjustModal((p) => ({ ...p, reason: e.target.value, error: "" }))}
              placeholder="e.g., Promotional onboarding bonus or support compensation"
              className="field w-full"
            />
          </div>

          {adjustModal.error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
              {adjustModal.error}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={savingAdjust}
              onClick={() => setAdjustModal((p) => ({ ...p, open: false }))}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingAdjust}
              className="btn-primary !bg-[#2563EB] hover:!bg-[#1d4ed8]"
            >
              {savingAdjust ? "Saving..." : "Confirm Adjustment"}
            </button>
          </div>
        </form>
      </Modal>

      {/* USER CREDIT & SUBSCRIPTION DETAIL MODAL */}
      <Modal
        isOpen={detailModal.open}
        onClose={() => setDetailModal((p) => ({ ...p, open: false }))}
        title={`Credit & Billing Profile — ${detailModal.userRow?.name || ""}`}
        description={detailModal.userRow?.email || ""}
        size="lg"
      >
        {detailModal.loading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
            <Loader2 size={18} className="animate-spin text-[#2563EB]" />
            Loading user credit history...
          </div>
        ) : detailModal.error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">
            {detailModal.error}
          </div>
        ) : detailModal.data ? (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950">
                <p className="text-[11px] font-bold uppercase text-[#2563EB]">Search Credits</p>
                <p className="mt-1 text-2xl font-extrabold">
                  {detailModal.data.wallet?.searchCredits?.available ?? 0}
                </p>
                <p className="text-xs text-slate-500">
                  Used: {detailModal.data.wallet?.searchCredits?.consumed ?? 0} · Allocated:{" "}
                  {detailModal.data.wallet?.searchCredits?.allocated ?? 0}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950">
                <p className="text-[11px] font-bold uppercase text-emerald-600">Save Credits</p>
                <p className="mt-1 text-2xl font-extrabold">
                  {detailModal.data.wallet?.saveCredits?.available ?? 0}
                </p>
                <p className="text-xs text-slate-500">
                  Used: {detailModal.data.wallet?.saveCredits?.consumed ?? 0} · Allocated:{" "}
                  {detailModal.data.wallet?.saveCredits?.allocated ?? 0}
                </p>
              </div>
            </div>

            <div>
              <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                <CheckCircle2 size={14} /> Subscription Status
              </h4>
              {detailModal.data.activeSubscription ? (
                <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-3 text-xs dark:border-blue-900/40 dark:bg-blue-950/20">
                  <strong>{detailModal.data.activeSubscription.planName}</strong> ·{" "}
                  {detailModal.data.activeSubscription.status} · Ends{" "}
                  {formatDateTime(detailModal.data.activeSubscription.endsAt)}
                </div>
              ) : (
                <p className="text-xs text-slate-500">Free Plan (no active paid subscription)</p>
              )}
            </div>

            <div>
              <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                <History size={14} /> Recent Credit History
              </h4>
              <div className="max-h-56 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Category</th>
                      <th className="text-right">Delta</th>
                      <th>Description / Reason</th>
                      <th>By</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(detailModal.data.transactions || []).length === 0 ? (
                      <tr>
                        <td colSpan="5" className="px-4 py-4 text-center text-xs text-slate-400">
                          No credit transactions yet.
                        </td>
                      </tr>
                    ) : (
                      detailModal.data.transactions.map((tx) => (
                        <tr key={tx.id}>
                          <td className="text-[11px] text-slate-500">
                            {formatDateTime(tx.createdAt)}
                          </td>
                          <td className="capitalize text-xs font-semibold">{tx.creditCategory}</td>
                          <td
                            className={`text-right text-xs font-bold ${
                              tx.amount > 0 ? "text-emerald-600" : "text-red-600"
                            }`}
                          >
                            {tx.amount > 0 ? `+${tx.amount}` : tx.amount}
                          </td>
                          <td className="text-xs">{tx.description}</td>
                          <td className="text-[11px] text-slate-400">
                            {tx.actor?.email || tx.source}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                <Receipt size={14} /> Payment History
              </h4>
              {(detailModal.data.payments || []).length === 0 ? (
                <p className="text-xs text-slate-400">No payments for this user.</p>
              ) : (
                <div className="space-y-1.5">
                  {detailModal.data.payments.map((p) => (
                    <div
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 px-3 py-2 text-xs dark:border-slate-800"
                    >
                      <span className="font-mono">
                        {(p.gateway || (p.razorpayOrderId ? "razorpay" : "cashfree")).toUpperCase()} · {p.gatewayOrderId || p.razorpayOrderId}
                      </span>
                      <span>
                        ₹{Number(p.amountInr || 0).toFixed(2)} ·{" "}
                        <strong className="capitalize">{p.status}</strong>
                      </span>
                      <span className="text-slate-400">
                        {formatDateTime(p.paidAt || p.createdAt)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </Modal>

      {/* CREATE CREDIT PACKAGE MODAL */}
      <Modal
        isOpen={createPkgModal.open}
        onClose={() => !createPkgModal.saving && setCreatePkgModal((p) => ({ ...p, open: false }))}
        title="Create One-Time Credit Package"
        description="Configure a new pay-as-you-go bundle for online checkout."
        size="md"
      >
        <form onSubmit={handleCreatePackage} className="space-y-3.5 text-sm">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Unique Code <span className="text-red-500">*</span>
              </label>
              <input
                required
                value={createPkgModal.code}
                onChange={(e) => setCreatePkgModal((p) => ({ ...p, code: e.target.value }))}
                placeholder="e.g. enterprise_pack"
                className="field w-full font-mono"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Package Name <span className="text-red-500">*</span>
              </label>
              <input
                required
                value={createPkgModal.name}
                onChange={(e) => setCreatePkgModal((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g. Enterprise Pack"
                className="field w-full"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Price (INR ₹) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min="1"
                step="0.01"
                required
                value={createPkgModal.priceInr}
                onChange={(e) => setCreatePkgModal((p) => ({ ...p, priceInr: e.target.value }))}
                className="field w-full"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Display Order
              </label>
              <input
                type="number"
                min="0"
                value={createPkgModal.sortOrder}
                onChange={(e) => setCreatePkgModal((p) => ({ ...p, sortOrder: e.target.value }))}
                className="field w-full"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Search Credits <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min="0"
                required
                value={createPkgModal.searchCredits}
                onChange={(e) => setCreatePkgModal((p) => ({ ...p, searchCredits: e.target.value }))}
                className="field w-full"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Save Credits <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min="0"
                required
                value={createPkgModal.saveCredits}
                onChange={(e) => setCreatePkgModal((p) => ({ ...p, saveCredits: e.target.value }))}
                className="field w-full"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Description
            </label>
            <input
              value={createPkgModal.description}
              onChange={(e) => setCreatePkgModal((p) => ({ ...p, description: e.target.value }))}
              placeholder="Short description shown on pricing card"
              className="field w-full"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Badge (optional)
              </label>
              <input
                value={createPkgModal.badge}
                onChange={(e) => setCreatePkgModal((p) => ({ ...p, badge: e.target.value }))}
                placeholder="e.g. Popular"
                className="field w-full"
              />
            </div>
            <div className="flex items-end gap-4 pb-2 text-xs font-semibold">
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={createPkgModal.isVisible}
                  onChange={(e) => setCreatePkgModal((p) => ({ ...p, isVisible: e.target.checked }))}
                />
                Visible
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={createPkgModal.isActive}
                  onChange={(e) => setCreatePkgModal((p) => ({ ...p, isActive: e.target.checked }))}
                />
                Active
              </label>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              disabled={createPkgModal.saving}
              onClick={() => setCreatePkgModal((p) => ({ ...p, open: false }))}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createPkgModal.saving}
              className="btn-primary !bg-[#2563EB] hover:!bg-[#1d4ed8]"
            >
              {createPkgModal.saving ? "Creating..." : "Create Package"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
