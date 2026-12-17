import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  BookmarkCheck,
  CheckCircle2,
  Coins,
  Crown,
  Loader2,
  Search,
  ShieldCheck,
  Sparkles,
  Tag,
  Wallet,
  X,
} from "lucide-react";
import toast from "react-hot-toast";

import creditService from "../../services/creditService";
import useAuthStore from "../../store/authStore";

function formatDate(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "—";
  }
}

export default function SubscriptionPage() {
  const user = useAuthStore((s) => s.user);
  const [packages, setPackages] = useState([]);
  const [freePlan, setFreePlan] = useState(null);
  const [walletState, setWalletState] = useState(null);
  const [payments, setPayments] = useState([]);
  const [gatewayConfig, setGatewayConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processingPkgId, setProcessingPkgId] = useState(null);
  const [verifyingReturnOrder, setVerifyingReturnOrder] = useState(false);
  const [lastPurchaseNotice, setLastPurchaseNotice] = useState(null);
  const [expiredOrderNotice, setExpiredOrderNotice] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const verifiedReturnOrdersRef = useRef(new Set());

  const [couponInputs, setCouponInputs] = useState({});
  const [appliedCoupons, setAppliedCoupons] = useState({});
  const [couponErrors, setCouponErrors] = useState({});
  const [validatingPkgId, setValidatingPkgId] = useState(null);

  const loadData = async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    try {
      const [plansRes, walletRes, payRes] = await Promise.all([
        creditService.getPlans(),
        creditService.getWallet(),
        creditService.getPaymentHistory({ pageSize: 15 }),
      ]);
      const allPlans = plansRes.plans || [];
      setFreePlan(allPlans.find((p) => p.isDefaultFree) || null);
      setPackages(
        (plansRes.packages || allPlans.filter((p) => !p.isDefaultFree && p.purchaseType !== "subscription"))
      );
      setWalletState(walletRes);
      setPayments(payRes.payments || []);
      if (plansRes.paymentGateway) {
        setGatewayConfig(plansRes.paymentGateway);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load credit packages");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      creditService.getPlans(),
      creditService.getWallet(),
      creditService.getPaymentHistory({ pageSize: 15 }),
    ])
      .then(([plansRes, walletRes, payRes]) => {
        if (!active) return;
        const allPlans = plansRes.plans || [];
        setFreePlan(allPlans.find((p) => p.isDefaultFree) || null);
        setPackages(
          (plansRes.packages || allPlans.filter((p) => !p.isDefaultFree && p.purchaseType !== "subscription"))
        );
        setWalletState(walletRes);
        setPayments(payRes.payments || []);
        if (plansRes.paymentGateway) {
          setGatewayConfig(plansRes.paymentGateway);
        }
      })
      .catch((err) => {
        if (active) toast.error(err.response?.data?.message || "Failed to load credit packages");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const returnOrderId = (searchParams.get("order_id") || "").trim();
    if (!returnOrderId || verifiedReturnOrdersRef.current.has(returnOrderId)) {
      return;
    }
    verifiedReturnOrdersRef.current.add(returnOrderId);
    setVerifyingReturnOrder(true);
    creditService
      .verifyPayment({ orderId: returnOrderId, gateway: "cashfree" })
      .then(async (verifyRes) => {
        if (verifyRes?.paymentStatus === "successful") {
          setLastPurchaseNotice({
            packageName: verifyRes?.payment?.packageName || verifyRes?.payment?.planName || "Credit Package",
            searchCredits: verifyRes?.payment?.purchasedSearchCredits ?? 0,
            saveCredits: verifyRes?.payment?.purchasedSaveCredits ?? 0,
            newSearchBalance: verifyRes?.wallet?.searchCredits?.available,
            newSaveBalance: verifyRes?.wallet?.saveCredits?.available,
          });
          toast.success(verifyRes.message || "Payment verified and credits added to your wallet!");
        } else if (verifyRes?.paymentStatus === "pending") {
          toast(verifyRes.message || "Payment is awaiting bank confirmation. Refresh shortly.");
        }
        await loadData(false);
      })
      .catch((verifyErr) => {
        const errData = verifyErr.response?.data || {};
        const msg = errData.message || "Payment verification did not succeed. No credits were added.";
        const isExpired =
          Boolean(errData.expired) ||
          errData.payment?.gatewayStatus === "EXPIRED" ||
          /expired/i.test(msg);
        if (isExpired) {
          setExpiredOrderNotice({
            planId: errData.payment?.planId || null,
            packageName:
              errData.payment?.packageName || errData.payment?.planName || "Credit Package",
            orderId: errData.payment?.gatewayOrderId || returnOrderId,
            message: msg,
          });
        }
        toast.error(msg);
        loadData(false);
      })
      .finally(() => {
        setVerifyingReturnOrder(false);
        const next = new URLSearchParams(searchParams);
        next.delete("order_id");
        setSearchParams(next, { replace: true });
      });
  }, [searchParams, setSearchParams]);

  const handleApplyCoupon = async (pkg) => {
    const code = (couponInputs[pkg.id] || "").trim().toUpperCase();
    if (!code) {
      setCouponErrors((p) => ({ ...p, [pkg.id]: "Please enter a coupon code." }));
      return;
    }
    setValidatingPkgId(pkg.id);
    setCouponErrors((p) => ({ ...p, [pkg.id]: "" }));
    try {
      const res = await creditService.validateCoupon({ code, planId: pkg.id });
      setAppliedCoupons((p) => ({
        ...p,
        [pkg.id]: { coupon: res.coupon, pricing: res.pricing },
      }));
      setCouponInputs((p) => ({ ...p, [pkg.id]: res.pricing?.couponCode || code }));
      toast.success(res.message || `Coupon ${code} applied!`);
    } catch (err) {
      const msg = err.response?.data?.message || "Invalid or ineligible coupon code.";
      setCouponErrors((p) => ({ ...p, [pkg.id]: msg }));
      setAppliedCoupons((p) => {
        const copy = { ...p };
        delete copy[pkg.id];
        return copy;
      });
    } finally {
      setValidatingPkgId(null);
    }
  };

  const handleRemoveCoupon = (pkgId) => {
    setAppliedCoupons((p) => {
      const copy = { ...p };
      delete copy[pkgId];
      return copy;
    });
    setCouponInputs((p) => ({ ...p, [pkgId]: "" }));
    setCouponErrors((p) => ({ ...p, [pkgId]: "" }));
    toast("Coupon removed.");
  };

  const handleVerifiedSuccess = async (pkg, verifyRes) => {
    setAppliedCoupons((p) => {
      const copy = { ...p };
      delete copy[pkg.id];
      return copy;
    });
    setCouponInputs((p) => ({ ...p, [pkg.id]: "" }));
    setLastPurchaseNotice({
      packageName: pkg.name,
      searchCredits: pkg.searchCredits,
      saveCredits: pkg.saveCredits,
      newSearchBalance: verifyRes?.wallet?.searchCredits?.available,
      newSaveBalance: verifyRes?.wallet?.saveCredits?.available,
    });
    toast.success(verifyRes.message || "Payment verified and credits added to your wallet!");
    await loadData(false);
  };

  const launchRazorpayCheckout = async (pkg, order) => {
    const scriptLoaded = await creditService.loadRazorpayCheckoutScript();
    if (!scriptLoaded || !window.Razorpay) {
      toast.error("Unable to load Razorpay Checkout. Check your internet connection.");
      setProcessingPkgId(null);
      return;
    }

    let paymentHandled = false;
    const options = {
      key: order.keyId,
      amount: order.amount,
      currency: order.currency || "INR",
      name: "BizHynt",
      description: `${pkg.name} (${pkg.searchCredits} Search + ${pkg.saveCredits} Save Credits)`,
      order_id: order.orderId,
      prefill: {
        name: order.prefill?.name || user?.name || "",
        email: order.prefill?.email || user?.email || "",
      },
      theme: { color: "#2563EB" },
      modal: {
        ondismiss: async () => {
          if (!paymentHandled) {
            try {
              await creditService.removeCoupon({ orderId: order.orderId });
            } catch {
              // ignore
            }
          }
          setProcessingPkgId(null);
        },
      },
      handler: async (response) => {
        paymentHandled = true;
        try {
          const verifyRes = await creditService.verifyPayment({
            gateway: "razorpay",
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          });
          await handleVerifiedSuccess(pkg, verifyRes);
        } catch (verifyErr) {
          toast.error(
            verifyErr.response?.data?.message || "Payment verification failed. No credits were added."
          );
        } finally {
          setProcessingPkgId(null);
        }
      },
    };

    const rzp = new window.Razorpay(options);
    rzp.on("payment.failed", async (failResp) => {
      paymentHandled = true;
      const errInfo = failResp?.error || {};
      try {
        await creditService.reportPaymentFailure({
          gateway: "razorpay",
          razorpay_order_id: order.orderId,
          razorpay_payment_id: errInfo.metadata?.payment_id || "",
          reason: errInfo.description || errInfo.reason || "Payment failed",
        });
      } catch {
        // ignore
      }
      toast.error(errInfo.description || "Payment failed. No credits were added.");
      setProcessingPkgId(null);
      loadData(false);
    });

    rzp.open();
  };

  const launchCashfreeCheckout = async (pkg, order) => {
    const scriptLoaded = await creditService.loadCashfreeCheckoutScript();
    if (!scriptLoaded || !window.Cashfree) {
      toast.error("Unable to load Cashfree Checkout SDK. Check your internet connection.");
      setProcessingPkgId(null);
      return;
    }

    const cashfree = window.Cashfree({
      mode: order.cashfreeMode === "production" ? "production" : "sandbox",
    });

    let result = null;
    try {
      result = await cashfree.checkout({
        paymentSessionId: order.paymentSessionId,
        redirectTarget: "_modal",
      });

      const verifyRes = await creditService.verifyPayment({
        gateway: "cashfree",
        orderId: order.orderId,
      });

      if (verifyRes?.paymentStatus === "successful") {
        await handleVerifiedSuccess(pkg, verifyRes);
        return;
      }

      if (verifyRes?.paymentStatus === "pending") {
        if (result?.error) {
          await creditService.reportPaymentFailure({
            gateway: "cashfree",
            orderId: order.orderId,
            status: "cancelled",
            reason: result.error.message || "Checkout closed before payment completion.",
          });
          toast("Checkout cancelled. No credits were charged.");
        } else {
          toast(verifyRes.message || "Payment is pending confirmation. Your wallet will update once settled.");
        }
        await loadData(false);
      }
    } catch (verifyErr) {
      const errData = verifyErr.response?.data || {};
      const statusMsg =
        errData.message ||
        result?.error?.message ||
        verifyErr.message ||
        "Payment was not completed. No credits were added.";
      const isExpired =
        Boolean(errData.expired) ||
        errData.payment?.gatewayStatus === "EXPIRED" ||
        /expired/i.test(statusMsg);
      if (isExpired) {
        setExpiredOrderNotice({
          planId: pkg.id,
          packageName: pkg.name,
          orderId: order.orderId,
          message:
            errData.message ||
            "This payment session expired after 60 minutes. Create a fresh order to complete checkout.",
        });
      }
      toast.error(statusMsg);
      await loadData(false);
    } finally {
      setProcessingPkgId(null);
    }
  };

  const handlePurchase = async (pkg) => {
    if (processingPkgId) return;
    setExpiredOrderNotice(null);
    setProcessingPkgId(pkg.id);
    const applied = appliedCoupons[pkg.id];
    const couponCode = applied?.pricing?.couponCode || undefined;

    try {
      const order = await creditService.createPaymentOrder({
        planId: pkg.id,
        ...(couponCode ? { couponCode } : {}),
      });

      const resolvedGateway = order.gateway || gatewayConfig?.activeGateway || "cashfree";
      if (resolvedGateway === "razorpay") {
        await launchRazorpayCheckout(pkg, order);
      } else {
        await launchCashfreeCheckout(pkg, order);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to initiate purchase");
      setProcessingPkgId(null);
    }
  };

  const wallet = walletState?.wallet;
  const legacySub = walletState?.subscription;
  const purchaseSummary = walletState?.purchaseSummary || {};
  const activeGatewayLabel =
    (gatewayConfig?.activeGateway || "cashfree") === "razorpay" ? "Razorpay" : "Cashfree";

  return (
    <div className="page-shell w-full min-w-0">
      <div className="page-header">
        <div>
          <div className="eyebrow">Pay-As-You-Go Credits</div>
          <h1 className="page-title">Buy Credits</h1>
          <p className="page-description">
            Top up your Search Credits and Save Credits anytime with {activeGatewayLabel}. Purchased credits stack cleanly in your wallet.
          </p>
        </div>

        <Link to="/admin/credits" className="btn-secondary w-full sm:w-auto">
          <Wallet size={15} />
          Credit Wallet & History
        </Link>
      </div>

      {verifyingReturnOrder && (
        <div className="flex items-center gap-2 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs font-semibold text-[#0B1528] dark:border-blue-800/60 dark:bg-blue-950/30 dark:text-blue-100">
          <Loader2 size={16} className="animate-spin text-[#2563EB]" />
          Verifying your payment status securely with {activeGatewayLabel}...
        </div>
      )}

      {/* Mandatory Pay-As-You-Go Value Proposition Banner */}
      <div className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50/80 px-4 py-3.5 text-xs font-medium text-[#0B1528] dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-100">
        <Coins size={18} className="mt-0.5 shrink-0 text-[#2563EB]" />
        <div className="space-y-0.5">
          <p className="font-bold">
            One-time payment. No monthly subscription. Credits remain available until used.
          </p>
          <p className="text-slate-600 dark:text-slate-300">
            1 Search Credit = 1 intentional search query · 1 Save Credit = 1 unique saved lead. Free starter tier ({freePlan?.searchCredits ?? 5} Search / {freePlan?.saveCredits ?? 15} Save) never requires a purchase.
          </p>
        </div>
      </div>

      {/* Purchase Success Banner */}
      {lastPurchaseNotice && (
        <div className="flex flex-col justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-600" />
            <div>
              <p className="font-bold">
                {lastPurchaseNotice.packageName} added (+{lastPurchaseNotice.searchCredits} Search Credits, +{lastPurchaseNotice.saveCredits} Save Credits)
              </p>
              <p className="mt-0.5">
                Updated Wallet: <b>{lastPurchaseNotice.newSearchBalance}</b> Search Credits ·{" "}
                <b>{lastPurchaseNotice.newSaveBalance}</b> Save Credits.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setLastPurchaseNotice(null)}
            className="btn-secondary !min-h-[30px] !px-2.5 text-xs self-end sm:self-center"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Expired Order Recovery Banner */}
      {expiredOrderNotice && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5">
            <AlertCircle size={18} className="mt-0.5 shrink-0 text-amber-600" />
            <div>
              <p className="font-bold">
                Checkout session expired ({expiredOrderNotice.packageName})
              </p>
              <p className="mt-0.5">{expiredOrderNotice.message}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 self-end sm:self-center">
            {packages.some((p) => p.id === expiredOrderNotice.planId) && (
              <button
                type="button"
                disabled={Boolean(processingPkgId)}
                onClick={() => {
                  const targetPkg = packages.find((p) => p.id === expiredOrderNotice.planId);
                  if (targetPkg) handlePurchase(targetPkg);
                }}
                className="btn-primary !min-h-[32px] !bg-[#2563EB] !px-3 text-xs hover:!bg-[#1d4ed8]"
              >
                Create Fresh Order
              </button>
            )}
            <button
              type="button"
              onClick={() => setExpiredOrderNotice(null)}
              className="btn-secondary !min-h-[32px] !px-2.5 text-xs"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Current Wallet & Purchase Summary */}
      {wallet && (
        <section className="data-card border-l-4 border-l-[#2563EB] p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Search Credits Remaining
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-2xl font-extrabold text-[#2563EB]">
                <Search size={18} /> {wallet.searchCredits?.available ?? 0}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {wallet.searchCredits?.consumed ?? 0} consumed
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Save Credits Remaining
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
                <BookmarkCheck size={18} /> {wallet.saveCredits?.available ?? 0}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {wallet.saveCredits?.consumed ?? 0} consumed
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Total Credits Purchased
              </p>
              <p className="mt-1 text-lg font-bold text-[#0B1528] dark:text-white">
                {purchaseSummary.purchasedSearchCredits ?? 0} Search · {purchaseSummary.purchasedSaveCredits ?? 0} Save
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {purchaseSummary.totalPurchases ?? 0} verified purchase(s)
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Account Status
              </p>
              <p className="mt-1 text-sm font-bold text-[#0B1528] dark:text-white">
                {legacySub ? `Legacy ${legacySub.planName}` : "Pay-As-You-Go (No Expiry)"}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {legacySub
                  ? `Legacy cycle valid until ${formatDate(legacySub.endsAt)}`
                  : `Total spent: ₹${Number(purchaseSummary.totalSpentInr || 0).toFixed(0)}`}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Credit Packages Pricing Cards */}
      {loading ? (
        <div className="data-card flex min-h-[14rem] items-center justify-center gap-2 text-sm text-slate-500">
          <Loader2 size={18} className="animate-spin text-[#2563EB]" />
          Loading credit packages...
        </div>
      ) : packages.length === 0 ? (
        <div className="data-card empty-state">
          No credit packages are currently enabled. Contact your administrator.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {packages.map((pkg) => {
            const features = Array.isArray(pkg.metadata?.features) ? pkg.metadata.features : [];
            const isPopular = Boolean(pkg.metadata?.badge);
            const isBusy = processingPkgId === pkg.id;
            const applied = appliedCoupons[pkg.id];
            const appliedPricing = applied?.pricing || null;
            const couponError = couponErrors[pkg.id] || "";
            const displayPayable = appliedPricing
              ? Number(appliedPricing.finalAmountInr).toFixed(2)
              : Number(pkg.priceInr).toFixed(0);

            return (
              <article
                key={pkg.id}
                className={`data-card relative flex flex-col justify-between p-5 sm:p-6 transition ${
                  isPopular
                    ? "border-2 border-[#2563EB] shadow-md"
                    : "border border-slate-200 dark:border-slate-800"
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-bold text-[#0B1528] dark:text-white sm:text-xl">
                          {pkg.name}
                        </h2>
                        {pkg.metadata?.badge && (
                          <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-[#2563EB] dark:bg-blue-500/15 dark:text-blue-300">
                            {pkg.metadata.badge}
                          </span>
                        )}
                      </div>
                      {pkg.description && (
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          {pkg.description}
                        </p>
                      )}
                    </div>
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB] dark:bg-blue-500/15 dark:text-blue-400">
                      <Crown size={19} />
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-baseline gap-1.5">
                    <span className="text-3xl font-extrabold text-[#0B1528] dark:text-white">
                      ₹{Number(pkg.priceInr).toFixed(0)}
                    </span>
                    <span className="text-xs font-medium text-slate-500">
                      · One-time payment · Never expires
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-slate-100 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-400">
                        Search Credits
                      </p>
                      <p className="mt-0.5 text-xl font-extrabold text-[#2563EB]">
                        +{pkg.searchCredits}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-400">
                        Save Credits
                      </p>
                      <p className="mt-0.5 text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
                        +{pkg.saveCredits}
                      </p>
                    </div>
                  </div>

                  {features.length > 0 && (
                    <ul className="mt-4 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                      {features.map((feat, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-[#2563EB]" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {/* Apply Coupon */}
                  <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
                    <label className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <Tag size={12} className="text-[#2563EB]" />
                      Apply Coupon Code
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        value={couponInputs[pkg.id] || ""}
                        disabled={Boolean(appliedPricing) || validatingPkgId === pkg.id}
                        onChange={(e) => {
                          const val = e.target.value.toUpperCase();
                          setCouponInputs((p) => ({ ...p, [pkg.id]: val }));
                          setCouponErrors((p) => ({ ...p, [pkg.id]: "" }));
                        }}
                        placeholder="e.g. BIZHYNT20"
                        className="field min-w-0 flex-1 font-mono uppercase"
                      />
                      {appliedPricing ? (
                        <button
                          type="button"
                          onClick={() => handleRemoveCoupon(pkg.id)}
                          className="btn-secondary !min-h-[2.4rem] shrink-0 text-xs text-red-600"
                        >
                          <X size={14} /> Remove
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={validatingPkgId === pkg.id}
                          onClick={() => handleApplyCoupon(pkg)}
                          className="btn-secondary !min-h-[2.4rem] shrink-0 text-xs font-semibold text-[#2563EB]"
                        >
                          {validatingPkgId === pkg.id ? "Applying..." : "Apply"}
                        </button>
                      )}
                    </div>

                    {couponError && (
                      <p className="mt-2 text-xs font-medium text-red-600 dark:text-red-400">
                        {couponError}
                      </p>
                    )}

                    {appliedPricing && (
                      <div className="mt-3 space-y-1 border-t border-slate-200 pt-2.5 text-xs dark:border-slate-800">
                        <div className="flex justify-between text-slate-500">
                          <span>Original Price</span>
                          <span>₹{Number(appliedPricing.originalAmountInr).toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between font-medium text-emerald-600 dark:text-emerald-400">
                          <span>
                            Coupon ({appliedPricing.couponCode} ·{" "}
                            {appliedPricing.discountType === "percentage"
                              ? `${appliedPricing.discountValue}%`
                              : `₹${appliedPricing.discountValue}`}
                            )
                          </span>
                          <span>- ₹{Number(appliedPricing.discountAmountInr).toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between border-t border-slate-200 pt-1 text-sm font-bold text-[#0B1528] dark:border-slate-800 dark:text-white">
                          <span>Final Payable</span>
                          <span className="text-[#2563EB]">
                            ₹{Number(appliedPricing.finalAmountInr).toFixed(2)}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <button
                    type="button"
                    disabled={Boolean(processingPkgId)}
                    onClick={() => handlePurchase(pkg)}
                    className="btn-primary w-full !bg-[#2563EB] hover:!bg-[#1d4ed8]"
                  >
                    {isBusy ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        Opening {activeGatewayLabel} Checkout...
                      </>
                    ) : (
                      <>
                        <Sparkles size={16} />
                        Purchase Credits · ₹{displayPayable}
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Security Note */}
      <div className="flex items-start gap-2.5 rounded-xl border border-blue-100 bg-blue-50/60 px-4 py-3 text-xs text-slate-700 dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-slate-300">
        <ShieldCheck size={16} className="mt-0.5 shrink-0 text-[#2563EB]" />
        <span>
          One-time payment in INR via {activeGatewayLabel}. Checkout sessions expire after 60 minutes; credits are added only after verified backend payment confirmation and never expire.
        </span>
      </div>

      {/* Purchase & Payment History */}
      <section className="data-card">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5 dark:border-slate-800 sm:px-5">
          <h3 className="text-sm font-bold text-[#0B1528] dark:text-white">
            Credit Purchase & Payment History
          </h3>
          <Link to="/admin/credits" className="text-xs font-semibold text-[#2563EB] hover:underline">
            View Full Wallet
          </Link>
        </div>

        {payments.length === 0 ? (
          <div className="empty-state !min-h-[8rem]">No credit purchases recorded yet.</div>
        ) : (
          <>
            {/* Mobile Stacked Cards */}
            <div className="divide-y divide-slate-100 dark:divide-slate-800 md:hidden">
              {payments.map((p) => (
                <div key={p.id} className="space-y-1.5 p-4 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#0B1528] dark:text-white">
                      {p.packageName || p.planName || p.planCode}
                    </span>
                    <span
                      className={`badge capitalize ${
                        p.status === "successful"
                          ? "bg-emerald-50 text-emerald-700"
                          : p.status === "failed"
                            ? "bg-red-50 text-red-700"
                            : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {p.gatewayStatus === "EXPIRED" ? "expired" : p.status}
                    </span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300">
                    +{p.purchasedSearchCredits ?? 0} Search · +{p.purchasedSaveCredits ?? 0} Save ·{" "}
                    <b>₹{Number(p.amountInr || 0).toFixed(2)}</b>
                  </p>
                  {p.couponCode && (
                    <p className="font-mono text-[11px] text-emerald-700">
                      Coupon {p.couponCode} (-₹{Number(p.discountAmountInr || 0).toFixed(2)})
                    </p>
                  )}
                  <p className="break-all font-mono text-[11px] text-slate-400">
                    {(p.gateway || "cashfree").toUpperCase()} · {p.gatewayOrderId || p.razorpayOrderId} · {formatDate(p.paidAt || p.createdAt)}
                  </p>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block">
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Package</th>
                      <th>Credits</th>
                      <th>Coupon</th>
                      <th>Order ID</th>
                      <th className="text-right">Paid</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map((p) => (
                      <tr key={p.id}>
                        <td className="whitespace-nowrap text-xs text-slate-500">
                          {formatDate(p.paidAt || p.createdAt)}
                        </td>
                        <td className="text-xs font-semibold">
                          {p.packageName || p.planName || p.planCode}
                        </td>
                        <td className="text-xs text-slate-600 dark:text-slate-300">
                          +{p.purchasedSearchCredits ?? 0} Search · +{p.purchasedSaveCredits ?? 0} Save
                        </td>
                        <td className="text-xs">
                          {p.couponCode ? (
                            <span className="inline-flex rounded-full bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                              {p.couponCode} (-₹{Number(p.discountAmountInr || 0).toFixed(2)})
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="font-mono text-xs text-slate-600 dark:text-slate-300">
                          <div>{p.gatewayOrderId || p.razorpayOrderId}</div>
                          <span className="inline-flex rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            {p.gateway || (p.razorpayOrderId ? "razorpay" : "cashfree")}
                          </span>
                        </td>
                        <td className="text-right text-xs font-bold">
                          ₹{Number(p.amountInr || 0).toFixed(2)}
                        </td>
                        <td>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ${
                              p.status === "successful"
                                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                                : p.status === "failed"
                                  ? "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300"
                                  : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                            }`}
                          >
                            {p.status === "failed" && <AlertCircle size={11} />}
                            {p.gatewayStatus === "EXPIRED" ? "expired" : p.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
