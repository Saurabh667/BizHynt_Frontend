import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Clock,
  History,
  Loader2,
  Pencil,
  Plus,
  Power,
  Search,
  Sparkles,
  Tag,
  Ticket,
  Users,
} from "lucide-react";
import toast from "react-hot-toast";

import adminService from "../../services/adminService";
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

function toDatetimeLocalValue(iso) {
  if (!iso) {
    const d = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    return d.toISOString().slice(0, 16);
  }
  try {
    return new Date(iso).toISOString().slice(0, 16);
  } catch {
    return "";
  }
}

const STATUS_BADGE = {
  active: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  inactive: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
  expired: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  exhausted: "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300",
};

export default function CouponManagementPanel({ plans = [] }) {
  const [summary, setSummary] = useState({
    totalCoupons: 0,
    activeCoupons: 0,
    expiredCoupons: 0,
    totalRedemptions: 0,
    availableCapacity: 0,
  });
  const [coupons, setCoupons] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    totalPages: 1,
    hasNext: false,
    hasPrev: false,
  });
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [formModal, setFormModal] = useState({
    open: false,
    editing: null,
    code: "",
    discountType: "percentage",
    discountValue: "20",
    maxUsage: "100",
    expiryDate: toDatetimeLocalValue(null),
    minimumPurchase: "",
    maximumDiscount: "",
    applicablePlanId: "all",
    onePerUser: true,
    isActive: true,
    error: "",
  });
  const [savingForm, setSavingForm] = useState(false);
  const [generatingCode, setGeneratingCode] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  const [redemptionsModal, setRedemptionsModal] = useState({
    open: false,
    coupon: null,
    loading: false,
    items: [],
  });

  const isFirst = useRef(true);

  const fetchCoupons = (q = search, st = statusFilter, pg = page) => {
    adminService
      .getAdminCoupons({
        search: q.trim() || undefined,
        status: st !== "all" ? st : undefined,
        page: pg,
        pageSize: 20,
      })
      .then((res) => {
        if (res.summary) setSummary(res.summary);
        setCoupons(res.coupons || []);
        if (res.pagination) setPagination(res.pagination);
      })
      .catch((err) => {
        toast.error(err.response?.data?.message || "Failed to load coupons");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const delay = isFirst.current ? 0 : 280;
    isFirst.current = false;
    const t = setTimeout(() => {
      fetchCoupons(search, statusFilter, page);
    }, delay);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, statusFilter, page]);

  const paidPlans = plans.filter((p) => !p.isDefaultFree);

  const openCreateModal = () => {
    setFormModal({
      open: true,
      editing: null,
      code: "",
      discountType: "percentage",
      discountValue: "20",
      maxUsage: "100",
      expiryDate: toDatetimeLocalValue(null),
      minimumPurchase: "",
      maximumDiscount: "",
      applicablePlanId: "all",
      onePerUser: true,
      isActive: true,
      error: "",
    });
  };

  const openEditModal = (c) => {
    setFormModal({
      open: true,
      editing: c,
      code: c.code,
      discountType: c.discountType,
      discountValue: String(c.discountValue),
      maxUsage: String(c.maxUsage),
      expiryDate: toDatetimeLocalValue(c.expiryDate),
      minimumPurchase: c.minimumPurchase > 0 ? String(c.minimumPurchase) : "",
      maximumDiscount: c.maximumDiscount != null ? String(c.maximumDiscount) : "",
      applicablePlanId: c.applicablePlanId ? String(c.applicablePlanId) : "all",
      onePerUser: Boolean(c.onePerUser),
      isActive: Boolean(c.isActive),
      error: "",
    });
  };

  const handleGenerateCode = async () => {
    if (generatingCode) return;
    try {
      setGeneratingCode(true);
      const res = await adminService.generateCouponCode("BIZ");
      if (res.code) {
        setFormModal((p) => ({ ...p, code: res.code, error: "" }));
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to generate coupon code");
    } finally {
      setGeneratingCode(false);
    }
  };

  const handleSaveCoupon = async (e) => {
    e.preventDefault();
    if (savingForm) return;
    setFormModal((p) => ({ ...p, error: "" }));

    const payload = {
      code: formModal.code.trim().toUpperCase(),
      autoGenerate: !formModal.editing && !formModal.code.trim(),
      discountType: formModal.discountType,
      discountValue: Number(formModal.discountValue),
      maxUsage: Number(formModal.maxUsage),
      expiryDate: formModal.expiryDate ? new Date(formModal.expiryDate).toISOString() : "",
      minimumPurchase: formModal.minimumPurchase !== "" ? Number(formModal.minimumPurchase) : 0,
      maximumDiscount:
        formModal.discountType === "percentage" && formModal.maximumDiscount !== ""
          ? Number(formModal.maximumDiscount)
          : null,
      applicablePlanId: formModal.applicablePlanId !== "all" ? Number(formModal.applicablePlanId) : null,
      onePerUser: Boolean(formModal.onePerUser),
      isActive: Boolean(formModal.isActive),
    };

    try {
      setSavingForm(true);
      if (formModal.editing) {
        const res = await adminService.updateAdminCoupon(formModal.editing.id, payload);
        toast.success(res.message || "Coupon updated.");
      } else {
        const res = await adminService.createAdminCoupon(payload);
        toast.success(res.message || "Coupon created.");
      }
      setFormModal((p) => ({ ...p, open: false }));
      fetchCoupons(search, statusFilter, page);
    } catch (err) {
      const msg = err.response?.data?.message || "Failed to save coupon.";
      setFormModal((p) => ({ ...p, error: msg }));
      toast.error(msg);
    } finally {
      setSavingForm(false);
    }
  };

  const handleToggleStatus = async (c) => {
    if (togglingId) return;
    try {
      setTogglingId(c.id);
      const res = await adminService.toggleAdminCouponStatus(c.id, !c.isActive);
      toast.success(res.message || "Coupon status updated.");
      fetchCoupons(search, statusFilter, page);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update coupon status");
    } finally {
      setTogglingId(null);
    }
  };

  const openRedemptionsModal = async (coupon = null) => {
    setRedemptionsModal({ open: true, coupon, loading: true, items: [] });
    try {
      const res = coupon
        ? await adminService.getAdminCouponDetail(coupon.id)
        : await adminService.getAdminCouponRedemptions({ pageSize: 50 });
      setRedemptionsModal((p) => ({
        ...p,
        loading: false,
        items: res.redemptions || [],
      }));
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load redemption history");
      setRedemptionsModal((p) => ({ ...p, loading: false }));
    }
  };

  return (
    <div className="space-y-4">
      {/* Coupon KPI Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard title="Total Coupons" value={summary.totalCoupons ?? 0} icon={Ticket} />
        <StatCard title="Active Coupons" value={summary.activeCoupons ?? 0} icon={CheckCircle2} />
        <StatCard title="Expired Coupons" value={summary.expiredCoupons ?? 0} icon={Clock} />
        <StatCard title="Total Redemptions" value={summary.totalRedemptions ?? 0} icon={Users} />
        <StatCard title="Available Capacity" value={summary.availableCapacity ?? 0} icon={Tag} />
      </div>

      {/* Toolbar */}
      <div className="toolbar justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search coupon code..."
              className="field w-full !pl-9 uppercase"
            />
          </div>

          <div className="w-full sm:w-40">
            <SelectField
              value={statusFilter}
              onChange={(val) => {
                setStatusFilter(val);
                setPage(1);
              }}
              options={[
                { value: "all", label: "All Statuses" },
                { value: "active", label: "Active" },
                { value: "inactive", label: "Inactive" },
                { value: "expired", label: "Expired" },
                { value: "exhausted", label: "Exhausted" },
              ]}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openRedemptionsModal(null)}
            className="btn-secondary"
          >
            <History size={14} />
            Redemption History
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="btn-primary !bg-[#2563EB] hover:!bg-[#1d4ed8]"
          >
            <Plus size={15} />
            Create Coupon
          </button>
        </div>
      </div>

      {/* Coupons Table */}
      <div className="data-card">
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Coupon Code</th>
                <th>Discount</th>
                <th className="text-right">Usage Limit</th>
                <th className="text-right">Used</th>
                <th className="text-right">Remaining</th>
                <th>Expiry</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8" className="px-6 py-12 text-center text-sm text-slate-500">
                    <span className="inline-flex items-center gap-2">
                      <Loader2 size={16} className="animate-spin" />
                      Loading coupons...
                    </span>
                  </td>
                </tr>
              ) : coupons.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-6 py-12 text-center text-sm text-slate-500">
                    No coupons found. Click &ldquo;Create Coupon&rdquo; to add one.
                  </td>
                </tr>
              ) : (
                coupons.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <span className="font-mono text-sm font-bold text-[#0B1528] dark:text-white">
                        {c.code}
                      </span>
                      <p className="text-[11px] text-slate-400">
                        {c.applicablePlanName ? `Plan: ${c.applicablePlanName}` : "All paid plans"}
                        {c.onePerUser ? " · 1/user" : ""}
                      </p>
                    </td>
                    <td>
                      <span className="font-semibold text-[#2563EB]">
                        {c.discountType === "percentage"
                          ? `${c.discountValue}% OFF`
                          : `₹${Number(c.discountValue).toFixed(2)} OFF`}
                      </span>
                      <p className="text-[11px] text-slate-400">
                        {c.minimumPurchase > 0 ? `Min ₹${c.minimumPurchase}` : "No min"}
                        {c.maximumDiscount != null ? ` · Max ₹${c.maximumDiscount}` : ""}
                      </p>
                    </td>
                    <td className="text-right font-semibold">{c.maxUsage}</td>
                    <td className="text-right font-semibold text-[#2563EB]">{c.usedCount}</td>
                    <td className="text-right">
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">
                        {c.remainingUsage}
                      </span>
                      {c.pendingReservations > 0 && (
                        <p className="text-[10px] text-amber-600">
                          {c.pendingReservations} reserved
                        </p>
                      )}
                    </td>
                    <td className="whitespace-nowrap text-xs text-slate-500">
                      {formatDateTime(c.expiryDate)}
                    </td>
                    <td>
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                          STATUS_BADGE[c.effectiveStatus] || STATUS_BADGE.inactive
                        }`}
                      >
                        {c.effectiveStatus}
                      </span>
                    </td>
                    <td className="text-right">
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(c)}
                          className="btn-secondary !min-h-[1.9rem] !px-2.5 !py-0.5 text-xs"
                          title="Edit Coupon"
                        >
                          <Pencil size={12} />
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={togglingId === c.id}
                          onClick={() => handleToggleStatus(c)}
                          className={`inline-flex h-[1.9rem] items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition ${
                            c.isActive
                              ? "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                              : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                          }`}
                        >
                          <Power size={12} />
                          {c.isActive ? "Deactivate" : "Activate"}
                        </button>
                        <button
                          type="button"
                          onClick={() => openRedemptionsModal(c)}
                          className="btn-secondary !min-h-[1.9rem] !px-2.5 !py-0.5 text-xs"
                          title="View Redemptions"
                        >
                          <History size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {!loading && pagination.totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-4 py-3 text-xs text-slate-500 dark:border-slate-800 sm:px-6">
            <span>
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} coupons)
            </span>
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
          </div>
        )}
      </div>

      {/* Create / Edit Coupon Modal */}
      <Modal
        isOpen={formModal.open}
        onClose={() => !savingForm && setFormModal((p) => ({ ...p, open: false }))}
        title={formModal.editing ? `Edit Coupon — ${formModal.editing.code}` : "Create Coupon"}
        description="Configure discount rules, usage cap, and expiry. All pricing enforcement runs on the backend."
        size="md"
      >
        <form onSubmit={handleSaveCoupon} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
              Coupon Code
            </label>
            <div className="flex gap-2">
              <input
                value={formModal.code}
                onChange={(e) =>
                  setFormModal((p) => ({ ...p, code: e.target.value.toUpperCase(), error: "" }))
                }
                placeholder="e.g. BIZHYNT20 (or click Auto-Generate)"
                className="field flex-1 font-mono uppercase"
              />
              {!formModal.editing && (
                <button
                  type="button"
                  disabled={generatingCode}
                  onClick={handleGenerateCode}
                  className="btn-secondary shrink-0 text-xs"
                >
                  <Sparkles size={13} />
                  {generatingCode ? "..." : "Auto-Generate"}
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                Discount Type
              </label>
              <SelectField
                value={formModal.discountType}
                onChange={(val) => setFormModal((p) => ({ ...p, discountType: val, error: "" }))}
                options={[
                  { value: "percentage", label: "Percentage (%)" },
                  { value: "fixed", label: "Fixed Amount (₹ INR)" },
                ]}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                Discount Value ({formModal.discountType === "percentage" ? "%" : "₹"})
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                max={formModal.discountType === "percentage" ? "100" : "1000000"}
                required
                value={formModal.discountValue}
                onChange={(e) =>
                  setFormModal((p) => ({ ...p, discountValue: e.target.value, error: "" }))
                }
                className="field w-full"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                Maximum Usage Limit
              </label>
              <input
                type="number"
                min={formModal.editing ? Math.max(1, formModal.editing.usedCount) : 1}
                required
                value={formModal.maxUsage}
                onChange={(e) =>
                  setFormModal((p) => ({ ...p, maxUsage: e.target.value, error: "" }))
                }
                className="field w-full"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                Expiry Date & Time (UTC)
              </label>
              <input
                type="datetime-local"
                required
                value={formModal.expiryDate}
                onChange={(e) =>
                  setFormModal((p) => ({ ...p, expiryDate: e.target.value, error: "" }))
                }
                className="field w-full"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                Minimum Purchase (₹, optional)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formModal.minimumPurchase}
                onChange={(e) =>
                  setFormModal((p) => ({ ...p, minimumPurchase: e.target.value, error: "" }))
                }
                placeholder="0"
                className="field w-full"
              />
            </div>

            {formModal.discountType === "percentage" && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Max Discount Cap (₹, optional)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={formModal.maximumDiscount}
                  onChange={(e) =>
                    setFormModal((p) => ({ ...p, maximumDiscount: e.target.value, error: "" }))
                  }
                  placeholder="No cap"
                  className="field w-full"
                />
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                Applicable Subscription Plan
              </label>
              <SelectField
                value={formModal.applicablePlanId}
                onChange={(val) =>
                  setFormModal((p) => ({ ...p, applicablePlanId: val, error: "" }))
                }
                options={[
                  { value: "all", label: "All Paid Plans" },
                  ...paidPlans.map((pl) => ({ value: String(pl.id), label: pl.name })),
                ]}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-5 pt-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={formModal.onePerUser}
                onChange={(e) =>
                  setFormModal((p) => ({ ...p, onePerUser: e.target.checked }))
                }
              />
              Limit to 1 redemption per user
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={formModal.isActive}
                onChange={(e) =>
                  setFormModal((p) => ({ ...p, isActive: e.target.checked }))
                }
              />
              Active immediately
            </label>
          </div>

          {formModal.error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
              {formModal.error}
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
            <button
              type="button"
              disabled={savingForm}
              onClick={() => setFormModal((p) => ({ ...p, open: false }))}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingForm}
              className="btn-primary !bg-[#2563EB] hover:!bg-[#1d4ed8]"
            >
              {savingForm
                ? "Saving..."
                : formModal.editing
                  ? "Update Coupon"
                  : "Create Coupon"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Redemption History Modal */}
      <Modal
        isOpen={redemptionsModal.open}
        onClose={() => setRedemptionsModal({ open: false, coupon: null, loading: false, items: [] })}
        title={
          redemptionsModal.coupon
            ? `Redemptions — ${redemptionsModal.coupon.code}`
            : "Coupon Redemption History"
        }
        description="Verified redemptions recorded atomically with gateway payments."
        size="lg"
      >
        {redemptionsModal.loading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
            <Loader2 size={18} className="animate-spin text-[#2563EB]" />
            Loading redemptions...
          </div>
        ) : redemptionsModal.items.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-400">
            No coupon redemptions recorded yet.
          </p>
        ) : (
          <div className="table-scroll max-h-96 rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>User</th>
                  <th>Coupon</th>
                  <th>Order ID</th>
                  <th className="text-right">Discount</th>
                  <th className="text-right">Paid</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {redemptionsModal.items.map((r) => (
                  <tr key={r.id}>
                    <td className="whitespace-nowrap text-[11px] text-slate-500">
                      {formatDateTime(r.redeemedAt || r.createdAt)}
                    </td>
                    <td>
                      <p className="text-xs font-semibold">{r.user?.name || "User"}</p>
                      <p className="text-[11px] text-slate-400">{r.user?.email}</p>
                    </td>
                    <td className="font-mono text-xs font-bold">{r.couponCode}</td>
                    <td className="font-mono text-xs text-slate-500">{r.gatewayOrderId || r.razorpayOrderId || "—"}</td>
                    <td className="text-right text-xs font-semibold text-emerald-600">
                      -₹{Number(r.discountAmountInr || 0).toFixed(2)}
                    </td>
                    <td className="text-right text-xs font-bold">
                      ₹{Number(r.finalAmountInr || 0).toFixed(2)}
                    </td>
                    <td>
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ${
                          r.status === "redeemed"
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                            : "bg-purple-50 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300"
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>
    </div>
  );
}
