import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  ArrowUpRight,
  BookmarkCheck,
  CheckCircle2,
  Clock,
  Coins,
  CreditCard,
  Crown,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  Search,
  TicketPercent,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";

import adminService from "../../services/adminService";
import Modal from "../common/Modal";
import SelectField from "../common/SelectField";

export function formatDateTime(value) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
  } catch {
    return "—";
  }
}

export function formatInr(value) {
  const num = Number(value || 0);
  return `₹${num.toLocaleString("en-IN", { minimumFractionDigits: num % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 })}`;
}

export const PAYMENT_STATUS_STYLE = {
  successful: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  created: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
  pending: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  failed: "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300",
  refunded: "bg-purple-50 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300",
};

export const LEAD_STATUS_STYLE = {
  new: "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
  contacted: "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300",
  replied: "bg-cyan-50 text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-300",
  interested: "bg-purple-50 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300",
  meeting_scheduled: "bg-orange-50 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300",
  proposal_sent: "bg-yellow-50 text-yellow-700 dark:bg-yellow-500/15 dark:text-yellow-300",
  negotiation: "bg-pink-50 text-pink-700 dark:bg-pink-500/15 dark:text-pink-300",
  won: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  lost: "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300",
};

export function CreditBreakdownCard({ title, icon: Icon, color = "#2563EB", data }) {
  const avail = Number(data?.available || 0);
  const alloc = Number(data?.allocated || 0);
  const denom = Math.max(1, alloc || avail || 1);
  const pct = Math.min(100, Math.max(0, Math.round((avail / denom) * 100)));

  const breakdownRows = [
    ["Total Allocated", data?.allocated ?? 0],
    ["Credits Consumed", data?.consumed ?? 0],
    ["Remaining Balance", data?.available ?? 0],
    ["Lifetime Free Credits", data?.lifetimeFree ?? 0],
    ["Purchased Credits", data?.purchased ?? 0],
    ["Promotional Credits", data?.promotional ?? 0],
    ["Manually Added", data?.manuallyAdded ?? 0],
    ["Manually Deducted", data?.manuallyDeducted ?? 0],
    ["Expired Credits", data?.expired ?? 0],
  ];

  return (
    <div className="data-card p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl text-white"
            style={{ backgroundColor: color }}
          >
            <Icon size={18} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#0B1528] dark:text-white">{title}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {data?.subscription ?? 0} cycle · {data?.permanent ?? 0} permanent
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-xl font-bold text-[#0B1528] dark:text-white">
            {avail} <span className="text-sm font-normal text-slate-400">/ {alloc}</span>
          </p>
          <p className="text-[11px] font-medium text-slate-500">Remaining</p>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mt-4">
        <div className="mb-1 flex justify-between text-[11px] text-slate-500">
          <span>Remaining Availability</span>
          <span className="font-semibold text-slate-700 dark:text-slate-200">{pct}%</span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{ width: `${pct}%`, backgroundColor: avail <= 0 ? "#dc2626" : color }}
          />
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800 sm:grid-cols-3">
        {breakdownRows.map(([label, val]) => (
          <div key={label} className="rounded-lg bg-slate-50 px-2.5 py-2 dark:bg-slate-800/50">
            <p className="truncate text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              {label}
            </p>
            <p className="mt-0.5 text-sm font-bold text-[#0B1528] dark:text-white">{val}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SubscriptionTab({ summary, onOpenManage }) {
  const cur = summary?.currentSubscription;
  const history = summary?.history || [];

  return (
    <div className="space-y-4">
      <div className="data-card p-4 sm:p-5">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800 sm:flex-row sm:items-center">
          <div>
            <div className="eyebrow">Current Subscription State</div>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-bold text-[#0B1528] dark:text-white">
                {summary?.stateLabel || "Free Plan"}
              </h3>
              {summary?.isManuallyAssigned && (
                <span className="badge bg-blue-50 text-[#2563EB] dark:bg-blue-500/15 dark:text-blue-300">
                  Manually Assigned
                </span>
              )}
              {summary?.cancelAtPeriodEnd && (
                <span className="badge bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                  Cancels at Period End
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenManage}
            className="btn-primary w-full !bg-[#2563EB] hover:!bg-blue-700 sm:w-auto"
          >
            <Crown size={15} /> Manage Subscription
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Current Plan", summary?.planName || "Free Plan"],
            ["Plan Price", cur ? formatInr(cur.currentPlanPriceInr) : "₹0 (Free)"],
            ["Amount Paid", cur ? formatInr(cur.pricePaidInr) : "₹0"],
            ["Status", summary?.effectiveStatus || "free"],
            ["Start Date", formatDateTime(cur?.startsAt)],
            ["Expiry / Renewal Date", formatDateTime(cur?.endsAt)],
            [
              "Payment Reference",
              cur?.gatewayPaymentId ||
                cur?.gatewayOrderId ||
                cur?.razorpayPaymentId ||
                cur?.razorpayOrderId ||
                (summary?.isManuallyAssigned ? "Manual Admin Assignment" : "—"),
            ],
            ["Auto-Renewal", summary?.autoRenewalSupported ? "Enabled" : "Manual Cycle (One-time Orders)"],
          ].map(([k, v]) => (
            <div key={k} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{k}</p>
              <p className="mt-1 break-all font-semibold text-slate-800 dark:text-slate-100">{v}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Subscription History */}
      <div className="data-card">
        <div className="border-b border-slate-100 px-4 py-3 dark:border-slate-800">
          <h4 className="text-sm font-bold text-[#0B1528] dark:text-white">Subscription History</h4>
        </div>

        {history.length === 0 ? (
          <div className="empty-state !min-h-[8rem]">No subscription purchase or assignment history recorded.</div>
        ) : (
          <>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 md:hidden">
              {history.map((s) => (
                <div key={s.id} className="space-y-1.5 p-4 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#0B1528] dark:text-white">
                      {s.planName} · Cycle #{s.billingCycleNumber}
                    </span>
                    <span className="badge badge-neutral capitalize">{s.status}</span>
                  </div>
                  <p className="text-slate-500">
                    {formatDateTime(s.startsAt)} → {formatDateTime(s.endsAt)}
                  </p>
                  <p className="text-slate-600 dark:text-slate-300">
                    Paid: <b>{formatInr(s.pricePaidInr)}</b> · Credits: {s.allocatedSearchCredits} Search / {s.allocatedSaveCredits} Save
                  </p>
                </div>
              ))}
            </div>

            <div className="hidden md:block">
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Cycle</th>
                      <th>Plan</th>
                      <th>Status</th>
                      <th>Quota</th>
                      <th>Paid</th>
                      <th>Reference</th>
                      <th>Starts</th>
                      <th>Ends</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((s) => (
                      <tr key={s.id}>
                        <td className="font-semibold">#{s.billingCycleNumber}</td>
                        <td>
                          <div className="font-medium">{s.planName}</div>
                          {s.isManuallyAssigned && (
                            <span className="text-[10px] font-semibold text-[#2563EB]">Manual Assignment</span>
                          )}
                        </td>
                        <td><span className="badge badge-neutral capitalize">{s.status}</span></td>
                        <td className="text-xs">{s.allocatedSearchCredits} Search / {s.allocatedSaveCredits} Save</td>
                        <td className="font-semibold">{formatInr(s.pricePaidInr)}</td>
                        <td className="font-mono text-[11px]">{s.gatewayOrderId || s.razorpayOrderId || "Manual"}</td>
                        <td className="text-xs text-slate-500">{formatDateTime(s.startsAt)}</td>
                        <td className="text-xs text-slate-500">{formatDateTime(s.endsAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function CreditWalletTab({ userId, wallet, onOpenAdjust }) {
  const [category, setCategory] = useState("all");
  const [page, setPage] = useState(1);
  const [txs, setTxs] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1, hasNext: false, hasPrev: false });
  const [loading, setLoading] = useState(true);

  const loadTx = async () => {
    try {
      setLoading(true);
      const res = await adminService.getAdminUserTransactions(userId, { category, page, pageSize: 15 });
      setTxs(res.transactions || []);
      if (res.pagination) setPagination(res.pagination);
    } catch {
      toast.error("Failed to load credit transactions.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTx();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, category, page, wallet?.updatedAt]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Balances and breakdowns are sourced directly from CreditWallet & CreditTransaction records.
        </p>
        <button
          type="button"
          onClick={onOpenAdjust}
          className="btn-primary w-full !bg-[#2563EB] hover:!bg-blue-700 sm:w-auto"
        >
          <Coins size={15} /> Adjust Credits
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <CreditBreakdownCard
          title="Search Credits"
          icon={Search}
          color="#2563EB"
          data={wallet?.searchCredits}
        />
        <CreditBreakdownCard
          title="Save Credits"
          icon={BookmarkCheck}
          color="#0B1528"
          data={wallet?.saveCredits}
        />
      </div>

      {/* Ledger */}
      <div className="data-card">
        <div className="flex flex-col gap-2 border-b border-slate-100 p-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
          <h4 className="text-sm font-bold text-[#0B1528] dark:text-white">Credit Transactions Ledger</h4>
          <div className="flex flex-wrap gap-1.5">
            {[["all", "All"], ["search", "Search Credits"], ["save", "Save Credits"]].map(([val, lbl]) => (
              <button
                key={val}
                type="button"
                onClick={() => { setCategory(val); setPage(1); }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  category === val
                    ? "bg-[#2563EB] text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="empty-state !min-h-[8rem]">Loading ledger...</div>
        ) : txs.length === 0 ? (
          <div className="empty-state !min-h-[8rem]">No credit transactions matching this filter.</div>
        ) : (
          <>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 md:hidden">
              {txs.map((tx) => (
                <div key={tx.id} className="space-y-1 p-4 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold capitalize text-[#0B1528] dark:text-white">
                      {tx.creditCategory} · {tx.source?.replace("_", " ")}
                    </span>
                    <span className={`font-bold ${tx.amount >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                      {tx.amount > 0 ? `+${tx.amount}` : tx.amount}
                    </span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300">{tx.description}</p>
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>{formatDateTime(tx.createdAt)}</span>
                    <span>Bal: {tx.balanceAfter}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden md:block">
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Category</th>
                      <th>Type / Source</th>
                      <th>Description</th>
                      <th>Change</th>
                      <th>Balance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {txs.map((tx) => (
                      <tr key={tx.id}>
                        <td className="whitespace-nowrap text-xs text-slate-500">{formatDateTime(tx.createdAt)}</td>
                        <td>
                          <span className="badge badge-neutral capitalize">{tx.creditCategory}</span>
                        </td>
                        <td className="text-xs capitalize text-slate-600 dark:text-slate-300">
                          {tx.source?.replace("_", " ")} ({tx.transactionType})
                        </td>
                        <td className="max-w-md text-xs text-slate-700 dark:text-slate-200">{tx.description}</td>
                        <td className={`font-bold ${tx.amount >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                          {tx.amount > 0 ? `+${tx.amount}` : tx.amount}
                        </td>
                        <td className="font-semibold">{tx.balanceAfter}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs dark:border-slate-800">
            <span>Page {pagination.page} of {pagination.totalPages} ({pagination.total} rows)</span>
            <div className="flex gap-2">
              <button disabled={!pagination.hasPrev} onClick={() => setPage((p) => p - 1)} className="btn-secondary !min-h-[32px] !px-3 text-xs">Prev</button>
              <button disabled={!pagination.hasNext} onClick={() => setPage((p) => p + 1)} className="btn-secondary !min-h-[32px] !px-3 text-xs">Next</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function LeadActivityTab({ userId, stats }) {
  const [searches, setSearches] = useState([]);
  const [searchPage, setSearchPage] = useState(1);
  const [searchPag, setSearchPag] = useState({ total: 0, page: 1, totalPages: 1, hasNext: false, hasPrev: false });

  const [leads, setLeads] = useState([]);
  const [leadPage, setLeadPage] = useState(1);
  const [leadSearch, setLeadSearch] = useState("");
  const [leadStatus, setLeadStatus] = useState("all");
  const [leadPag, setLeadPag] = useState({ total: 0, page: 1, totalPages: 1, hasNext: false, hasPrev: false });
  const [loadingLeads, setLoadingLeads] = useState(true);

  useEffect(() => {
    adminService
      .getAdminUserSearches(userId, { page: searchPage, pageSize: 10 })
      .then((res) => {
        setSearches(res.searches || []);
        if (res.pagination) setSearchPag(res.pagination);
      })
      .catch(() => {});
  }, [userId, searchPage]);

  useEffect(() => {
    const t = setTimeout(() => {
      setLoadingLeads(true);
      adminService
        .getAdminUserSavedLeads(userId, {
          page: leadPage,
          pageSize: 15,
          search: leadSearch.trim() || undefined,
          status: leadStatus !== "all" ? leadStatus : undefined,
        })
        .then((res) => {
          setLeads(res.leads || []);
          if (res.pagination) setLeadPag(res.pagination);
        })
        .catch(() => toast.error("Failed to load user saved leads."))
        .finally(() => setLoadingLeads(false));
    }, 250);
    return () => clearTimeout(t);
  }, [userId, leadPage, leadSearch, leadStatus]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          ["Searches", stats?.totalSearchesPerformed ?? 0],
          ["Discovered", stats?.totalLeadsDiscovered ?? 0],
          ["Saved Leads", stats?.totalLeadsSaved ?? 0],
          ["Contacted", stats?.leadsContacted ?? 0],
          ["Won", stats?.wonLeads ?? 0],
          ["Lost", stats?.lostLeads ?? 0],
        ].map(([lbl, val]) => (
          <div key={lbl} className="metric-card !p-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{lbl}</p>
            <p className="mt-1 text-xl font-bold text-[#0B1528] dark:text-white">{val}</p>
          </div>
        ))}
      </div>

      {/* Recent Searches */}
      <div className="data-card">
        <div className="border-b border-slate-100 px-4 py-3 dark:border-slate-800">
          <h4 className="text-sm font-bold text-[#0B1528] dark:text-white">Google Places Search Activity</h4>
        </div>
        {searches.length === 0 ? (
          <div className="empty-state !min-h-[7rem]">No search executions logged for this user.</div>
        ) : (
          <>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 md:hidden">
              {searches.map((s) => (
                <div key={s.id} className="space-y-1 p-3.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-semibold text-[#0B1528] dark:text-white">{s.querySummary}</span>
                    <span className={`badge ${s.success ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
                      {s.success ? `${s.resultsCount} results` : `Err ${s.httpStatus}`}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">{formatDateTime(s.createdAt)}</p>
                </div>
              ))}
            </div>
            <div className="hidden md:block">
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Search Query / Location</th>
                      <th>Endpoint</th>
                      <th>Results</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {searches.map((s) => (
                      <tr key={s.id}>
                        <td className="whitespace-nowrap text-xs text-slate-500">{formatDateTime(s.createdAt)}</td>
                        <td className="font-medium text-slate-800 dark:text-slate-100">{s.querySummary}</td>
                        <td className="text-xs capitalize text-slate-500">{s.endpointType?.replace("_", " ")}</td>
                        <td className="font-semibold">{s.resultsCount}</td>
                        <td>
                          <span className={`badge ${s.success ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
                            {s.success ? "Success" : `Failed (${s.httpStatus})`}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            {searchPag.totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-slate-100 px-4 py-2.5 text-xs dark:border-slate-800">
                <span>Page {searchPag.page} of {searchPag.totalPages}</span>
                <div className="flex gap-2">
                  <button disabled={!searchPag.hasPrev} onClick={() => setSearchPage((p) => p - 1)} className="btn-secondary !min-h-[30px] !px-2.5 text-xs">Prev</button>
                  <button disabled={!searchPag.hasNext} onClick={() => setSearchPage((p) => p + 1)} className="btn-secondary !min-h-[30px] !px-2.5 text-xs">Next</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Saved Leads Inspector */}
      <div className="data-card">
        <div className="flex flex-col gap-2.5 border-b border-slate-100 p-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
          <h4 className="text-sm font-bold text-[#0B1528] dark:text-white">Saved Leads ({leadPag.total})</h4>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative">
              <Search size={15} className="field-icon" />
              <input
                value={leadSearch}
                onChange={(e) => { setLeadSearch(e.target.value); setLeadPage(1); }}
                placeholder="Search saved leads..."
                className="field w-full !pl-8 sm:w-56"
              />
            </div>
            <div className="w-full sm:w-44">
              <SelectField
                value={leadStatus}
                onChange={(v) => { setLeadStatus(v); setLeadPage(1); }}
                options={[
                  { value: "all", label: "All Statuses" },
                  ...Object.keys(LEAD_STATUS_STYLE).map((st) => ({
                    value: st,
                    label: st.replace("_", " ").toUpperCase(),
                  })),
                ]}
              />
            </div>
          </div>
        </div>

        {loadingLeads ? (
          <div className="empty-state !min-h-[8rem]">Loading saved leads...</div>
        ) : leads.length === 0 ? (
          <div className="empty-state !min-h-[8rem]">No saved leads found.</div>
        ) : (
          <>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 lg:hidden">
              {leads.map((lead) => (
                <div key={lead.id} className="space-y-2 p-4 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-bold text-[#0B1528] dark:text-white">{lead.name || lead.company}</p>
                      <p className="text-[11px] text-slate-400">Saved {formatDateTime(lead.createdAt)}</p>
                    </div>
                    <span className={`badge shrink-0 capitalize ${LEAD_STATUS_STYLE[lead.status] || "badge-neutral"}`}>
                      {lead.status?.replace("_", " ")}
                    </span>
                  </div>
                  <div className="space-y-1 text-slate-600 dark:text-slate-300">
                    {lead.phone && <p className="flex items-center gap-1.5 break-all"><Phone size={12} className="shrink-0" /> {lead.phone}</p>}
                    {lead.email && <p className="flex items-center gap-1.5 break-all"><Mail size={12} className="shrink-0" /> {lead.email}</p>}
                    {lead.website && <p className="flex items-center gap-1.5 break-all"><Globe size={12} className="shrink-0" /> {lead.website}</p>}
                    {(lead.address || lead.city) && (
                      <p className="flex items-start gap-1.5 break-words"><MapPin size={12} className="mt-0.5 shrink-0" /> {lead.address || lead.city}</p>
                    )}
                  </div>
                  <Link
                    to={`/admin/users/${userId}/leads/${lead.id}`}
                    className="btn-secondary !min-h-[34px] w-full text-xs"
                  >
                    Open Full Lead <ArrowUpRight size={13} />
                  </Link>
                </div>
              ))}
            </div>

            <div className="hidden lg:block">
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Business</th>
                      <th>Contact</th>
                      <th>Website & Location</th>
                      <th>Status</th>
                      <th>Date Saved</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {leads.map((lead) => (
                      <tr key={lead.id}>
                        <td>
                          <p className="font-semibold text-[#0B1528] dark:text-white">{lead.name}</p>
                          {lead.company && lead.company !== lead.name && (
                            <p className="text-[11px] text-slate-500">{lead.company}</p>
                          )}
                        </td>
                        <td className="text-xs">
                          <div>{lead.phone || "—"}</div>
                          <div className="max-w-[180px] truncate text-slate-500">{lead.email || "—"}</div>
                        </td>
                        <td className="max-w-[220px] text-xs">
                          {lead.website ? (
                            <a
                              href={lead.website.startsWith("http") ? lead.website : `https://${lead.website}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 truncate text-[#2563EB] hover:underline"
                            >
                              {lead.website} <ExternalLink size={11} />
                            </a>
                          ) : (
                            <span className="text-slate-400">No website</span>
                          )}
                          <p className="truncate text-slate-500">{lead.address || lead.city || "—"}</p>
                        </td>
                        <td>
                          <span className={`badge capitalize ${LEAD_STATUS_STYLE[lead.status] || "badge-neutral"}`}>
                            {lead.status?.replace("_", " ")}
                          </span>
                        </td>
                        <td className="whitespace-nowrap text-xs text-slate-500">{formatDateTime(lead.createdAt)}</td>
                        <td className="text-right">
                          <Link to={`/admin/users/${userId}/leads/${lead.id}`} className="btn-secondary !min-h-[32px] !px-2.5 text-xs">
                            View
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {leadPag.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs dark:border-slate-800">
            <span>Page {leadPag.page} of {leadPag.totalPages}</span>
            <div className="flex gap-2">
              <button disabled={!leadPag.hasPrev} onClick={() => setLeadPage((p) => p - 1)} className="btn-secondary !min-h-[32px] !px-3 text-xs">Prev</button>
              <button disabled={!leadPag.hasNext} onClick={() => setLeadPage((p) => p + 1)} className="btn-secondary !min-h-[32px] !px-3 text-xs">Next</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function PaymentsCouponsTab({ userId, paymentSummary, couponHistory = [], onReloadOverview }) {
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [payments, setPayments] = useState(paymentSummary?.payments || []);
  const [pagination, setPagination] = useState({ total: paymentSummary?.totalPaymentsCount || 0, page: 1, totalPages: 1, hasNext: false, hasPrev: false });
  const [refundTarget, setRefundTarget] = useState(null);
  const [refundReason, setRefundReason] = useState("");
  const [refunding, setRefunding] = useState(false);

  const loadPayments = async () => {
    try {
      const res = await adminService.getAdminUserPayments(userId, { status: statusFilter, page, pageSize: 15 });
      setPayments(res.payments || []);
      if (res.pagination) setPagination(res.pagination);
    } catch {
      toast.error("Failed to load payment history.");
    }
  };

  useEffect(() => {
    loadPayments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, statusFilter, page]);

  const submitRefund = async () => {
    if (!refundTarget) return;
    try {
      setRefunding(true);
      await adminService.refundAdminPayment(refundTarget.id, refundReason.trim() || undefined);
      toast.success("Payment refunded and subscription credits reversed.");
      setRefundTarget(null);
      setRefundReason("");
      loadPayments();
      onReloadOverview?.();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to process refund.");
    } finally {
      setRefunding(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {[
          ["Successful Payments", paymentSummary?.successfulCount ?? 0],
          ["Total Revenue", formatInr(paymentSummary?.totalRevenueInr)],
          ["Coupon Savings", formatInr(paymentSummary?.totalDiscountSavedInr)],
          ["Failed / Pending", `${paymentSummary?.failedCount ?? 0} / ${paymentSummary?.pendingCount ?? 0}`],
          ["Refunded", paymentSummary?.refundedCount ?? 0],
        ].map(([lbl, val]) => (
          <div key={lbl} className="metric-card !p-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{lbl}</p>
            <p className="mt-1 text-lg font-bold text-[#0B1528] dark:text-white">{val}</p>
          </div>
        ))}
      </div>

      {/* Payments */}
      <div className="data-card">
        <div className="flex flex-col gap-2 border-b border-slate-100 p-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
          <h4 className="flex items-center gap-2 text-sm font-bold text-[#0B1528] dark:text-white">
            <CreditCard size={16} className="text-[#2563EB]" /> Payment History
          </h4>
          <div className="w-full sm:w-48">
            <SelectField
              value={statusFilter}
              onChange={(v) => { setStatusFilter(v); setPage(1); }}
              options={[
                { value: "all", label: "All Statuses" },
                { value: "successful", label: "Successful" },
                { value: "failed", label: "Failed" },
                { value: "pending", label: "Pending" },
                { value: "refunded", label: "Refunded" },
              ]}
            />
          </div>
        </div>

        {payments.length === 0 ? (
          <div className="empty-state !min-h-[7rem]">No payment transactions recorded.</div>
        ) : (
          <>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 md:hidden">
              {payments.map((p) => (
                <div key={p.id} className="space-y-1.5 p-4 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#0B1528] dark:text-white">
                      #{p.id} · {p.planName}
                    </span>
                    <span className={`badge capitalize ${PAYMENT_STATUS_STYLE[p.status] || "badge-neutral"}`}>
                      {p.status}
                    </span>
                  </div>
                  <p className="break-all font-mono text-[11px] text-slate-500">
                    {(p.gateway || (p.razorpayOrderId ? "razorpay" : "cashfree")).toUpperCase()} Order: {p.gatewayOrderId || p.razorpayOrderId}
                  </p>
                  {(p.gatewayPaymentId || p.razorpayPaymentId) && (
                    <p className="break-all font-mono text-[11px] text-slate-500">
                      Pay: {p.gatewayPaymentId || p.razorpayPaymentId}
                    </p>
                  )}
                  <div className="flex flex-wrap justify-between gap-2 pt-1">
                    <span>
                      Orig {formatInr(p.originalAmountInr)} · Disc -{formatInr(p.discountAmountInr)} ·{" "}
                      <b>Paid {formatInr(p.amountInr)}</b>
                    </span>
                    <span className="text-slate-400">{formatDateTime(p.paidAt || p.createdAt)}</span>
                  </div>
                  {p.status === "successful" && (
                    <button
                      type="button"
                      onClick={() => setRefundTarget(p)}
                      className="btn-secondary mt-2 !min-h-[34px] w-full text-xs !text-red-600"
                    >
                      <RotateCcw size={13} /> Refund Payment
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="hidden md:block">
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Gateway References</th>
                      <th>Plan</th>
                      <th>Original</th>
                      <th>Discount</th>
                      <th>Final Paid</th>
                      <th>Status</th>
                      <th>Date</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map((p) => (
                      <tr key={p.id}>
                        <td className="font-semibold">#{p.id}</td>
                        <td className="font-mono text-[11px]">
                          <div className="mb-0.5 text-[10px] font-bold uppercase text-slate-400">
                            {p.gateway || (p.razorpayOrderId ? "razorpay" : "cashfree")}
                          </div>
                          <div>{p.gatewayOrderId || p.razorpayOrderId}</div>
                          {(p.gatewayPaymentId || p.razorpayPaymentId) && (
                            <div className="text-slate-500">{p.gatewayPaymentId || p.razorpayPaymentId}</div>
                          )}
                        </td>
                        <td className="text-xs font-medium">{p.planName}</td>
                        <td className="text-xs">{formatInr(p.originalAmountInr)}</td>
                        <td className="text-xs text-emerald-700 dark:text-emerald-300">
                          {p.discountAmountInr > 0 ? `-${formatInr(p.discountAmountInr)}${p.couponCode ? ` (${p.couponCode})` : ""}` : "—"}
                        </td>
                        <td className="font-bold">{formatInr(p.amountInr)}</td>
                        <td>
                          <span className={`badge capitalize ${PAYMENT_STATUS_STYLE[p.status] || "badge-neutral"}`}>
                            {p.status}
                          </span>
                        </td>
                        <td className="whitespace-nowrap text-xs text-slate-500">{formatDateTime(p.paidAt || p.createdAt)}</td>
                        <td className="text-right">
                          {p.status === "successful" && (
                            <button
                              type="button"
                              onClick={() => setRefundTarget(p)}
                              className="btn-secondary !min-h-[30px] !px-2.5 text-xs !text-red-600"
                            >
                              Refund
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs dark:border-slate-800">
            <span>Page {pagination.page} of {pagination.totalPages}</span>
            <div className="flex gap-2">
              <button disabled={!pagination.hasPrev} onClick={() => setPage((p) => p - 1)} className="btn-secondary !min-h-[32px] !px-3 text-xs">Prev</button>
              <button disabled={!pagination.hasNext} onClick={() => setPage((p) => p + 1)} className="btn-secondary !min-h-[32px] !px-3 text-xs">Next</button>
            </div>
          </div>
        )}
      </div>

      {/* Coupon History */}
      <div className="data-card">
        <div className="border-b border-slate-100 px-4 py-3 dark:border-slate-800">
          <h4 className="flex items-center gap-2 text-sm font-bold text-[#0B1528] dark:text-white">
            <TicketPercent size={16} className="text-[#2563EB]" /> Coupon Redemption History
          </h4>
        </div>
        {couponHistory.length === 0 ? (
          <div className="empty-state !min-h-[7rem]">No coupons redeemed by this user.</div>
        ) : (
          <>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 md:hidden">
              {couponHistory.map((r) => (
                <div key={r.id} className="space-y-1 p-4 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-[#2563EB]">{r.couponCode}</span>
                    <span className="badge badge-neutral capitalize">{r.status}</span>
                  </div>
                  <p>
                    Orig {formatInr(r.originalAmountInr)} · Saved <b>{formatInr(r.discountAmountInr)}</b> · Final{" "}
                    <b>{formatInr(r.finalAmountInr)}</b>
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {r.gatewayOrderId || r.razorpayOrderId} · {formatDateTime(r.redeemedAt || r.createdAt)}
                  </p>
                </div>
              ))}
            </div>
            <div className="hidden md:block">
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Coupon Code</th>
                      <th>Original Price</th>
                      <th>Discount Amount</th>
                      <th>Final Amount</th>
                      <th>Payment Reference</th>
                      <th>Status</th>
                      <th>Redeemed At</th>
                    </tr>
                  </thead>
                  <tbody>
                    {couponHistory.map((r) => (
                      <tr key={r.id}>
                        <td className="font-mono font-bold text-[#2563EB]">{r.couponCode}</td>
                        <td>{formatInr(r.originalAmountInr)}</td>
                        <td className="font-semibold text-emerald-700 dark:text-emerald-300">-{formatInr(r.discountAmountInr)}</td>
                        <td className="font-bold">{formatInr(r.finalAmountInr)}</td>
                        <td className="font-mono text-[11px]">{r.gatewayOrderId || r.razorpayOrderId || `Pay #${r.paymentId}`}</td>
                        <td><span className="badge badge-neutral capitalize">{r.status}</span></td>
                        <td className="whitespace-nowrap text-xs text-slate-500">{formatDateTime(r.redeemedAt || r.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>

      <Modal
        isOpen={Boolean(refundTarget)}
        onClose={() => !refunding && setRefundTarget(null)}
        title={`Refund Payment #${refundTarget?.id || ""}`}
        size="sm"
      >
        <div className="space-y-4 text-sm">
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Marks payment <b>{refundTarget?.gatewayOrderId || refundTarget?.razorpayOrderId}</b> ({formatInr(refundTarget?.amountInr)}) as <b>refunded</b>, reverses unconsumed cycle subscription credits, and reverses any coupon redemption.
          </p>
          <textarea
            rows={2}
            value={refundReason}
            onChange={(e) => setRefundReason(e.target.value)}
            placeholder="Refund reason..."
            className="field w-full"
          />
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" disabled={refunding} onClick={() => setRefundTarget(null)} className="btn-secondary">Cancel</button>
            <button type="button" disabled={refunding} onClick={submitRefund} className="btn-danger">
              {refunding ? "Refunding..." : "Confirm Refund"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function ActivityTimelineTab({ userId, initialEvents = [] }) {
  const [category, setCategory] = useState("all");
  const [events, setEvents] = useState(initialEvents);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (category === "all") {
      setEvents(initialEvents);
      return;
    }
    setLoading(true);
    adminService
      .getAdminUserTimeline(userId, { category })
      .then((res) => setEvents(res.timeline || []))
      .catch(() => toast.error("Failed to filter timeline."))
      .finally(() => setLoading(false));
  }, [userId, category, initialEvents]);

  const catBadge = {
    account: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200",
    admin: "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300",
    payment: "bg-blue-50 text-[#2563EB] dark:bg-blue-500/15 dark:text-blue-300",
    subscription: "bg-purple-50 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300",
    coupon: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
    credit: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
    lead: "bg-cyan-50 text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-300",
  };

  return (
    <div className="data-card p-4 sm:p-5">
      <div className="mb-4 flex flex-col gap-2 border-b border-slate-100 pb-3 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h4 className="flex items-center gap-2 text-sm font-bold text-[#0B1528] dark:text-white">
            <Activity size={16} className="text-[#2563EB]" /> Chronological Activity Timeline
          </h4>
          <p className="text-xs text-slate-500">Verified events sourced directly from backend logs & ledgers.</p>
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {[
            ["all", "All"],
            ["admin", "Admin"],
            ["payment", "Payments"],
            ["subscription", "Subscriptions"],
            ["credit", "Credits"],
            ["lead", "Searches & Leads"],
            ["coupon", "Coupons"],
          ].map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              onClick={() => setCategory(k)}
              className={`shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                category === k
                  ? "bg-[#2563EB] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="empty-state !min-h-[8rem]">Loading timeline...</div>
      ) : events.length === 0 ? (
        <div className="empty-state !min-h-[8rem]">No recorded events match this category.</div>
      ) : (
        <ol className="relative ml-3 space-y-4 border-l-2 border-slate-200 pl-5 dark:border-slate-700">
          {events.map((ev) => (
            <li key={ev.id} className="relative">
              <span
                className={`absolute -left-[27px] top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full ring-4 ring-white dark:ring-slate-900 ${
                  ev.status === "failed"
                    ? "bg-red-500"
                    : ev.category === "payment" || ev.category === "subscription"
                      ? "bg-[#2563EB]"
                      : "bg-[#0B1528] dark:bg-slate-400"
                }`}
              />
              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`badge capitalize ${catBadge[ev.category] || "badge-neutral"}`}>
                      {ev.category}
                    </span>
                    <span className="text-xs font-bold text-[#0B1528] dark:text-white">{ev.title}</span>
                  </div>
                  <span className="text-[11px] text-slate-400">{formatDateTime(ev.timestamp)}</span>
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{ev.description}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
