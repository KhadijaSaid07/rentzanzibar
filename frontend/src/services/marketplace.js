import api from "./api";

export const marketplaceApi = {
  getCategories: () => api.get("/categories/"),
  getAssetTypes: (params) => api.get("/asset-types/", { params }),
  getIslands: () => api.get("/locations/islands/"),
  getRegions: (params) => api.get("/locations/regions/", { params }),
  getDistricts: (params) => api.get("/locations/districts/", { params }),
  getShehias: (params) => api.get("/locations/shehias/", { params }),
  getListings: (params) => api.get("/listings/", { params }),
  getListingDetail: (id) => api.get(`/listings/${id}/`),
  getRelatedListings: (id) => api.get(`/listings/${id}/related/`),
  compareListings: (ids) =>
    api.get("/listings/compare/", { params: { ids: ids.join(",") } }),
  getPublicProviders: (params) => api.get("/providers/public/", { params }),
  applyProvider: (payload) => api.post("/providers/apply/", payload),
  getMyProviderProfile: () => api.get("/providers/me/"),
  getFavourites: () => api.get("/listings/favourites/"),
  addFavourite: (assetId) => api.post("/listings/favourites/", { asset: assetId }),
  removeFavourite: (favId) => api.delete(`/listings/favourites/${favId}/`),
  checkAvailability: (params) => api.get("/bookings/check-availability/", { params }),
  createBooking: (payload) => api.post("/bookings/", payload),
  getMyBookings: (params) => api.get("/bookings/", { params }),
  submitContactMessage: (payload) => api.post("/contact/", payload),
  getNotifications: (params) => api.get("/notifications/", { params }),
  markNotificationRead: (id) => api.post(`/notifications/${id}/read/`),
  clearNotification: (id) => api.delete(`/notifications/${id}/`),
  clearAllNotifications: () => api.post("/notifications/clear-all/"),
};

export const authApi = {
  register: (payload) => api.post("/auth/register/", payload),
  login: (payload) => api.post("/auth/login/", payload),
  logout: (refresh) => api.post("/auth/logout/", { refresh }),
  getMe: () => api.get("/auth/me/"),
  updateMe: (payload) => api.patch("/auth/me/", payload),
  changePassword: (payload) => api.post("/auth/change-password/", payload),
};
