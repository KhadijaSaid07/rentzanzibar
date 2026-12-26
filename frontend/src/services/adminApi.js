import api from "./api";

export const adminApi = {
  // Users
  getUsers: (params) => api.get("/users/", { params }),
  updateUser: (id, payload) => api.patch(`/users/${id}/`, payload),
  createAdmin: (payload) => api.post("/users/create-admin/", payload),

  // Providers & Verification
  getProviderProfiles: (params) => api.get("/providers/admin/profiles/", { params }),
  createProvider: (payload) =>
    api.post("/providers/admin/profiles/create-provider/", payload),
  approveProvider: (id) => api.post(`/providers/admin/profiles/${id}/approve/`),
  suspendProvider: (id, reason) =>
    api.post(`/providers/admin/profiles/${id}/suspend/`, { reason }),
  getVerificationRequests: (params) =>
    api.get("/providers/admin/verifications/", { params }),
  decideVerification: (id, payload) =>
    api.post(`/providers/admin/verifications/${id}/decision/`, payload),

  // Listings Moderation
  getAllListings: (params) => api.get("/listings/admin/", { params }),
  decideListing: (id, payload) =>
    api.post(`/listings/admin/${id}/decision/`, payload),

  // Categories & Asset Types
  getCategories: () => api.get("/categories/"),
  createAssetType: (payload) => api.post("/asset-types/", payload),

  // Locations
  getIslands: () => api.get("/locations/islands/"),
  getRegions: (params) => api.get("/locations/regions/", { params }),
  getDistricts: (params) => api.get("/locations/districts/", { params }),
  getShehias: (params) => api.get("/locations/shehias/", { params }),
  createShehia: (payload) => api.post("/locations/shehias/", payload),

  // Bookings & Payments
  getAllBookings: (params) => api.get("/bookings/", { params }),
  getPayments: (params) => api.get("/payments/", { params }),
  verifyPayment: (id, payload) => api.post(`/payments/${id}/verify/`, payload),

  // Activity / Audit Logs (supports period=day|week|month|year|custom & start_date/end_date)
  getActivityLogs: (params) => api.get("/audit-logs/", { params }),

  // Notifications (clear one, clear selected, clear all)
  getNotifications: (params) => api.get("/notifications/", { params }),
  markNotificationRead: (id) => api.post(`/notifications/${id}/read/`),
  clearNotification: (id) => api.delete(`/notifications/${id}/`),
  clearSelectedNotifications: (ids) =>
    api.post("/notifications/clear-selected/", { ids }),
  clearAllNotifications: () => api.post("/notifications/clear-all/"),

  // Contact Inbox
  getContactMessages: (params) => api.get("/contact/messages/", { params }),
  updateContactMessage: (id, payload) => api.patch(`/contact/messages/${id}/`, payload),
  deleteContactMessage: (id) => api.delete(`/contact/messages/${id}/`),

  // Reviews, Complaints & Result Reports
  getComplaints: (params) => api.get("/complaints/", { params }),
  updateComplaint: (id, payload) => api.patch(`/complaints/${id}/`, payload),
  getPlatformReport: (params) => api.get("/reports/admin-summary/", { params }),
};
