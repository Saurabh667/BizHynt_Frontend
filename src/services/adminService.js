import api from "./api";

// All calls here hit /api/admin/*, which is locked to the super_admin
// role on the backend (see backend/middleware/authMiddleware.js).

const getOverview = async () => {
  const response = await api.get("/admin/overview");
  return response.data;
};

const getCompanies = async (params = {}) => {
  const response = await api.get("/admin/companies", { params });
  return response.data;
};

const getCompanyProfile = async (companyId) => {
  const response = await api.get(`/admin/companies/${companyId}`);
  return response.data;
};

const getCompanyLeads = async (companyId, params = {}) => {
  const response = await api.get(`/admin/companies/${companyId}/leads`, { params });
  return response.data;
};

const getCompanyLeadDetail = async (companyId, leadId) => {
  const response = await api.get(`/admin/companies/${companyId}/leads/${leadId}`);
  return response.data;
};

const getAllLeads = async (params = {}) => {
  const response = await api.get("/admin/leads", { params });
  return response.data;
};

const getAuditLogs=async(params={})=>(await api.get("/admin/audit-logs",{params})).data;

const getLeadLimits = async (params = {}) => {
  const response = await api.get("/admin/lead-limits", { params });
  return response.data;
};

const getUserLeadLimit = async (userId) => {
  const response = await api.get(`/admin/lead-limits/${userId}`);
  return response.data;
};

const updateUserLeadLimit = async (userId, weeklyLimit) => {
  const response = await api.patch(`/admin/lead-limits/${userId}`, { weeklyLimit });
  return response.data;
};

const getDefaultLeadLimit = async () => {
  const response = await api.get("/admin/lead-limits/default");
  return response.data;
};

const updateDefaultLeadLimit = async (defaultWeeklyLimit) => {
  const response = await api.patch("/admin/lead-limits/default", { defaultWeeklyLimit });
  return response.data;
};

const getLeadUsageStats = async () => {
  const response = await api.get("/admin/lead-usage");
  return response.data;
};

const getCreditConfig = async () => {
  const response = await api.get("/admin/credits/config");
  return response.data;
};

const updateCreditConfig = async (payload) => {
  const response = await api.patch("/admin/credits/config", payload);
  return response.data;
};

const getAdminPlans = async () => {
  const response = await api.get("/admin/credits/plans");
  return response.data;
};

const updateAdminPlan = async (planId, payload) => {
  const response = await api.patch(`/admin/credits/plans/${planId}`, payload);
  return response.data;
};

const createAdminPlan = async (payload) => {
  const response = await api.post("/admin/credits/plans", payload);
  return response.data;
};

const deleteAdminPlan = async (planId) => {
  const response = await api.delete(`/admin/credits/plans/${planId}`);
  return response.data;
};

const getAdminUserCredits = async (params = {}) => {
  const response = await api.get("/admin/credits/users", { params });
  return response.data;
};

const getAdminUserCreditDetail = async (userId) => {
  const response = await api.get(`/admin/credits/users/${userId}`);
  return response.data;
};

const adjustUserCredits = async (userId, payload) => {
  const response = await api.post(`/admin/credits/users/${userId}/adjust`, payload);
  return response.data;
};

const getAdminSubscriptions = async (params = {}) => {
  const response = await api.get("/admin/subscriptions", { params });
  return response.data;
};

const getPaymentGatewayConfig = async () => {
  const response = await api.get("/admin/payments/gateway");
  return response.data;
};

const updatePaymentGatewayConfig = async (payload) => {
  const response = await api.patch("/admin/payments/gateway", payload);
  return response.data;
};

const getAdminPayments = async (params = {}) => {
  const response = await api.get("/admin/payments", { params });
  return response.data;
};

const refundAdminPayment = async (paymentId, reason) => {
  const response = await api.post(`/admin/payments/${paymentId}/refund`, { reason });
  return response.data;
};

const getAdminCoupons = async (params = {}) => {
  const response = await api.get("/admin/coupons", { params });
  return response.data;
};

const generateCouponCode = async (prefix = "BIZ") => {
  const response = await api.post("/admin/coupons/generate-code", { prefix });
  return response.data;
};

const createAdminCoupon = async (payload) => {
  const response = await api.post("/admin/coupons", payload);
  return response.data;
};

const getAdminCouponDetail = async (couponId) => {
  const response = await api.get(`/admin/coupons/${couponId}`);
  return response.data;
};

const updateAdminCoupon = async (couponId, payload) => {
  const response = await api.patch(`/admin/coupons/${couponId}`, payload);
  return response.data;
};

const toggleAdminCouponStatus = async (couponId, isActive) => {
  const response = await api.patch(`/admin/coupons/${couponId}/status`, { isActive });
  return response.data;
};

const getAdminCouponRedemptions = async (params = {}) => {
  const response = await api.get("/admin/coupons/redemptions", { params });
  return response.data;
};

const getUserProfile=getCompanyProfile;
const getUserLeads=getCompanyLeads;
const getUserLeadDetail=getCompanyLeadDetail;

const getAdminUsersAnalytics = async (params = {}) => {
  const response = await api.get("/admin/users", { params });
  return response.data;
};

const getAdminUserOverview = async (userId) => {
  const response = await api.get(`/admin/users/${userId}/overview`);
  return response.data;
};

const manageAdminUserSubscription = async (userId, payload) => {
  const response = await api.post(`/admin/users/${userId}/subscription`, payload);
  return response.data;
};

const getAdminUserSavedLeads = async (userId, params = {}) => {
  const response = await api.get(`/admin/users/${userId}/leads`, { params });
  return response.data;
};

const getAdminUserSearches = async (userId, params = {}) => {
  const response = await api.get(`/admin/users/${userId}/searches`, { params });
  return response.data;
};

const getAdminUserTransactions = async (userId, params = {}) => {
  const response = await api.get(`/admin/users/${userId}/transactions`, { params });
  return response.data;
};

const getAdminUserPayments = async (userId, params = {}) => {
  const response = await api.get(`/admin/users/${userId}/payments`, { params });
  return response.data;
};

const getAdminUserTimeline = async (userId, params = {}) => {
  const response = await api.get(`/admin/users/${userId}/timeline`, { params });
  return response.data;
};

const getAdminAIConfig = async () => {
  const response = await api.get("/admin/ai/config");
  return response.data;
};

const updateAdminAIConfig = async (payload) => {
  const response = await api.patch("/admin/ai/config", payload);
  return response.data;
};

const adminService = {
  getAuditLogs,
  getUserProfile,
  getUserLeads,
  getUserLeadDetail,
  getAllLeads,
  getOverview,
  getCompanies,
  getCompanyProfile,
  getCompanyLeads,
  getCompanyLeadDetail,
  getLeadLimits,
  getUserLeadLimit,
  updateUserLeadLimit,
  getDefaultLeadLimit,
  updateDefaultLeadLimit,
  getLeadUsageStats,
  getCreditConfig,
  updateCreditConfig,
  getPaymentGatewayConfig,
  updatePaymentGatewayConfig,
  getAdminPlans,
  createAdminPlan,
  updateAdminPlan,
  deleteAdminPlan,
  getAdminUserCredits,
  getAdminUserCreditDetail,
  adjustUserCredits,
  getAdminSubscriptions,
  getAdminPayments,
  refundAdminPayment,
  getAdminCoupons,
  generateCouponCode,
  createAdminCoupon,
  getAdminCouponDetail,
  updateAdminCoupon,
  toggleAdminCouponStatus,
  getAdminCouponRedemptions,
  getAdminUsersAnalytics,
  getAdminUserOverview,
  manageAdminUserSubscription,
  getAdminUserSavedLeads,
  getAdminUserSearches,
  getAdminUserTransactions,
  getAdminUserPayments,
  getAdminUserTimeline,
  getAdminAIConfig,
  updateAdminAIConfig,
};

export default adminService;
