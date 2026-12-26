import api from "./api";

export const providerApi = {
  getSummary: () => api.get("/owner/summary/"),
  getMyAssets: (params) => api.get("/listings/my/", { params }),
  createAsset: (payload) => api.post("/listings/my/", payload),
  updateAsset: (id, payload) => api.patch(`/listings/my/${id}/`, payload),
  submitAsset: (id) => api.post(`/listings/my/${id}/submit/`),
  deleteAsset: (id) => api.delete(`/listings/my/${id}/`),
  uploadAssetImage: (assetId, formData) =>
    api.post(`/listings/my/${assetId}/images/`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  deleteAssetImage: (assetId, imageId) =>
    api.delete(`/listings/my/${assetId}/images/${imageId}/`),

  getBookings: (params) => api.get("/bookings/", { params }),
  decideBooking: (id, payload) => api.post(`/bookings/${id}/provider-decision/`, payload),
  transitionBooking: (id, payload) => api.post(`/bookings/${id}/transition/`, payload),

  getMaintenance: () => api.get("/owner/maintenance/"),
  createMaintenance: (payload) => api.post("/owner/maintenance/", payload),

  getExpenses: () => api.get("/owner/expenses/"),
  createExpense: (payload) => api.post("/owner/expenses/", payload),
  deleteExpense: (id) => api.delete(`/owner/expenses/${id}/`),

  getStaff: () => api.get("/staff/"),
  createStaff: (payload) => api.post("/staff/", payload),
  updateStaff: (id, payload) => api.patch(`/staff/${id}/`, payload),

  getNotifications: () => api.get("/notifications/"),
  clearNotification: (id) => api.delete(`/notifications/${id}/`),
  clearAllNotifications: () => api.post("/notifications/clear-all/"),
};
