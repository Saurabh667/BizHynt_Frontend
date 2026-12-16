import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  Activity,
  ArrowLeft,
  BookmarkCheck,
  CalendarDays,
  CheckCircle2,
  Coins,
  CreditCard,
  Crown,
  IndianRupee,
  KeyRound,
  Mail,
  Phone,
  Search,
  ShieldAlert,
  ShieldCheck,
  Target,
  TrendingUp,
  User,
  Wallet,
} from "lucide-react";
import toast from "react-hot-toast";

import adminService from "../../services/adminService";
import useAuthStore from "../../store/authStore";
import StatCard from "../common/StatCard";
import {
  AccountStatusModal,
  ManageCreditsModal,
  ManageSubscriptionModal,
} from "./UserAdminActionsModals";
import {
  ActivityTimelineTab,
  CreditBreakdownCard,
  CreditWalletTab,
  formatDateTime,
  formatInr,
  LeadActivityTab,
  PaymentsCouponsTab,
  SubscriptionTab,
} from "./User360TabPanels";

const TABS = [
  { id: "overview", label: "Overview", icon: User },
  { id: "subscription", label: "Subscription", icon: Crown },
  { id: "credits", label: "Credit Wallet", icon: Wallet },
  { id: "leads", label: "Lead Activity", icon: Target },
  { id: "payments", label: "Payments & Coupons", icon: CreditCard },
  { id: "timeline", label: "Timeline", icon: Activity },
];

function SuperAdminCompanyDetail() {
  const { companyId } = useParams();
  const navigate = useNavigate();
  const me = useAuthStore((s) => s.user);
  const isSuperAdmin = me?.role === "super_admin";

  const [activeTab, setActiveTab] = useState("overview");
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState(null);

  // Legacy admin fallback state (non-super_admin admin users)
  const [legacyUser, setLegacyUser] = useState(null);
  const [legacyStats, setLegacyStats] = useState(null);

  // Admin Action Modals
  const [creditsModalOpen, setCreditsModalOpen] = useState(false);
  const [subModalOpen, setSubModalOpen] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      if (isSuperAdmin) {
        const res = await adminService.getAdminUserOverview(companyId);
        setOverview(res);
      } else {
        const res = await adminService.getUserProfile(companyId);
        setLegacyUser(res.company);
        setLegacyStats(res.stats);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load user details");
      navigate("/admin/users");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setActiveTab("overview");
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyId, isSuperAdmin]);

  if (loading) {
    return (
      <div className="page-shell">
        <div className="data-card empty-state">Loading User 360° profile...</div>
      </div>
    );
  }

  // Non-super-admin basic fallback view
  if (!isSuperAdmin) {
    if (!legacyUser) return null;
    return (
      <div className="page-shell">
        <button
          onClick={() => navigate("/admin/users")}
          className="flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
        >
          <ArrowLeft size={16} /> Back to Users
        </button>
        <div className="data-card p-5">
          <h1 className="text-xl font-bold">{legacyUser.name}</h1>
          <p className="text-sm text-slate-500">{legacyUser.email}</p>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard title="Assigned Leads" value={legacyStats?.total ?? 0} icon={Target} />
            <StatCard title="Won" value={legacyStats?.won ?? 0} icon={TrendingUp} />
            <StatCard title="Uploaded" value={legacyStats?.uploaded ?? 0} icon={User} />
          </div>
        </div>
      </div>
    );
  }

  if (!overview?.user) return null;

  const u = overview.user;
  const subSum = overview.subscriptionSummary || {};
  const wallet = overview.creditWallet || {};
  const leadStats = overview.leadActivity?.stats || {};
  const paySum = overview.paymentSummary || {};
  const timeline = overview.activityTimeline || [];

  const searchBal = wallet.searchCredits?.available ?? 0;
  const searchAlloc = wallet.searchCredits?.allocated ?? 0;
  const saveBal = wallet.saveCredits?.available ?? 0;
  const saveAlloc = wallet.saveCredits?.allocated ?? 0;

  return (
    <div className="page-shell">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => navigate("/admin/users")}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-[#0B1528] dark:hover:text-white"
        >
          <ArrowLeft size={16} /> Back to Users
        </button>
        <span className="text-xs font-medium text-slate-400">User ID #{u.id}</span>
      </div>

      {/* User 360 Hero Header */}
      <div className="data-card p-4 sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
          <div className="flex min-w-0 items-start gap-3.5 sm:gap-4">
            {u.profilePicture ? (
              <img
                src={u.profilePicture}
                alt={u.name}
                className="h-14 w-14 shrink-0 rounded-2xl object-cover"
              />
            ) : (
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#0B1528] text-xl font-bold text-white dark:bg-[#2563EB]">
                {u.name?.charAt(0)?.toUpperCase() || "?"}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-xl font-bold text-[#0B1528] dark:text-white sm:text-2xl">
                  {u.name}
                </h1>
                <span
                  className={`badge ${
                    u.isActive
                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                      : "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300"
                  }`}
                >
                  {u.isActive ? "Active Account" : "Suspended"}
                </span>
                <span className="badge bg-blue-50 text-[#2563EB] dark:bg-blue-500/15 dark:text-blue-300">
                  {subSum.stateLabel || "Free Plan"}
                </span>
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                <span className="flex items-center gap-1.5 truncate">
                  <Mail size={13} /> {u.email}
                </span>
                <span className="flex items-center gap-1.5">
                  <KeyRound size={13} /> {u.authMethodLabel}
                </span>
                <span className="flex items-center gap-1.5">
                  <CalendarDays size={13} /> Joined {formatDateTime(u.createdAt)} ({u.daysSinceRegistration ?? 0}d ago)
                </span>
              </div>
            </div>
          </div>

          {/* Admin Quick Actions */}
          <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap lg:shrink-0">
            <button
              type="button"
              onClick={() => setCreditsModalOpen(true)}
              className="btn-primary !bg-[#2563EB] hover:!bg-blue-700"
            >
              <Coins size={15} /> Adjust Credits
            </button>
            <button
              type="button"
              onClick={() => setSubModalOpen(true)}
              className="btn-secondary"
            >
              <Crown size={15} /> Manage Subscription
            </button>
            <button
              type="button"
              onClick={() => setAccountModalOpen(true)}
              className={`btn-secondary ${u.isActive ? "!text-red-600" : "!text-emerald-700"}`}
            >
              {u.isActive ? <ShieldAlert size={15} /> : <ShieldCheck size={15} />}
              {u.isActive ? "Suspend Account" : "Activate Account"}
            </button>
          </div>
        </div>
      </div>

      {/* Scrollable Navigation Tabs */}
      <div className="flex w-full max-w-full gap-1.5 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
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

      {/* TAB 1: OVERVIEW */}
      {activeTab === "overview" && (
        <div className="space-y-4">
          {/* Quick Account Summary KPIs */}
          <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 sm:grid-cols-3 xl:grid-cols-6">
            <StatCard
              title="Search Credits"
              value={`${searchBal} / ${searchAlloc}`}
              description={`${wallet.searchCredits?.consumed ?? 0} consumed`}
              icon={Search}
              onClick={() => setActiveTab("credits")}
            />
            <StatCard
              title="Save Credits"
              value={`${saveBal} / ${saveAlloc}`}
              description={`${wallet.saveCredits?.consumed ?? 0} consumed`}
              icon={BookmarkCheck}
              onClick={() => setActiveTab("credits")}
            />
            <StatCard
              title="Saved Leads"
              value={leadStats.totalLeadsSaved ?? 0}
              description={`${leadStats.wonLeads ?? 0} won · ${leadStats.conversionRate ?? 0}% rate`}
              icon={Target}
              onClick={() => setActiveTab("leads")}
            />
            <StatCard
              title="Total Searches"
              value={leadStats.totalSearchesPerformed ?? 0}
              description={`${leadStats.totalLeadsDiscovered ?? 0} discovered`}
              icon={TrendingUp}
              onClick={() => setActiveTab("leads")}
            />
            <StatCard
              title="Total Revenue"
              value={formatInr(paySum.totalRevenueInr)}
              description={`${paySum.successfulCount ?? 0} successful payments`}
              icon={IndianRupee}
              onClick={() => setActiveTab("payments")}
            />
            <StatCard
              title="Coupons Used"
              value={overview.couponHistory?.length ?? 0}
              description={`Saved ${formatInr(paySum.totalDiscountSavedInr)}`}
              icon={CreditCard}
              onClick={() => setActiveTab("payments")}
            />
          </div>

          {/* Account Information Grid */}
          <div className="data-card p-4 sm:p-5">
            <h3 className="mb-3 text-sm font-bold text-[#0B1528] dark:text-white">
              Account Profile & Authentication
            </h3>
            <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
              {[
                ["Full Name", u.name],
                ["Email", u.email],
                ["Phone Number", u.phone || "Not collected"],
                ["User ID", `#${u.id}`],
                ["Role", u.role?.replace("_", " ")],
                ["Registration Date", formatDateTime(u.createdAt)],
                ["Last Login", u.lastLoginAt ? formatDateTime(u.lastLoginAt) : "Not tracked"],
                ["Days Since Registration", `${u.daysSinceRegistration ?? 0} day(s)`],
                ["Account Status", u.isActive ? "Active" : "Suspended"],
                ["Email Verification", u.emailVerificationLabel || "Not separately verified"],
                ["Authentication Method", u.authMethodLabel],
                ["Profile Picture", u.profilePicture ? "Set" : "Initials Avatar"],
              ].map(([label, val]) => (
                <div
                  key={label}
                  className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                    {label}
                  </p>
                  <p className="mt-1 break-words font-semibold capitalize text-[#0B1528] dark:text-slate-100">
                    {val}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Wallet Progress Bars Snapshot */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <CreditBreakdownCard
              title="Search Credits"
              icon={Search}
              color="#2563EB"
              data={wallet.searchCredits}
            />
            <CreditBreakdownCard
              title="Save Credits"
              icon={BookmarkCheck}
              color="#0B1528"
              data={wallet.saveCredits}
            />
          </div>

          {/* Latest 5 Events Preview */}
          <div className="data-card p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#0B1528] dark:text-white">Recent Activity</h3>
              <button
                type="button"
                onClick={() => setActiveTab("timeline")}
                className="text-xs font-semibold text-[#2563EB] hover:underline"
              >
                Full Timeline →
              </button>
            </div>
            {timeline.length === 0 ? (
              <p className="text-xs text-slate-500">No recorded activity yet.</p>
            ) : (
              <div className="space-y-2">
                {timeline.slice(0, 5).map((ev) => (
                  <div
                    key={ev.id}
                    className="flex flex-col justify-between gap-1 rounded-xl border border-slate-100 px-3 py-2.5 text-xs dark:border-slate-800 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-[#0B1528] dark:text-white">{ev.title}</span>
                      <span className="ml-2 text-slate-500">{ev.description}</span>
                    </div>
                    <span className="shrink-0 text-[11px] text-slate-400">{formatDateTime(ev.timestamp)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === "subscription" && (
        <SubscriptionTab summary={subSum} onOpenManage={() => setSubModalOpen(true)} />
      )}

      {activeTab === "credits" && (
        <CreditWalletTab userId={u.id} wallet={wallet} onOpenAdjust={() => setCreditsModalOpen(true)} />
      )}

      {activeTab === "leads" && <LeadActivityTab userId={u.id} stats={leadStats} />}

      {activeTab === "payments" && (
        <PaymentsCouponsTab
          userId={u.id}
          paymentSummary={paySum}
          couponHistory={overview.couponHistory || []}
          onReloadOverview={loadData}
        />
      )}

      {activeTab === "timeline" && (
        <ActivityTimelineTab userId={u.id} initialEvents={timeline} />
      )}

      {/* Action Modals */}
      <ManageCreditsModal
        isOpen={creditsModalOpen}
        onClose={() => setCreditsModalOpen(false)}
        user={u}
        searchBalance={searchBal}
        saveBalance={saveBal}
        onSuccess={loadData}
      />

      <ManageSubscriptionModal
        isOpen={subModalOpen}
        onClose={() => setSubModalOpen(false)}
        user={u}
        subscriptionSummary={subSum}
        paidPlans={subSum.availablePaidPlans || []}
        onSuccess={loadData}
      />

      <AccountStatusModal
        isOpen={accountModalOpen}
        onClose={() => setAccountModalOpen(false)}
        user={u}
        onSuccess={loadData}
      />
    </div>
  );
}

export default SuperAdminCompanyDetail;
