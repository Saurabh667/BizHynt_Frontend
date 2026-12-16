import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Crown,
  Minus,
  Plus,
  Search,
  BookmarkCheck,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import toast from "react-hot-toast";

import adminService from "../../services/adminService";
import { getUserDeactivationImpact, setUserActive } from "../../services/crmService";
import Modal from "../common/Modal";
import SelectField from "../common/SelectField";

export function ManageCreditsModal({ isOpen, onClose, user, searchBalance = 0, saveBalance = 0, onSuccess }) {
  const [category, setCategory] = useState("search");
  const [action, setAction] = useState("add");
  const [amount, setAmount] = useState("10");
  const [reason, setReason] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setCategory("search");
      setAction("add");
      setAmount("10");
      setReason("");
      setConfirming(false);
    }
  }, [isOpen, user?.id]);

  const currentBal = category === "search" ? Number(searchBalance || 0) : Number(saveBalance || 0);
  const parsedAmount = Math.max(0, parseInt(amount || "0", 10) || 0);
  const resultingBal = action === "add" ? currentBal + parsedAmount : currentBal - parsedAmount;
  const exceedsBalance = action === "deduct" && parsedAmount > currentBal;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!parsedAmount || parsedAmount < 1) {
      toast.error("Enter a positive integer credit amount.");
      return;
    }
    if (exceedsBalance) {
      toast.error(`Cannot deduct ${parsedAmount}; only ${currentBal} ${category} credits available.`);
      return;
    }
    if (!reason.trim()) {
      toast.error("An admin reason is required.");
      return;
    }
    if (!confirming) {
      setConfirming(true);
      return;
    }
    try {
      setSubmitting(true);
      const res = await adminService.adjustUserCredits(user.id, {
        category,
        action,
        amount: parsedAmount,
        reason: reason.trim(),
      });
      toast.success(res.message || "Credits updated.");
      onSuccess?.(res);
      onClose?.();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to adjust credits.");
      setConfirming(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => !submitting && onClose?.()}
      title={`Manage Credits · ${user?.name || "User"}`}
      description="Changes are atomic, prevent negative balances, and write an immutable ledger + audit entry."
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-sm">
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => { setCategory("search"); setConfirming(false); }}
            className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition ${
              category === "search"
                ? "border-[#2563EB] bg-blue-50/80 text-[#0B1528] dark:bg-blue-500/15 dark:text-white"
                : "border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300"
            }`}
          >
            <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide">
              <Search size={13} /> Search Credits
            </span>
            <span className="text-lg font-bold">{searchBalance}</span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">Available</span>
          </button>

          <button
            type="button"
            onClick={() => { setCategory("save"); setConfirming(false); }}
            className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition ${
              category === "save"
                ? "border-[#2563EB] bg-blue-50/80 text-[#0B1528] dark:bg-blue-500/15 dark:text-white"
                : "border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300"
            }`}
          >
            <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide">
              <BookmarkCheck size={13} /> Save Credits
            </span>
            <span className="text-lg font-bold">{saveBalance}</span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">Available</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Adjustment Action
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => { setAction("add"); setConfirming(false); }}
                className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition ${
                  action === "add"
                    ? "border-emerald-600 bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                    : "border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300"
                }`}
              >
                <Plus size={14} /> Increase
              </button>
              <button
                type="button"
                onClick={() => { setAction("deduct"); setConfirming(false); }}
                className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition ${
                  action === "deduct"
                    ? "border-red-600 bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300"
                    : "border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300"
                }`}
              >
                <Minus size={14} /> Decrease
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Credit Amount
            </label>
            <input
              type="number"
              min={1}
              max={1000000}
              required
              value={amount}
              onChange={(e) => { setAmount(e.target.value); setConfirming(false); }}
              className="field w-full"
            />
          </div>
        </div>

        <div className={`rounded-xl border px-3.5 py-2.5 text-xs ${
          exceedsBalance
            ? "border-red-200 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
            : "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200"
        }`}>
          {exceedsBalance ? (
            <span>Cannot decrease by {parsedAmount}: remaining {category} balance is {currentBal}.</span>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>Balance Preview ({category}):</span>
              <span className="font-bold">{currentBal} → {resultingBal} remaining</span>
            </div>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
            Admin Reason <span className="text-red-500">*</span>
          </label>
          <textarea
            required
            rows={2}
            value={reason}
            onChange={(e) => { setReason(e.target.value); setConfirming(false); }}
            placeholder="e.g., Support compensation, onboarding bonus, duplicate adjustment reversal..."
            className="field w-full"
          />
        </div>

        {confirming && (
          <div className="flex items-start gap-2.5 rounded-xl bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-500/15 dark:text-amber-200">
            <AlertTriangle size={16} className="mt-0.5 shrink-0" />
            <span>
              Confirm {action === "add" ? "adding" : "deducting"} <b>{parsedAmount} {category} credits</b> for <b>{user?.email}</b>? Click Confirm Adjustment to execute.
            </span>
          </div>
        )}

        <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
          <button type="button" disabled={submitting} onClick={onClose} className="btn-secondary w-full sm:w-auto">
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || exceedsBalance || !parsedAmount || !reason.trim()}
            className={`w-full sm:w-auto ${action === "deduct" ? "btn-danger" : "btn-primary !bg-[#2563EB] hover:!bg-blue-700"}`}
          >
            {submitting ? "Updating..." : confirming ? "Confirm Adjustment" : "Review & Apply"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function ManageSubscriptionModal({ isOpen, onClose, user, subscriptionSummary, paidPlans = [], onSuccess }) {
  const activeSub = subscriptionSummary?.currentSubscription;
  const hasActive = Boolean(
    activeSub && activeSub.status === "active" && (!activeSub.endsAt || new Date(activeSub.endsAt) > new Date())
  );

  const [action, setAction] = useState(hasActive ? "extend" : "assign");
  const [planId, setPlanId] = useState("");
  const [durationDays, setDurationDays] = useState("30");
  const [extendDays, setExtendDays] = useState("30");
  const [allocateCredits, setAllocateCredits] = useState(true);
  const [creditPolicy, setCreditPolicy] = useState("diff_only");
  const [immediateCancel, setImmediateCancel] = useState(false);
  const [reason, setReason] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setAction(hasActive ? "extend" : "assign");
      const firstPlan = paidPlans[0];
      setPlanId(String(activeSub?.planId || firstPlan?.id || ""));
      setDurationDays(String(firstPlan?.durationDays || 30));
      setExtendDays("30");
      setAllocateCredits(true);
      setCreditPolicy("diff_only");
      setImmediateCancel(false);
      setReason("");
      setConfirming(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, user?.id]);

  const actionOptions = hasActive
    ? [
        { value: "extend", label: "Extend Duration" },
        { value: "change_plan", label: "Change Subscription Plan" },
        { value: "assign", label: "Assign New Cycle Manually" },
        { value: "cancel", label: "Cancel Subscription" },
        { value: "expire", label: "Expire Subscription Now" },
      ]
    : [{ value: "assign", label: "Assign Subscription Manually" }];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!reason.trim()) {
      toast.error("A reason is required for subscription changes.");
      return;
    }
    if (!confirming) {
      setConfirming(true);
      return;
    }
    try {
      setSubmitting(true);
      const payload = { action, reason: reason.trim() };
      if (action === "assign") {
        payload.planId = Number(planId);
        payload.durationDays = Number(durationDays);
        payload.allocateCredits = allocateCredits;
      } else if (action === "extend") {
        payload.days = Number(extendDays);
      } else if (action === "change_plan") {
        payload.planId = Number(planId);
        payload.creditPolicy = creditPolicy;
      } else if (action === "cancel") {
        payload.immediate = immediateCancel;
      }
      const res = await adminService.manageAdminUserSubscription(user.id, payload);
      toast.success(res.message || "Subscription updated.");
      onSuccess?.(res);
      onClose?.();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update subscription.");
      setConfirming(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => !submitting && onClose?.()}
      title={`Manage Subscription · ${user?.name || "User"}`}
      description="Manual actions never fabricate Razorpay payments and are recorded in the Audit Log."
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-sm">
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs dark:border-slate-700 dark:bg-slate-800/60">
          <span className="text-slate-500 dark:text-slate-400">Current State: </span>
          <span className="font-semibold text-slate-900 dark:text-white">
            {subscriptionSummary?.stateLabel || "Free Plan"}
          </span>
        </div>

        <div>
          <SelectField
            label="Subscription Action"
            value={action}
            onChange={(val) => { setAction(val); setConfirming(false); }}
            options={actionOptions}
          />
        </div>

        {(action === "assign" || action === "change_plan") && (
          <div>
            <SelectField
              label="Target Paid Plan"
              value={planId}
              onChange={(val) => { setPlanId(val); setConfirming(false); }}
              options={paidPlans.map((p) => ({
                value: String(p.id),
                label: `${p.name} (₹${p.priceInr} · ${p.searchCredits} Search / ${p.saveCredits} Save)`,
              }))}
            />
          </div>
        )}

        {action === "assign" && (
          <div className="space-y-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Duration (Days)
              </label>
              <input
                type="number"
                min={1}
                max={3650}
                required
                value={durationDays}
                onChange={(e) => { setDurationDays(e.target.value); setConfirming(false); }}
                className="field w-full"
              />
            </div>
            <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-200">
              <input
                type="checkbox"
                checked={allocateCredits}
                onChange={(e) => setAllocateCredits(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-[#2563EB]"
              />
              Allocate plan’s Search & Save cycle credits immediately
            </label>
          </div>
        )}

        {action === "extend" && (
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Additional Days to Extend
            </label>
            <input
              type="number"
              min={1}
              max={3650}
              required
              value={extendDays}
              onChange={(e) => { setExtendDays(e.target.value); setConfirming(false); }}
              className="field w-full"
            />
          </div>
        )}

        {action === "change_plan" && (
          <div>
            <SelectField
              label="Credit Adjustment Policy"
              value={creditPolicy}
              onChange={(val) => { setCreditPolicy(val); setConfirming(false); }}
              options={[
                { value: "diff_only", label: "Allocate quota difference only (Recommended)" },
                { value: "replace_cycle", label: "Replace remaining cycle credits with new plan quota" },
                { value: "keep_current", label: "Change plan metadata only (keep existing credits)" },
              ]}
            />
          </div>
        )}

        {action === "cancel" && (
          <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-700">
            <input
              type="checkbox"
              checked={immediateCancel}
              onChange={(e) => { setImmediateCancel(e.target.checked); setConfirming(false); }}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-red-600"
            />
            <span>
              <b>Cancel immediately & expire unused cycle credits</b> (unchecked keeps paid access until period end date).
            </span>
          </label>
        )}

        {action === "expire" && (
          <div className="flex items-start gap-2.5 rounded-xl bg-red-50 p-3 text-xs text-red-800 dark:bg-red-950/30 dark:text-red-200">
            <AlertTriangle size={16} className="mt-0.5 shrink-0" />
            <span>
              Expiring now marks the subscription <b>expired</b> and zeroes remaining cycle-bound Search/Save credits. Permanent/Free credits stay untouched.
            </span>
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
            Admin Reason <span className="text-red-500">*</span>
          </label>
          <textarea
            required
            rows={2}
            value={reason}
            onChange={(e) => { setReason(e.target.value); setConfirming(false); }}
            placeholder="Audit reason for subscription update..."
            className="field w-full"
          />
        </div>

        {confirming && (
          <div className="flex items-start gap-2.5 rounded-xl bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-500/15 dark:text-amber-200">
            <Crown size={16} className="mt-0.5 shrink-0" />
            <span>Confirm applying <b>{action.replace("_", " ")}</b> to <b>{user?.email}</b>?</span>
          </div>
        )}

        <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
          <button type="button" disabled={submitting} onClick={onClose} className="btn-secondary w-full sm:w-auto">
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || !reason.trim()}
            className={`w-full sm:w-auto ${
              action === "expire" || (action === "cancel" && immediateCancel)
                ? "btn-danger"
                : "btn-primary !bg-[#2563EB] hover:!bg-blue-700"
            }`}
          >
            {submitting ? "Saving..." : confirming ? "Confirm Subscription Change" : "Review & Apply"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function AccountStatusModal({ isOpen, onClose, user, onSuccess }) {
  const isSuspending = Boolean(user?.isActive);
  const [loadingImpact, setLoadingImpact] = useState(false);
  const [impact, setImpact] = useState(null);
  const [strategy, setStrategy] = useState("unassign");
  const [replacement, setReplacement] = useState("");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen || !user) return;
    setReason("");
    setReplacement("");
    if (user.isActive) {
      setLoadingImpact(true);
      getUserDeactivationImpact(user.id)
        .then((res) => {
          setImpact(res);
          setStrategy(res?.activeLeadCount ? "unassign" : "keep");
        })
        .catch((err) => {
          toast.error(err.response?.data?.message || "Unable to check active leads.");
          onClose?.();
        })
        .finally(() => setLoadingImpact(false));
    } else {
      setImpact(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, user?.id, user?.isActive]);

  const handleConfirm = async () => {
    if (isSuspending && (impact?.activeLeadCount || 0) > 0 && strategy === "reassign" && !replacement) {
      toast.error("Select a replacement user for active leads.");
      return;
    }
    try {
      setSubmitting(true);
      const payload = isSuspending
        ? {
            strategy: (impact?.activeLeadCount || 0) > 0 ? strategy : "keep",
            reassignToId: strategy === "reassign" ? replacement : undefined,
            reason: reason.trim() || undefined,
          }
        : { reason: reason.trim() || undefined };
      const res = await setUserActive(user.id, !isSuspending, payload);
      toast.success(res.message || (isSuspending ? "Account suspended." : "Account activated."));
      onSuccess?.(res);
      onClose?.();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update account status.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => !submitting && onClose?.()}
      title={isSuspending ? `Suspend ${user?.name || "User"}` : `Reactivate ${user?.name || "User"}`}
      size="md"
    >
      <div className="space-y-4 text-sm">
        {loadingImpact ? (
          <p className="py-6 text-center text-slate-500">Checking assigned leads...</p>
        ) : isSuspending ? (
          <>
            <div className="flex items-start gap-3 rounded-xl bg-red-50 p-3.5 text-red-900 dark:bg-red-950/30 dark:text-red-200">
              <ShieldAlert size={18} className="mt-0.5 shrink-0" />
              <div className="text-xs leading-5">
                <p className="font-semibold">Suspending blocks login and all API access.</p>
                <p className="mt-1">
                  This user currently has <b>{impact?.activeLeadCount || 0}</b> active assigned lead(s). Financial & credit records are preserved.
                </p>
              </div>
            </div>

            {(impact?.activeLeadCount || 0) > 0 && (
              <div className="space-y-3">
                <SelectField
                  label="Active Lead Handling"
                  value={strategy}
                  onChange={setStrategy}
                  options={[
                    { value: "unassign", label: "Move active leads to Unassigned Pool" },
                    { value: "reassign", label: "Reassign active leads to eligible user" },
                  ]}
                />
                {strategy === "reassign" && (
                  <SelectField
                    label="Replacement Assignee"
                    value={replacement}
                    onChange={setReplacement}
                    placeholder="Select replacement"
                    options={(impact?.eligibleReplacements || []).map((u) => ({
                      value: String(u.id),
                      label: `${u.name} (${u.role.replace("_", " ")})`,
                    }))}
                  />
                )}
              </div>
            )}
          </>
        ) : (
          <div className="flex items-start gap-3 rounded-xl bg-emerald-50 p-3.5 text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">
            <ShieldCheck size={18} className="mt-0.5 shrink-0" />
            <p className="text-xs leading-5">
              Reactivating <b>{user?.email}</b> restores authentication, Credit Wallet access, and CRM operations immediately.
            </p>
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
            Audit Note (optional)
          </label>
          <textarea
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={isSuspending ? "Reason for suspension..." : "Reason for reactivation..."}
            className="field w-full"
          />
        </div>

        <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
          <button type="button" disabled={submitting} onClick={onClose} className="btn-secondary w-full sm:w-auto">
            Cancel
          </button>
          <button
            type="button"
            disabled={submitting || loadingImpact}
            onClick={handleConfirm}
            className={`w-full sm:w-auto ${isSuspending ? "btn-danger" : "btn-primary !bg-[#2563EB] hover:!bg-blue-700"}`}
          >
            {submitting
              ? "Updating..."
              : isSuspending
                ? "Confirm Suspension"
                : "Confirm Reactivation"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
