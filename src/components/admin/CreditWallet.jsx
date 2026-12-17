import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Loader2, Receipt, History, Sparkles } from "lucide-react";
import toast from "react-hot-toast";

import creditService from "../../services/creditService";
import CreditWalletSection from "./CreditWalletSection";
import Modal from "../common/Modal";
import SelectField from "../common/SelectField";

const SOURCE_LABELS = {
  free_plan: "Free Plan",
  subscription: "Subscription",
  admin_adjustment: "Admin Adjustment",
  purchase: "Purchase",
  search_execution: "Business Search",
  lead_save: "Lead Save",
  plan_update: "Plan Update",
  refund: "Refund Reversal",
  expiry: "Cycle Expiry",
};

const PAYMENT_STATUS_STYLES = {
  successful: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  created: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
  pending: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  failed: "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300",
  cancelled: "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200",
  refunded: "bg-purple-50 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300",
};

function formatDateTime(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return "—";
  }
}

export default function CreditWallet() {
  const [walletData, setWalletData] = useState(null);
  const [loadingWallet, setLoadingWallet] = useState(true);

  const [activeTab, setActiveTab] = useState("transactions"); // "transactions" | "payments"

  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [txPage, setTxPage] = useState(1);
  const [transactions, setTransactions] = useState([]);
  const [txPagination, setTxPagination] = useState({ total: 0, page: 1, totalPages: 1, hasNext: false, hasPrev: false });
  const [loadingTx, setLoadingTx] = useState(true);

  const [payments, setPayments] = useState([]);
  const [payPage, setPayPage] = useState(1);
  const [payPagination, setPayPagination] = useState({ total: 0, page: 1, totalPages: 1, hasNext: false, hasPrev: false });
  const [loadingPay, setLoadingPay] = useState(true);

  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const loadWallet = async () => {
    try {
      const res = await creditService.getWallet();
      setWalletData(res);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load credit wallet");
    } finally {
      setLoadingWallet(false);
    }
  };

  useEffect(() => {
    let active = true;
    creditService
      .getWallet()
      .then((res) => {
        if (active) setWalletData(res);
      })
      .catch((err) => {
        if (active) toast.error(err.response?.data?.message || "Failed to load credit wallet");
      })
      .finally(() => {
        if (active) setLoadingWallet(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    creditService
      .getTransactions({
        category: categoryFilter !== "all" ? categoryFilter : undefined,
        source: sourceFilter !== "all" ? sourceFilter : undefined,
        page: txPage,
        pageSize: 20,
      })
      .then((res) => {
        if (!active) return;
        setTransactions(res.transactions || []);
        if (res.pagination) setTxPagination(res.pagination);
      })
      .catch((err) => {
        if (active) toast.error(err.response?.data?.message || "Failed to load credit history");
      })
      .finally(() => {
        if (active) setLoadingTx(false);
      });
    return () => {
      active = false;
    };
  }, [categoryFilter, sourceFilter, txPage]);

  useEffect(() => {
    let active = true;
    creditService
      .getPaymentHistory({ page: payPage, pageSize: 15 })
      .then((res) => {
        if (!active) return;
        setPayments(res.payments || []);
        if (res.pagination) setPayPagination(res.pagination);
      })
      .catch(() => {
        if (active) setPayments([]);
      })
      .finally(() => {
        if (active) setLoadingPay(false);
      });
    return () => {
      active = false;
    };
  }, [payPage]);

  const handleConfirmCancel = async () => {
    if (cancelling) return;
    try {
      setCancelling(true);
      const res = await creditService.cancelSubscription();
      toast.success(res.message || "Subscription renewal cancelled.");
      setCancelModalOpen(false);
      loadWallet();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to cancel subscription");
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="page-shell w-full min-w-0">
      <div className="page-header">
        <div>
          <div className="eyebrow">Billing & Usage</div>
          <h1 className="page-title">Credit Wallet</h1>
          <p className="page-description">
            Track your Search Credits, Save Credits, active subscription cycle, and full transaction ledger.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/admin/discover-leads" className="btn-secondary">
            Discover Leads
          </Link>
          <Link to="/admin/subscription" className="btn-primary !bg-[#2563EB] hover:!bg-[#1d4ed8]">
            <Sparkles size={15} />
            Subscription Plans
          </Link>
        </div>
      </div>

      <CreditWalletSection
        wallet={walletData?.wallet}
        subscription={walletData?.subscription}
        freePlan={walletData?.freePlan}
        loading={loadingWallet}
        showActions={false}
        onCancelSubscription={() => setCancelModalOpen(true)}
        cancelling={cancelling}
      />

      {/* Tabs: Credit History | Payment History */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div className="flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setActiveTab("transactions")}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              activeTab === "transactions"
                ? "bg-[#0B1528] text-white dark:bg-[#2563EB]"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-300"
            }`}
          >
            <History size={14} />
            Credit History
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("payments")}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              activeTab === "payments"
                ? "bg-[#0B1528] text-white dark:bg-[#2563EB]"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-300"
            }`}
          >
            <Receipt size={14} />
            Payment History
          </button>
        </div>

        {activeTab === "transactions" && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="w-40">
              <SelectField
                value={categoryFilter}
                onChange={(val) => {
                  setCategoryFilter(val);
                  setTxPage(1);
                }}
                options={[
                  { value: "all", label: "All Categories" },
                  { value: "search", label: "Search Credits" },
                  { value: "save", label: "Save Credits" },
                ]}
              />
            </div>
            <div className="w-44">
              <SelectField
                value={sourceFilter}
                onChange={(val) => {
                  setSourceFilter(val);
                  setTxPage(1);
                }}
                options={[
                  { value: "all", label: "All Sources" },
                  { value: "free_plan", label: "Free Plan" },
                  { value: "subscription", label: "Subscription" },
                  { value: "admin_adjustment", label: "Admin Adjustment" },
                  { value: "search_execution", label: "Business Search" },
                  { value: "lead_save", label: "Lead Save" },
                  { value: "plan_update", label: "Plan Update" },
                  { value: "expiry", label: "Cycle Expiry" },
                  { value: "refund", label: "Refund Reversal" },
                ]}
              />
            </div>
          </div>
        )}
      </div>

      {activeTab === "transactions" ? (
        <div className="data-card">
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Category</th>
                  <th className="text-right">Credits</th>
                  <th className="text-right">Balance</th>
                  <th>Description</th>
                  <th>Source</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {loadingTx ? (
                  <tr>
                    <td colSpan="8" className="px-6 py-12 text-center text-sm text-slate-500">
                      <span className="inline-flex items-center gap-2">
                        <Loader2 size={16} className="animate-spin" />
                        Loading credit transactions...
                      </span>
                    </td>
                  </tr>
                ) : transactions.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="px-6 py-12 text-center text-sm text-slate-500">
                      No credit transactions found for this filter.
                    </td>
                  </tr>
                ) : (
                  transactions.map((tx) => {
                    const isPositive = tx.amount > 0;
                    return (
                      <tr key={tx.id}>
                        <td className="whitespace-nowrap text-xs text-slate-500">
                          {formatDateTime(tx.createdAt)}
                        </td>
                        <td className="capitalize text-xs font-semibold text-slate-700 dark:text-slate-200">
                          {tx.transactionType}
                        </td>
                        <td>
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ${
                              tx.creditCategory === "search"
                                ? "bg-blue-50 text-[#2563EB] dark:bg-blue-500/15 dark:text-blue-300"
                                : "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                            }`}
                          >
                            {tx.creditCategory} Credits
                          </span>
                        </td>
                        <td
                          className={`text-right font-bold ${
                            isPositive ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"
                          }`}
                        >
                          {isPositive ? `+${tx.amount}` : tx.amount}
                        </td>
                        <td className="text-right text-xs font-semibold text-slate-700 dark:text-slate-300">
                          {tx.balanceAfter}
                        </td>
                        <td className="max-w-xs text-xs text-slate-600 dark:text-slate-300">
                          {tx.description}
                        </td>
                        <td className="whitespace-nowrap text-xs text-slate-500">
                          {SOURCE_LABELS[tx.source] || tx.source}
                        </td>
                        <td>
                          <span className="inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold capitalize text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                            {tx.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {!loadingTx && txPagination.totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-4 py-3 text-xs text-slate-500 dark:border-slate-800 sm:px-6">
              <span>
                Page {txPagination.page} of {txPagination.totalPages} ({txPagination.total} records)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!txPagination.hasPrev}
                  onClick={() => setTxPage((p) => Math.max(1, p - 1))}
                  className="btn-secondary !min-h-[2rem] !px-3 !py-1 text-xs"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={!txPagination.hasNext}
                  onClick={() => setTxPage((p) => p + 1)}
                  className="btn-secondary !min-h-[2rem] !px-3 !py-1 text-xs"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="data-card">
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Plan</th>
                  <th>Gateway</th>
                  <th>Order ID</th>
                  <th>Payment ID</th>
                  <th className="text-right">Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {loadingPay ? (
                  <tr>
                    <td colSpan="7" className="px-6 py-12 text-center text-sm text-slate-500">
                      <span className="inline-flex items-center gap-2">
                        <Loader2 size={16} className="animate-spin" />
                        Loading payment history...
                      </span>
                    </td>
                  </tr>
                ) : payments.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="px-6 py-12 text-center text-sm text-slate-500">
                      No payment records yet.
                    </td>
                  </tr>
                ) : (
                  payments.map((p) => (
                    <tr key={p.id}>
                      <td className="whitespace-nowrap text-xs text-slate-500">
                        {formatDateTime(p.paidAt || p.createdAt)}
                      </td>
                      <td className="font-semibold text-slate-800 dark:text-slate-200">
                        {p.planName || p.planCode || "Pro Plan"}
                      </td>
                      <td>
                        <span className="inline-flex rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold uppercase text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          {p.gateway || (p.razorpayOrderId ? "razorpay" : "cashfree")}
                        </span>
                      </td>
                      <td className="font-mono text-xs text-slate-600 dark:text-slate-300">
                        {p.gatewayOrderId || p.razorpayOrderId}
                      </td>
                      <td className="font-mono text-xs text-slate-500">
                        {p.gatewayPaymentId || p.razorpayPaymentId || "—"}
                      </td>
                      <td className="text-right font-bold text-[#0B1528] dark:text-white">
                        ₹{Number(p.amountInr || 0).toFixed(2)}
                      </td>
                      <td>
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                            PAYMENT_STATUS_STYLES[p.status] || PAYMENT_STATUS_STYLES.created
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {!loadingPay && payPagination.totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-4 py-3 text-xs text-slate-500 dark:border-slate-800 sm:px-6">
              <span>
                Page {payPagination.page} of {payPagination.totalPages} ({payPagination.total} records)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!payPagination.hasPrev}
                  onClick={() => setPayPage((p) => Math.max(1, p - 1))}
                  className="btn-secondary !min-h-[2rem] !px-3 !py-1 text-xs"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={!payPagination.hasNext}
                  onClick={() => setPayPage((p) => p + 1)}
                  className="btn-secondary !min-h-[2rem] !px-3 !py-1 text-xs"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <Modal
        isOpen={cancelModalOpen}
        onClose={() => !cancelling && setCancelModalOpen(false)}
        title="Cancel Subscription Renewal?"
        description="Your already-paid subscription access and remaining cycle credits stay active until the end of your current billing period."
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Cancelling stops future renewals, while keeping your current Pro Search & Save credits available until{" "}
            <strong>{formatDateTime(walletData?.subscription?.endsAt)}</strong>.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={cancelling}
              onClick={() => setCancelModalOpen(false)}
              className="btn-secondary"
            >
              Keep Plan
            </button>
            <button
              type="button"
              disabled={cancelling}
              onClick={handleConfirmCancel}
              className="btn-danger"
            >
              {cancelling ? "Cancelling..." : "Confirm Cancel"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
