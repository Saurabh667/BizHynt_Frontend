import { Link } from "react-router-dom";
import {
  Search,
  BookmarkCheck,
  Crown,
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  Sparkles,
  Wallet,
} from "lucide-react";

function formatDate(iso, fallback = "No expiry (Lifetime)") {
  if (!iso) return fallback;
  try {
    return new Date(iso).toLocaleDateString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return fallback;
  }
}

export default function CreditWalletSection({
  wallet,
  subscription,
  freePlan,
  loading = false,
  showActions = true,
  onCancelSubscription = null,
  cancelling = false,
}) {
  const search = wallet?.searchCredits || {
    available: 0,
    consumed: 0,
    allocated: 0,
    permanent: 0,
    subscription: 0,
    isLow: false,
    isExhausted: false,
  };
  const save = wallet?.saveCredits || {
    available: 0,
    consumed: 0,
    allocated: 0,
    permanent: 0,
    subscription: 0,
    isLow: false,
    isExhausted: false,
  };

  const isPaidActive = Boolean(
    subscription && subscription.status === "active"
  );
  const planName = isPaidActive
    ? `${subscription.planName || "Legacy Pro"} (Legacy)`
    : "Pay-As-You-Go Wallet";
  const planPrice = isPaidActive
    ? `₹${Number(subscription.pricePaidInr ?? subscription.currentPlanPriceInr ?? 0).toFixed(0)} · Active until ${formatDate(subscription.endsAt, "—")}`
    : "One-time packages · Credits never expire";

  const statusBadgeClass = isPaidActive
    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
    : "bg-blue-50 text-[#2563EB] dark:bg-blue-500/15 dark:text-blue-300";

  const statusLabel = isPaidActive ? "Legacy Active" : "Pay-As-You-Go";

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB] dark:bg-blue-500/15 dark:text-blue-400">
            <Wallet size={18} />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#0B1528] dark:text-white">
              Credit Wallet
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Independent Search Credits and Save Credits — one-time packages remain available until used.
            </p>
          </div>
        </div>

        {showActions && (
          <div className="flex flex-wrap items-center gap-2">
            <Link to="/admin/credits" className="btn-secondary !min-h-[2rem] !px-3 !py-1 text-xs">
              Credit History
            </Link>
            <Link
              to="/admin/buy-credits"
              className="btn-primary !min-h-[2rem] !bg-[#2563EB] !px-3 !py-1 text-xs hover:!bg-[#1d4ed8]"
            >
              <Sparkles size={13} />
              Buy Credits
            </Link>
          </div>
        )}
      </div>

      {/* Low / Exhausted Warnings */}
      {!loading && (search.isExhausted || save.isExhausted || search.isLow || save.isLow) && (
        <div className="flex flex-col gap-2.5">
          {(search.isExhausted || save.isExhausted) && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
              <div className="flex items-start gap-2.5">
                <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                <span>
                  {search.isExhausted && save.isExhausted
                    ? "Both Search Credits and Save Credits are exhausted. Purchase a credit package to continue discovering and saving leads."
                    : search.isExhausted
                      ? "Search Credits are exhausted. New business searches are paused, while you can still save eligible existing results if you have Save Credits."
                      : "Save Credits are exhausted. Saving new leads is paused, while you can still search if you have Search Credits."}
                </span>
              </div>
              <Link
                to="/admin/buy-credits"
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700"
              >
                Buy Credits
                <ArrowUpRight size={13} />
              </Link>
            </div>
          )}

          {!search.isExhausted && !save.isExhausted && (search.isLow || save.isLow) && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
              <div className="flex items-start gap-2.5">
                <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                <span>
                  Low credit balance warning:{" "}
                  {search.isLow ? `${search.available} Search Credit(s) remaining` : ""}
                  {search.isLow && save.isLow ? " · " : ""}
                  {save.isLow ? `${save.available} Save Credit(s) remaining` : ""}.
                </span>
              </div>
              <Link
                to="/admin/buy-credits"
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-700"
              >
                Buy Credits
                <ArrowUpRight size={13} />
              </Link>
            </div>
          )}
        </div>
      )}

      {/* 3-Column Overview Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* SEARCH CREDITS CARD */}
        <div className="data-card border-l-4 border-l-[#2563EB] p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
                Search Credits
              </p>
              <p className="mt-1.5 text-3xl font-extrabold text-[#0B1528] dark:text-white">
                {loading ? "..." : search.available}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Available for business searches
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB] dark:bg-blue-500/15 dark:text-blue-400">
              <Search size={18} />
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
            <div>
              <span className="text-slate-400">Consumed</span>
              <p className="font-bold text-slate-800 dark:text-slate-200">
                {loading ? "..." : search.consumed}
              </p>
            </div>
            <div>
              <span className="text-slate-400">Allocated</span>
              <p className="font-bold text-slate-800 dark:text-slate-200">
                {loading ? "..." : search.allocated}
              </p>
            </div>
          </div>
          {!loading && search.subscription > 0 && (
            <p className="mt-2 text-[11px] text-slate-400">
              Cycle: {search.subscription} · Lifetime/Bonus: {search.permanent}
            </p>
          )}
        </div>

        {/* SAVE CREDITS CARD */}
        <div className="data-card border-l-4 border-l-emerald-500 p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Save Credits
              </p>
              <p className="mt-1.5 text-3xl font-extrabold text-[#0B1528] dark:text-white">
                {loading ? "..." : save.available}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Available for unique lead saves
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
              <BookmarkCheck size={18} />
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
            <div>
              <span className="text-slate-400">Consumed</span>
              <p className="font-bold text-slate-800 dark:text-slate-200">
                {loading ? "..." : save.consumed}
              </p>
            </div>
            <div>
              <span className="text-slate-400">Allocated</span>
              <p className="font-bold text-slate-800 dark:text-slate-200">
                {loading ? "..." : save.allocated}
              </p>
            </div>
          </div>
          {!loading && save.subscription > 0 && (
            <p className="mt-2 text-[11px] text-slate-400">
              Cycle: {save.subscription} · Lifetime/Bonus: {save.permanent}
            </p>
          )}
        </div>

        {/* SUBSCRIPTION INFORMATION CARD */}
        <div className="data-card border-l-4 border-l-[#0B1528] p-5 dark:border-l-slate-500">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Wallet Model
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <span className="truncate text-lg font-bold text-[#0B1528] dark:text-white">
                  {loading ? "..." : planName}
                </span>
                {!loading && (
                  <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusBadgeClass}`}>
                    {statusLabel}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs font-semibold text-[#2563EB]">
                {loading ? "..." : planPrice}
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[#0B1528] dark:bg-slate-800 dark:text-white">
              <Crown size={18} />
            </div>
          </div>

          <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-slate-400">
                <Calendar size={12} /> Billing Type
              </span>
              <span className="font-medium text-slate-700 dark:text-slate-200">
                One-time purchase · No auto-renewal
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Credit Expiry</span>
              <span className="font-medium text-slate-700 dark:text-slate-200">
                {isPaidActive ? `Legacy cycle ends ${formatDate(subscription.endsAt, "—")}` : "Never expires (Used until 0)"}
              </span>
            </div>
            {isPaidActive && (
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Legacy Cycle Credits Left</span>
                <span className="font-semibold text-[#2563EB]">
                  {search.subscription} Search · {save.subscription} Save
                </span>
              </div>
            )}
          </div>

          {isPaidActive && onCancelSubscription && !subscription.cancelAtPeriodEnd && (
            <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                disabled={cancelling}
                onClick={onCancelSubscription}
                className="text-xs font-semibold text-red-600 hover:underline disabled:opacity-50 dark:text-red-400"
              >
                {cancelling ? "Cancelling..." : "Cancel Renewal at Period End"}
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
