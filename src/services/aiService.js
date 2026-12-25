import api from "./api";

const getProfile = async () => {
  const response = await api.get("/ai/profile");
  return response.data;
};

const saveProfile = async (payload, { isUpdate = false } = {}) => {
  const response = isUpdate
    ? await api.put("/ai/profile", payload)
    : await api.post("/ai/profile", payload);
  return response.data;
};

const getUsage = async () => {
  const response = await api.get("/ai/usage");
  return response.data;
};

const getLeadMessages = async (leadId) => {
  const response = await api.get(`/ai/leads/${leadId}/messages`);
  return response.data;
};

const generateLeadMessages = async (leadId, payload = {}) => {
  const response = await api.post(`/ai/leads/${leadId}/generate`, payload);
  return response.data;
};

const regenerateLeadMessage = async (leadId, payload) => {
  const response = await api.post(`/ai/leads/${leadId}/regenerate`, payload);
  return response.data;
};

const updateMessage = async (messageId, payload) => {
  const response = await api.put(`/ai/messages/${messageId}`, payload);
  return response.data;
};

const getLeadHistory = async (leadId) => {
  const response = await api.get(`/ai/leads/${leadId}/history`);
  return response.data;
};

const aiService = {
  getProfile,
  saveProfile,
  getUsage,
  getLeadMessages,
  generateLeadMessages,
  regenerateLeadMessage,
  updateMessage,
  getLeadHistory,
};

export default aiService;
