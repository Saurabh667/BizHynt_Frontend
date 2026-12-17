import api from "./api";

const getWallet = async () => {
  const response = await api.get("/credits/wallet");
  return response.data;
};

const getTransactions = async (params = {}) => {
  const response = await api.get("/credits/transactions", { params });
  return response.data;
};

const getPlans = async () => {
  const response = await api.get("/subscriptions/plans");
  return response.data;
};

const getCurrentSubscription = async () => {
  const response = await api.get("/subscriptions/current");
  return response.data;
};

const cancelSubscription = async () => {
  const response = await api.post("/subscriptions/cancel");
  return response.data;
};

const getGatewayConfig = async () => {
  const response = await api.get("/payments/gateway-config");
  return response.data;
};

const createPaymentOrder = async (payload) => {
  const response = await api.post("/payments/create-order", payload);
  return response.data;
};

const verifyPayment = async (payload) => {
  const response = await api.post("/payments/verify", payload);
  return response.data;
};

const reportPaymentFailure = async (payload) => {
  const response = await api.post("/payments/failure", payload);
  return response.data;
};

const getPaymentHistory = async (params = {}) => {
  const response = await api.get("/payments/history", { params });
  return response.data;
};

const validateCoupon = async (payload) => {
  const response = await api.post("/coupons/validate", payload);
  return response.data;
};

const removeCoupon = async (payload = {}) => {
  const response = await api.post("/coupons/remove", payload);
  return response.data;
};

const getMyCouponRedemptions = async (params = {}) => {
  const response = await api.get("/coupons/my-redemptions", { params });
  return response.data;
};

let cashfreeScriptPromise = null;

const loadCashfreeCheckoutScript = () => {
  if (typeof window === "undefined") {
    return Promise.resolve(false);
  }
  if (window.Cashfree) {
    return Promise.resolve(true);
  }
  if (cashfreeScriptPromise) {
    return cashfreeScriptPromise;
  }
  cashfreeScriptPromise = new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://sdk.cashfree.com/js/v3/cashfree.js";
    script.async = true;
    script.onload = () => resolve(Boolean(window.Cashfree));
    script.onerror = () => {
      cashfreeScriptPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });
  return cashfreeScriptPromise;
};

let razorpayScriptPromise = null;

const loadRazorpayCheckoutScript = () => {
  if (typeof window === "undefined") {
    return Promise.resolve(false);
  }
  if (window.Razorpay) {
    return Promise.resolve(true);
  }
  if (razorpayScriptPromise) {
    return razorpayScriptPromise;
  }
  razorpayScriptPromise = new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => {
      razorpayScriptPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });
  return razorpayScriptPromise;
};

const creditService = {
  getWallet,
  getTransactions,
  getPlans,
  getCurrentSubscription,
  cancelSubscription,
  getGatewayConfig,
  createPaymentOrder,
  verifyPayment,
  reportPaymentFailure,
  getPaymentHistory,
  validateCoupon,
  removeCoupon,
  getMyCouponRedemptions,
  loadCashfreeCheckoutScript,
  loadRazorpayCheckoutScript,
};

export default creditService;
