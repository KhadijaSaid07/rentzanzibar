import { useCallback, useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import {
  Activity,
  BadgeCheck,
  BarChart3,
  Bell,
  Calendar,
  CalendarCheck2,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  Download,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Mail,
  MapPin,
  Menu,
  PackageCheck,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  Star,
  Trash2,
  User,
  Users,
  X,
  XCircle,
} from "lucide-react";
import PasswordInput from "../components/PasswordInput";
import { useAuth } from "../context/AuthContext";
import { adminApi } from "../services/adminApi";
import { authApi } from "../services/marketplace";
import { formatMoney } from "../utils/translations";

const SIDEBAR_GROUPS = [
  {
    heading: "MENU",
    items: [
      { id: "overview", label: "Dashboard", icon: LayoutDashboard },
      { id: "notifications", label: "Notifications", icon: Bell },
      { id: "contact", label: "Contact Inbox", icon: Mail },
    ],
  },
  {
    heading: "USERS & ACCESS",
    items: [
      { id: "users", subTab: "all_users", label: "All Users & Admins", icon: Users },
      { id: "users", subTab: "all_providers", label: "Rental Providers", icon: BadgeCheck },
      { id: "users", subTab: "pending_verifications", label: "Pending Verifications", icon: ShieldAlert },
    ],
  },
  {
    heading: "MARKETPLACE",
    items: [
      { id: "listings", label: "Listing Approval", icon: PackageCheck },
      { id: "bookings", label: "Booking Monitoring", icon: CalendarCheck2 },
      { id: "payments", label: "Payments & Deposits", icon: CreditCard },
      { id: "categories", label: "Categories & Types", icon: FolderKanban },
      { id: "locations", label: "Zanzibar Locations", icon: MapPin },
    ],
  },
  {
    heading: "REPORTS & AUDIT",
    items: [
      { id: "reports", label: "Reports & Export", icon: BarChart3 },
      { id: "activity", label: "Activity Logs", icon: Activity },
      { id: "profile", label: "My Profile", icon: User },
    ],
  },
];

const NAV_ITEMS = SIDEBAR_GROUPS.flatMap((g) => g.items);

const ACTIVITY_PERIODS = [
  { id: "day", label: "Today" },
  { id: "week", label: "This Week" },
  { id: "month", label: "This Month" },
  { id: "year", label: "This Year" },
  { id: "custom", label: "Custom Range" },
];

function StatusBadge({ status }) {
  const styles = {
    approved: "bg-[#E5F3F1] text-[#0E4D4A] border-[#0E4D4A]/20",
    confirmed: "bg-[#E5F3F1] text-[#0E4D4A] border-[#0E4D4A]/20",
    completed: "bg-[#E5F3F1] text-[#0E4D4A] border-[#0E4D4A]/20",
    resolved: "bg-[#E5F3F1] text-[#0E4D4A] border-[#0E4D4A]/20",
    active: "bg-emerald-50 text-emerald-800 border-emerald-200",
    pending: "bg-[#F6EFE2] text-[#8B5A12] border-[#E2C290]",
    pending_approval: "bg-[#F6EFE2] text-[#8B5A12] border-[#E2C290]",
    open: "bg-[#F6EFE2] text-[#8B5A12] border-[#E2C290]",
    awaiting_payment: "bg-[#F6EFE2] text-[#8B5A12] border-[#E2C290]",
    correction_required: "bg-amber-50 text-amber-800 border-amber-200",
    rejected: "bg-red-50 text-red-700 border-red-200",
    suspended: "bg-red-50 text-red-700 border-red-200",
    cancelled: "bg-gray-100 text-gray-600 border-gray-200",
  };
  return (
    <span
      className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold border capitalize ${
        styles[status] || "bg-gray-100 text-gray-700 border-gray-200"
      }`}
    >
      {String(status || "").replaceAll("_", " ")}
    </span>
  );
}

export default function AdminDashboardPage() {
  const { user, setUser, loading, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [desktopSidebarCollapsed, setDesktopSidebarCollapsed] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState(null);

  // Live collections
  const [users, setUsers] = useState([]);
  const [providers, setProviders] = useState([]);
  const [verifications, setVerifications] = useState([]);
  const [listings, setListings] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [payments, setPayments] = useState([]);
  const [categories, setCategories] = useState([]);
  const [islands, setIslands] = useState([]);
  const [regions, setRegions] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [shehias, setShehias] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [contactMessages, setContactMessages] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);
  const [platformReport, setPlatformReport] = useState(null);
  const [complaints, setComplaints] = useState([]);

  // Users & Providers sub-tab ("all_users" | "all_providers" | "pending_verifications")
  const [userSubTab, setUserSubTab] = useState("all_users");

  // Add Provider Modal
  const [showProviderModal, setShowProviderModal] = useState(false);
  const [newProvider, setNewProvider] = useState({
    first_name: "",
    last_name: "",
    email: "",
    password: "",
    provider_type: "individual",
    display_name: "",
    business_name: "",
    contact_phone: "",
    island: "",
    region: "",
    district: "",
    auto_approve: true,
  });

  // Activity Log date filters
  const [logPeriod, setLogPeriod] = useState("month");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [logSearch, setLogSearch] = useState("");

  // Notification multi-select
  const [selectedNotifIds, setSelectedNotifIds] = useState([]);

  // Filters & inline forms
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState("");
  const [listingStatusFilter, setListingStatusFilter] = useState("");

  // Create Admin Modal
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [newAdmin, setNewAdmin] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone_number: "",
    password: "",
  });

  // Add Asset Type & Shehia forms
  const [newAssetType, setNewAssetType] = useState({
    category: "",
    name: "",
    tracking_mode: "individual",
  });
  const [newShehia, setNewShehia] = useState({ district: "", name: "" });

  // Admin Profile & Password forms
  const [profileForm, setProfileForm] = useState({
    first_name: "",
    last_name: "",
    phone_number: "",
    preferred_language: "en",
  });
  const [pwForm, setPwForm] = useState({
    current_password: "",
    new_password: "",
    confirm_new_password: "",
  });

  const notify = (type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    if (user) {
      setProfileForm({
        first_name: user.first_name || "",
        last_name: user.last_name || "",
        phone_number: user.phone_number || "",
        preferred_language: user.preferred_language || "en",
      });
    }
  }, [user]);

  const loadActivityLogs = useCallback(async () => {
    try {
      const params = { page_size: 100 };
      if (logPeriod === "custom") {
        params.period = "custom";
        if (customStart) params.start_date = customStart;
        if (customEnd) params.end_date = customEnd;
      } else {
        params.period = logPeriod;
      }
      if (logSearch.trim()) params.search = logSearch.trim();
      const res = await adminApi.getActivityLogs(params);
      setActivityLogs(res.data.results || res.data || []);
    } catch {
      // ignore
    }
  }, [logPeriod, customStart, customEnd, logSearch]);

  const loadAllData = useCallback(async () => {
    setRefreshing(true);
    const results = await Promise.allSettled([
      adminApi.getUsers({ page_size: 50 }),
      adminApi.getProviderProfiles({ page_size: 50 }),
      adminApi.getVerificationRequests({ page_size: 50 }),
      adminApi.getAllListings({ page_size: 50 }),
      adminApi.getAllBookings({ page_size: 50 }),
      adminApi.getPayments({ page_size: 50 }),
      adminApi.getCategories(),
      adminApi.getIslands(),
      adminApi.getRegions({ page_size: 50 }),
      adminApi.getDistricts({ page_size: 50 }),
      adminApi.getShehias({ page_size: 100 }),
      adminApi.getNotifications({ page_size: 100 }),
      adminApi.getContactMessages({ page_size: 50 }),
      adminApi.getPlatformReport(),
      adminApi.getComplaints({ page_size: 50 }),
    ]);
    const pick = (idx) =>
      results[idx].status === "fulfilled"
        ? results[idx].value.data.results || results[idx].value.data || []
        : [];

    setUsers(pick(0));
    setProviders(pick(1));
    setVerifications(pick(2));
    setListings(pick(3));
    setBookings(pick(4));
    setPayments(pick(5));
    setCategories(pick(6));
    setIslands(pick(7));
    setRegions(pick(8));
    setDistricts(pick(9));
    setShehias(pick(10));
    setNotifications(pick(11));
    setContactMessages(pick(12));
    setPlatformReport(results[13].status === "fulfilled" ? results[13].value.data : null);
    setComplaints(pick(14));
    await loadActivityLogs();
    setRefreshing(false);
  }, [loadActivityLogs]);

  useEffect(() => {
    if (isAuthenticated && (user?.role === "admin" || user?.role === "super_admin")) {
      loadAllData();
    }
  }, [isAuthenticated, user, loadAllData]);

  useEffect(() => {
    if (isAuthenticated && (user?.role === "admin" || user?.role === "super_admin")) {
      loadActivityLogs();
    }
  }, [isAuthenticated, user, loadActivityLogs]);

  if (loading) return null;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user.role !== "admin" && user.role !== "super_admin") {
    return <Navigate to="/explore" replace />;
  }

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  // Notification handlers (clear one, clear selected, clear all)
  const toggleNotifSelection = (id) => {
    setSelectedNotifIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleClearOneNotif = async (id) => {
    try {
      await adminApi.clearNotification(id);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      setSelectedNotifIds((prev) => prev.filter((item) => item !== id));
      notify("success", "Notification cleared.");
    } catch {
      notify("error", "Could not clear notification.");
    }
  };

  const handleClearSelectedNotifs = async () => {
    if (selectedNotifIds.length === 0) return;
    try {
      await adminApi.clearSelectedNotifications(selectedNotifIds);
      setNotifications((prev) => prev.filter((n) => !selectedNotifIds.includes(n.id)));
      setSelectedNotifIds([]);
      notify("success", "Selected notifications cleared.");
    } catch {
      notify("error", "Could not clear selected notifications.");
    }
  };

  const handleClearAllNotifs = async () => {
    if (notifications.length === 0) return;
    try {
      await adminApi.clearAllNotifications();
      setNotifications([]);
      setSelectedNotifIds([]);
      notify("success", "All notifications cleared.");
    } catch {
      notify("error", "Could not clear all notifications.");
    }
  };

  const handleMarkNotifRead = async (id) => {
    try {
      await adminApi.markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
    } catch {
      // ignore
    }
  };

  // Contact inbox handlers
  const handleToggleContactResolved = async (msg) => {
    try {
      await adminApi.updateContactMessage(msg.id, { is_resolved: !msg.is_resolved });
      notify("success", `Message marked as ${!msg.is_resolved ? "resolved" : "open"}.`);
      loadAllData();
    } catch {
      notify("error", "Failed to update contact message.");
    }
  };

  // User, provider, listing, category, location handlers
  const handleToggleUserActive = async (targetUser) => {
    try {
      await adminApi.updateUser(targetUser.id, { is_active: !targetUser.is_active });
      notify("success", `Updated account status for ${targetUser.email}.`);
      loadAllData();
    } catch {
      notify("error", "Failed to update user status.");
    }
  };

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    try {
      await adminApi.createAdmin(newAdmin);
      setShowAdminModal(false);
      setNewAdmin({ first_name: "", last_name: "", email: "", phone_number: "", password: "" });
      notify("success", "Administrator account created successfully.");
      loadAllData();
    } catch (err) {
      const firstErr = Object.values(err.response?.data || {}).flat()[0];
      notify("error", String(firstErr || "Could not create administrator."));
    }
  };

  const handleCreateProvider = async (e) => {
    e.preventDefault();
    try {
      await adminApi.createProvider(newProvider);
      setShowProviderModal(false);
      setNewProvider({
        first_name: "",
        last_name: "",
        email: "",
        password: "",
        provider_type: "individual",
        display_name: "",
        business_name: "",
        contact_phone: "",
        island: "",
        region: "",
        district: "",
        auto_approve: true,
      });
      notify("success", "Provider created successfully.");
      loadAllData();
    } catch (err) {
      const firstErr = Object.values(err.response?.data || {}).flat()[0];
      notify("error", String(firstErr || "Could not create provider."));
    }
  };

  const handleApproveProvider = async (providerId) => {
    try {
      await adminApi.approveProvider(providerId);
      notify("success", "Provider approved and activated.");
      loadAllData();
    } catch {
      notify("error", "Could not approve provider.");
    }
  };

  const handleSuspendProvider = async (providerId) => {
    const reason = window.prompt("Enter reason for suspending this provider:");
    if (!reason || !reason.trim()) return;
    try {
      await adminApi.suspendProvider(providerId, reason);
      notify("success", "Provider suspended.");
      loadAllData();
    } catch {
      notify("error", "Could not suspend provider.");
    }
  };

  const handleVerifyPayment = async (paymentId, decision) => {
    let verification_note = "";
    if (decision === "reject") {
      verification_note = window.prompt("Enter reason for rejecting this payment:");
      if (!verification_note || !verification_note.trim()) return;
    }
    try {
      await adminApi.verifyPayment(paymentId, { decision, verification_note });
      notify("success", `Payment ${decision === "verify" ? "verified & booking confirmed" : "rejected"}.`);
      loadAllData();
    } catch (err) {
      notify("error", err.response?.data?.detail || "Could not process payment decision.");
    }
  };

  const handleVerificationDecision = async (reqId, decision) => {
    let decision_reason = "";
    if (decision !== "approved") {
      decision_reason = window.prompt(
        `Enter reason for marking this verification as "${decision.replaceAll("_", " ")}":`
      );
      if (!decision_reason || !decision_reason.trim()) return;
    }
    try {
      await adminApi.decideVerification(reqId, { decision, decision_reason });
      notify("success", `Provider verification marked as ${decision.replaceAll("_", " ")}.`);
      loadAllData();
    } catch (err) {
      notify("error", err.response?.data?.detail || "Failed to submit decision.");
    }
  };

  const handleListingDecision = async (assetId, decision, is_featured = false) => {
    let reason = "";
    if (decision !== "approved") {
      reason = window.prompt(`Enter reason to ${decision} this listing:`);
      if (!reason || !reason.trim()) return;
    }
    try {
      await adminApi.decideListing(assetId, { decision, reason, is_featured });
      notify("success", `Listing updated to ${decision}.`);
      loadAllData();
    } catch (err) {
      notify("error", err.response?.data?.detail || "Failed to update listing.");
    }
  };

  const handleAddAssetType = async (e) => {
    e.preventDefault();
    if (!newAssetType.category || !newAssetType.name.trim()) return;
    try {
      await adminApi.createAssetType(newAssetType);
      setNewAssetType({ category: "", name: "", tracking_mode: "individual" });
      notify("success", "Asset type added.");
      loadAllData();
    } catch {
      notify("error", "Could not create asset type.");
    }
  };

  const handleAddShehia = async (e) => {
    e.preventDefault();
    if (!newShehia.district || !newShehia.name.trim()) return;
    try {
      await adminApi.createShehia(newShehia);
      setNewShehia({ district: "", name: "" });
      notify("success", "Shehia added to Zanzibar locations.");
      loadAllData();
    } catch {
      notify("error", "Could not create Shehia.");
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    try {
      const res = await authApi.updateMe(profileForm);
      setUser(res.data);
      notify("success", "Profile updated successfully.");
    } catch {
      notify("error", "Could not update profile.");
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    try {
      await authApi.changePassword(pwForm);
      setPwForm({ current_password: "", new_password: "", confirm_new_password: "" });
      notify("success", "Password updated successfully.");
    } catch (err) {
      const firstErr = Object.values(err.response?.data || {}).flat()[0];
      notify("error", String(firstErr || "Could not change password."));
    }
  };

  // Derived metrics
  const pendingVerifications = verifications.filter((v) => v.status === "pending");
  const pendingListings = listings.filter((l) => l.status === "pending_approval");
  const unreadNotifCount = notifications.filter((n) => !n.is_read).length;
  const openContactCount = contactMessages.filter((m) => !m.is_resolved).length;

  const filteredUsers = users.filter((u) => {
    const matchRole = !userRoleFilter || u.role === userRoleFilter;
    const q = userSearch.trim().toLowerCase();
    const matchSearch =
      !q ||
      u.email.toLowerCase().includes(q) ||
      `${u.first_name} ${u.last_name}`.toLowerCase().includes(q);
    return matchRole && matchSearch;
  });
  const filteredListings = listings.filter(
    (l) => !listingStatusFilter || l.status === listingStatusFilter
  );

  const initials = `${user.first_name?.[0] || "A"}${user.last_name?.[0] || ""}`.toUpperCase();

  return (
    <div className="min-h-screen flex rz-canvas-bg text-[#1C2428]">
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-black/45 z-40 lg:hidden"
        />
      )}

      {/* Grouped Dedicated Admin Sidebar (Desktop Collapsible + Mobile Drawer) */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen bg-[#093634] text-white flex flex-col justify-between transition-all duration-300 ${
          sidebarOpen ? "translate-x-0 w-72" : "-translate-x-full lg:translate-x-0"
        } ${desktopSidebarCollapsed ? "lg:w-0 lg:overflow-hidden" : "lg:w-72"}`}
      >
        <div className="p-5 overflow-y-auto">
          <div className="flex items-center justify-between pb-5 border-b border-white/10">
            <div className="flex items-center gap-3">
              <img
                src="/rentzanzibar-icon.svg"
                alt="RentZanzibar"
                className="w-10 h-10 rounded-xl border border-[#E2C290]/40"
              />
              <div>
                <p className="font-display text-lg font-semibold leading-tight">
                  Rent<span className="text-[#E2C290]">Zanzibar</span>
                </p>
                <p className="text-[10px] uppercase tracking-widest text-[#BAD4D1]">
                  Admin Workspace
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-lg hover:bg-white/10"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="mt-5 space-y-5">
            {SIDEBAR_GROUPS.map((group) => (
              <div key={group.heading}>
                <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[#8EB8B4]">
                  {group.heading}
                </p>
                <div className="space-y-1">
                  {group.items.map((item) => {
                    const active = item.subTab
                      ? activeTab === item.id && userSubTab === item.subTab
                      : activeTab === item.id;
                    const badgeCount =
                      item.id === "notifications"
                        ? unreadNotifCount
                        : item.id === "contact"
                        ? openContactCount
                        : item.subTab === "pending_verifications"
                        ? pendingVerifications.length
                        : item.id === "listings"
                        ? pendingListings.length
                        : item.id === "payments"
                        ? payments.filter((p) => p.status === "pending_verification").length
                        : 0;
                    return (
                      <motion.button
                        key={`${item.id}-${item.subTab || "main"}`}
                        type="button"
                        whileHover={{ x: 3 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => {
                          setActiveTab(item.id);
                          if (item.subTab) setUserSubTab(item.subTab);
                          setSidebarOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                          active
                            ? "bg-[#D95D39] text-white"
                            : "text-[#D1E3E1] hover:bg-white/10 hover:text-white"
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <item.icon className="w-4 h-4 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </span>
                        {badgeCount > 0 && (
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                              active ? "bg-white text-[#D95D39]" : "bg-[#E2C290] text-[#093634]"
                            }`}
                          >
                            {badgeCount}
                          </span>
                        )}
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </div>

        {/* Clean Logout Footer */}
        <div className="p-4 border-t border-white/10 bg-[#072A28]">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={handleLogout}
            className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-[#D95D39] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" /> Log Out
          </motion.button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navbar with Desktop + Mobile Sidebar Toggle, Breadcrumb, Bell & Profile Menu */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-lg border-b border-[#E6DFD3] px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (window.innerWidth < 1024) {
                  setSidebarOpen(true);
                } else {
                  setDesktopSidebarCollapsed((prev) => !prev);
                }
              }}
              className="p-2 rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] hover:border-[#0E4D4A] text-[#0E4D4A] cursor-pointer transition-colors"
              aria-label="Toggle sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="leading-tight">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5A656C]">
                Admin Portal &gt;{" "}
                <span className="text-[#D95D39]">
                  {NAV_ITEMS.find((i) =>
                    i.subTab ? i.id === activeTab && i.subTab === userSubTab : i.id === activeTab
                  )?.label || "Dashboard"}
                </span>
              </p>
              <h1 className="font-display text-lg sm:text-xl font-semibold text-[#0E4D4A]">
                {NAV_ITEMS.find((i) =>
                  i.subTab ? i.id === activeTab && i.subTab === userSubTab : i.id === activeTab
                )?.label || "Dashboard"}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={loadAllData}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#E6DFD3] bg-[#FAF8F4] hover:border-[#0E4D4A] text-xs font-semibold text-[#0E4D4A] cursor-pointer transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Refresh</span>
            </motion.button>

            {/* Notifications Bell */}
            <motion.button
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.94 }}
              type="button"
              onClick={() => setActiveTab("notifications")}
              className="relative p-2.5 rounded-full border border-[#E6DFD3] bg-[#FAF8F4] hover:border-[#0E4D4A] text-[#0E4D4A] cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#D95D39] text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadNotifCount > 9 ? "9+" : unreadNotifCount}
                </span>
              )}
            </motion.button>

            {/* Profile Dropdown Menu (Profile + Logout) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                className="flex items-center gap-2.5 pl-1.5 pr-3 py-1.5 rounded-full border border-[#E6DFD3] bg-[#FAF8F4] hover:border-[#0E4D4A] transition-colors cursor-pointer"
              >
                <span className="w-8 h-8 rounded-full bg-[#0E4D4A] text-[#E2C290] text-xs font-bold flex items-center justify-center">
                  {initials}
                </span>
                <span className="hidden sm:block text-left leading-tight">
                  <span className="block text-xs font-semibold text-[#1C2428]">
                    {user.first_name}
                  </span>
                  <span className="block text-[10px] text-[#5A656C]">
                    {user.role_display}
                  </span>
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[#5A656C]" />
              </button>

              <AnimatePresence>
                {profileMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    transition={{ duration: 0.16 }}
                    className="absolute right-0 mt-2 w-52 bg-white border border-[#E6DFD3] rounded-2xl shadow-lg p-2 z-50"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab("profile");
                        setProfileMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-[#1C2428] hover:bg-[#FAF8F4] cursor-pointer"
                    >
                      <User className="w-4 h-4 text-[#0E4D4A]" /> My Profile
                    </button>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-[#D95D39] hover:bg-red-50 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" /> Log Out
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Toast */}
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className={`mx-4 sm:mx-8 mt-4 px-4 py-3 rounded-xl text-sm font-medium border flex items-center justify-between ${
                toast.type === "error"
                  ? "bg-red-50 text-red-800 border-red-200"
                  : "bg-[#E5F3F1] text-[#0E4D4A] border-[#0E4D4A]/25"
              }`}
            >
              <span>{toast.message}</span>
              <button type="button" onClick={() => setToast(null)}>
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <main className="p-4 sm:p-8 flex-1">
          {/* OVERVIEW */}
          {activeTab === "overview" && (
            <div className="space-y-7">
              {/* Motivating Zanzibar Welcome Banner */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="relative overflow-hidden rounded-3xl bg-[#0E4D4A] text-white p-7 sm:p-9"
              >
                <img
                  src="/images/hero-zanzibar.jpg"
                  alt=""
                  className="absolute inset-0 w-full h-full object-cover opacity-25"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#093634]/95 via-[#0E4D4A]/80 to-transparent" />
                <div className="relative z-10 max-w-2xl">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/12 border border-[#E2C290]/45 text-xs font-semibold text-[#E2C290] mb-3">
                    <Sparkles className="w-3.5 h-3.5" /> Zanzibar Marketplace Operations
                  </span>
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold">
                    Welcome back, {user.first_name}. Every approval builds trust across Unguja & Pemba.
                  </h2>
                  <p className="text-sm text-[#D1E3E1] mt-2">
                    You have {pendingVerifications.length} pending provider verification(s),{" "}
                    {pendingListings.length} listing(s) awaiting moderation, and{" "}
                    {unreadNotifCount} unread notification(s).
                  </p>
                </div>
              </motion.div>

              {/* Animated KPI Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: "Total Users", value: users.length, icon: Users, tab: "users", accent: "bg-[#E5F3F1] text-[#0E4D4A]" },
                  { label: "Pending Verifications", value: pendingVerifications.length, icon: BadgeCheck, tab: "users", accent: "bg-[#F6EFE2] text-[#D95D39]" },
                  { label: "Pending Listings", value: pendingListings.length, icon: PackageCheck, tab: "listings", accent: "bg-[#F6EFE2] text-[#0E4D4A]" },
                  { label: "Pending Payments", value: payments.filter((p) => p.status === "pending_verification").length, icon: CreditCard, tab: "payments", accent: "bg-[#E5F3F1] text-[#D95D39]" },
                ].map((stat, idx) => (
                  <motion.button
                    key={stat.label}
                    type="button"
                    onClick={() => setActiveTab(stat.tab)}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    whileHover={{ y: -5 }}
                    className="text-left bg-white border border-[#E6DFD3] hover:border-[#0E4D4A] rounded-2xl p-5 flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#5A656C]">
                        {stat.label}
                      </p>
                      <p className="font-display text-3xl font-semibold text-[#0E4D4A] mt-1">
                        {stat.value}
                      </p>
                    </div>
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${stat.accent}`}>
                      <stat.icon className="w-5 h-5" />
                    </div>
                  </motion.button>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-[#E6DFD3] rounded-2xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-display text-lg font-semibold text-[#0E4D4A]">
                      Recent Notifications
                    </h3>
                    <button
                      type="button"
                      onClick={() => setActiveTab("notifications")}
                      className="text-xs font-semibold text-[#D95D39] hover:underline cursor-pointer"
                    >
                      Manage All
                    </button>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-sm text-[#5A656C] py-6 text-center">
                      All clear - no notifications right now.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {notifications.slice(0, 4).map((n) => (
                        <div
                          key={n.id}
                          className="p-3.5 rounded-xl bg-[#FAF8F4] border border-[#E6DFD3]"
                        >
                          <p className="text-sm font-semibold text-[#0E4D4A]">{n.title}</p>
                          <p className="text-xs text-[#5A656C] line-clamp-1 mt-0.5">{n.message}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-white border border-[#E6DFD3] rounded-2xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-display text-lg font-semibold text-[#0E4D4A]">
                      Recent Activity Logs
                    </h3>
                    <button
                      type="button"
                      onClick={() => setActiveTab("activity")}
                      className="text-xs font-semibold text-[#D95D39] hover:underline cursor-pointer"
                    >
                      Filter by Date
                    </button>
                  </div>
                  {activityLogs.length === 0 ? (
                    <p className="text-sm text-[#5A656C] py-6 text-center">
                      No activity recorded for this period yet.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {activityLogs.slice(0, 4).map((log) => (
                        <div
                          key={log.id}
                          className="p-3.5 rounded-xl bg-[#FAF8F4] border border-[#E6DFD3]"
                        >
                          <p className="text-xs font-semibold text-[#0E4D4A] capitalize">
                            {log.action.replaceAll("_", " ")}
                          </p>
                          <p className="text-xs text-[#5A656C] mt-0.5">{log.description}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* NOTIFICATIONS TAB (Clear One, Clear Selected, Clear All) */}
          {activeTab === "notifications" && (
            <div className="space-y-5">
              <div className="bg-white border border-[#E6DFD3] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-[#5A656C]">
                  <strong className="text-[#0E4D4A]">{notifications.length}</strong> notification(s)
                  {selectedNotifIds.length > 0 && ` - ${selectedNotifIds.length} selected`}
                </p>
                <div className="flex flex-wrap gap-2">
                  {selectedNotifIds.length > 0 && (
                    <button
                      type="button"
                      onClick={handleClearSelectedNotifs}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#D95D39] text-white text-xs font-semibold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Clear Selected ({selectedNotifIds.length})
                    </button>
                  )}
                  {notifications.length > 0 && (
                    <button
                      type="button"
                      onClick={handleClearAllNotifs}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-red-200 bg-red-50 text-red-700 text-xs font-semibold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Clear All
                    </button>
                  )}
                </div>
              </div>

              {notifications.length === 0 ? (
                <div className="bg-white border border-[#E6DFD3] rounded-2xl p-12 text-center text-sm text-[#5A656C]">
                  You have no notifications. Contact messages, provider approvals/rejections,
                  listing decisions, and bookings will appear here automatically.
                </div>
              ) : (
                <div className="space-y-3">
                  {notifications.map((n) => (
                    <motion.div
                      key={n.id}
                      layout
                      whileHover={{ y: -2 }}
                      className={`bg-white border rounded-2xl p-5 flex items-start justify-between gap-4 transition-colors ${
                        n.is_read ? "border-[#E6DFD3]" : "border-[#0E4D4A] bg-[#E5F3F1]/30"
                      }`}
                    >
                      <div className="flex items-start gap-3.5">
                        <input
                          type="checkbox"
                          checked={selectedNotifIds.includes(n.id)}
                          onChange={() => toggleNotifSelection(n.id)}
                          className="mt-1 w-4 h-4 accent-[#0E4D4A] cursor-pointer"
                        />
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="px-2.5 py-0.5 rounded-full bg-[#F6EFE2] text-[#0E4D4A] text-[10px] font-bold uppercase">
                              {n.category_display}
                            </span>
                            {!n.is_read && (
                              <span className="w-2 h-2 rounded-full bg-[#D95D39]" />
                            )}
                            <span className="text-[11px] text-[#5A656C]">
                              {new Date(n.created_at).toLocaleString()}
                            </span>
                          </div>
                          <h3 className="font-semibold text-sm text-[#0E4D4A] mt-1">
                            {n.title}
                          </h3>
                          <p className="text-xs text-[#5A656C] mt-1 leading-relaxed">
                            {n.message}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {!n.is_read && (
                          <button
                            type="button"
                            onClick={() => handleMarkNotifRead(n.id)}
                            className="px-3 py-1.5 rounded-full border border-[#E6DFD3] text-xs font-semibold text-[#0E4D4A] hover:border-[#0E4D4A] cursor-pointer"
                          >
                            Mark Read
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleClearOneNotif(n.id)}
                          title="Clear notification"
                          className="p-2 rounded-full text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* CONTACT INBOX TAB */}
          {activeTab === "contact" && (
            <div className="space-y-4">
              {contactMessages.length === 0 ? (
                <div className="bg-white border border-[#E6DFD3] rounded-2xl p-12 text-center text-sm text-[#5A656C]">
                  No contact messages received yet.
                </div>
              ) : (
                contactMessages.map((m) => (
                  <motion.div
                    key={m.id}
                    whileHover={{ y: -2 }}
                    className="bg-white border border-[#E6DFD3] rounded-2xl p-6 flex flex-col md:flex-row md:items-start justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <h3 className="font-display text-lg font-semibold text-[#0E4D4A]">
                          {m.subject}
                        </h3>
                        <StatusBadge status={m.is_resolved ? "resolved" : "open"} />
                      </div>
                      <p className="text-xs text-[#5A656C]">
                        From <strong className="text-[#1C2428]">{m.full_name}</strong> ({m.email}
                        {m.phone_number ? ` - ${m.phone_number}` : ""}) -{" "}
                        {new Date(m.created_at).toLocaleString()}
                      </p>
                      <p className="text-sm text-[#1C2428] pt-1 leading-relaxed">{m.message}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleContactResolved(m)}
                      className="px-4 py-2 rounded-full bg-[#0E4D4A] text-white text-xs font-semibold shrink-0 cursor-pointer"
                    >
                      {m.is_resolved ? "Reopen" : "Mark Resolved"}
                    </button>
                  </motion.div>
                ))
              )}
            </div>
          )}

          {/* ACTIVITY LOGS TAB (Day / Week / Month / Year / Custom Date Range) */}
          {activeTab === "activity" && (
            <div className="space-y-5">
              <div className="bg-white border border-[#E6DFD3] rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-2">
                    {ACTIVITY_PERIODS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setLogPeriod(p.id)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                          logPeriod === p.id
                            ? "bg-[#0E4D4A] text-white border-[#0E4D4A]"
                            : "bg-[#FAF8F4] text-[#1C2428] border-[#E6DFD3] hover:border-[#0E4D4A]"
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[#E6DFD3] bg-[#FAF8F4]">
                    <Search className="w-4 h-4 text-[#5A656C]" />
                    <input
                      value={logSearch}
                      onChange={(e) => setLogSearch(e.target.value)}
                      placeholder="Search activity..."
                      className="text-xs bg-transparent outline-none"
                    />
                  </div>
                </div>

                {logPeriod === "custom" && (
                  <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#EFECE4]">
                    <Calendar className="w-4 h-4 text-[#0E4D4A]" />
                    <input
                      type="date"
                      value={customStart}
                      onChange={(e) => setCustomStart(e.target.value)}
                      className="px-3 py-1.5 text-xs border border-[#E6DFD3] rounded-lg"
                    />
                    <span className="text-xs text-[#5A656C]">to</span>
                    <input
                      type="date"
                      value={customEnd}
                      onChange={(e) => setCustomEnd(e.target.value)}
                      className="px-3 py-1.5 text-xs border border-[#E6DFD3] rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={loadActivityLogs}
                      className="px-4 py-1.5 rounded-full bg-[#D95D39] text-white text-xs font-semibold cursor-pointer"
                    >
                      Apply Range
                    </button>
                  </div>
                )}
              </div>

              <div className="bg-white border border-[#E6DFD3] rounded-2xl overflow-x-auto">
                <table className="w-full text-sm text-left min-w-[680px]">
                  <thead className="bg-[#FAF8F4] border-b border-[#E6DFD3] text-xs uppercase text-[#5A656C]">
                    <tr>
                      <th className="p-4">Timestamp</th>
                      <th className="p-4">Actor</th>
                      <th className="p-4">Action</th>
                      <th className="p-4">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFECE4]">
                    {activityLogs.length === 0 ? (
                      <tr>
                        <td colSpan="4" className="p-10 text-center text-[#5A656C]">
                          No activity logs match this date range.
                        </td>
                      </tr>
                    ) : (
                      activityLogs.map((log) => (
                        <tr key={log.id} className="hover:bg-[#FAF8F4]/70">
                          <td className="p-4 text-xs text-[#5A656C] whitespace-nowrap">
                            {new Date(log.created_at).toLocaleString()}
                          </td>
                          <td className="p-4 text-xs font-semibold text-[#0E4D4A]">
                            {log.actor_email}
                          </td>
                          <td className="p-4">
                            <span className="px-2.5 py-0.5 rounded-full bg-[#F6EFE2] text-[#0E4D4A] text-[11px] font-semibold capitalize">
                              {log.action.replaceAll("_", " ")}
                            </span>
                          </td>
                          <td className="p-4 text-xs text-[#1C2428]">{log.description}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* UNIFIED USERS & PROVIDERS HUB (All Users | All Providers | Pending Verifications) */}
          {activeTab === "users" && (
            <div className="space-y-5">
              {/* Sub-tab switcher */}
              <div className="bg-white border border-[#E6DFD3] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: "all_users", label: `All Users (${users.length})` },
                    { id: "all_providers", label: `All Providers (${providers.length})` },
                    { id: "pending_verifications", label: `Pending Verifications (${pendingVerifications.length})` },
                  ].map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => setUserSubTab(sub.id)}
                      className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                        userSubTab === sub.id
                          ? "bg-[#0E4D4A] text-white"
                          : "bg-[#FAF8F4] text-[#1C2428] border border-[#E6DFD3] hover:border-[#0E4D4A]"
                      }`}
                    >
                      {sub.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setShowProviderModal(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#D95D39] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> Add Provider
                  </button>
                  {user.role === "super_admin" && (
                    <button
                      type="button"
                      onClick={() => setShowAdminModal(true)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0E4D4A] text-white text-xs font-semibold cursor-pointer"
                    >
                      <Plus className="w-4 h-4" /> Add Admin
                    </button>
                  )}
                </div>
              </div>

              {/* SUB-TAB 1: ALL USERS */}
              {userSubTab === "all_users" && (
                <>
                  <div className="bg-white border border-[#E6DFD3] rounded-2xl p-4 flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-2 px-3 py-2 rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] min-w-[220px]">
                      <Search className="w-4 h-4 text-[#5A656C]" />
                      <input
                        value={userSearch}
                        onChange={(e) => setUserSearch(e.target.value)}
                        placeholder="Search name or email..."
                        className="text-sm bg-transparent outline-none w-full"
                      />
                    </div>
                    <select
                      value={userRoleFilter}
                      onChange={(e) => setUserRoleFilter(e.target.value)}
                      className="px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl bg-white"
                    >
                      <option value="">All Roles</option>
                      <option value="super_admin">Super Admin</option>
                      <option value="admin">Admin</option>
                      <option value="provider">Provider</option>
                      <option value="staff">Staff</option>
                      <option value="customer">Customer</option>
                    </select>
                  </div>

                  <div className="bg-white border border-[#E6DFD3] rounded-2xl overflow-x-auto">
                    <table className="w-full text-sm text-left min-w-[680px]">
                      <thead className="bg-[#FAF8F4] border-b border-[#E6DFD3] text-xs uppercase text-[#5A656C]">
                        <tr>
                          <th className="p-4">Name</th>
                          <th className="p-4">Email</th>
                          <th className="p-4">Role</th>
                          <th className="p-4">Status</th>
                          <th className="p-4 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EFECE4]">
                        {filteredUsers.map((u) => (
                          <tr key={u.id} className="hover:bg-[#FAF8F4]/70">
                            <td className="p-4 font-semibold">
                              {u.first_name} {u.last_name}
                            </td>
                            <td className="p-4 text-[#5A656C]">{u.email}</td>
                            <td className="p-4 capitalize">{u.role.replaceAll("_", " ")}</td>
                            <td className="p-4">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <StatusBadge status={u.is_active ? "active" : "suspended"} />
                                {u.role === "provider" && !u.is_verified && (
                                  <StatusBadge status="pending" />
                                )}
                              </div>
                            </td>
                            <td className="p-4 text-right">
                              <div className="inline-flex items-center gap-1.5 justify-end">
                                {u.role === "provider" && !u.is_verified && (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      try {
                                        await adminApi.updateUser(u.id, { is_verified: true });
                                        notify("success", `Approved provider account for ${u.email}.`);
                                        loadAllData();
                                      } catch {
                                        notify("error", "Could not approve provider account.");
                                      }
                                    }}
                                    className="px-3 py-1.5 rounded-full bg-[#0E4D4A] text-white text-xs font-semibold cursor-pointer"
                                  >
                                    Approve Provider
                                  </button>
                                )}
                                {u.id !== user.id && (
                                  <button
                                    type="button"
                                    onClick={() => handleToggleUserActive(u)}
                                    className="px-3 py-1.5 rounded-full border border-[#E6DFD3] hover:border-[#0E4D4A] text-xs font-semibold cursor-pointer"
                                  >
                                    {u.is_active ? "Deactivate" : "Activate"}
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}

              {/* SUB-TAB 2: ALL PROVIDERS (Approve / Reactivate / Suspend) */}
              {userSubTab === "all_providers" && (
                <div className="space-y-3">
                  {providers.length === 0 ? (
                    <div className="bg-white border border-[#E6DFD3] rounded-2xl p-12 text-center text-sm text-[#5A656C]">
                      No providers registered yet. Click "Add Provider" above to create one.
                    </div>
                  ) : (
                    providers.map((prov) => (
                      <motion.div
                        key={prov.id}
                        whileHover={{ y: -2 }}
                        className="bg-white border border-[#E6DFD3] rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <h3 className="font-display text-lg font-semibold text-[#0E4D4A]">
                              {prov.display_name}
                            </h3>
                            <StatusBadge status={prov.verification_status} />
                          </div>
                          <p className="text-xs text-[#5A656C]">
                            {prov.user_email} - {prov.contact_phone} - {prov.district_name}, {prov.island_name}
                          </p>
                          {prov.suspension_reason && (
                            <p className="text-xs text-red-700">
                              Suspension reason: {prov.suspension_reason}
                            </p>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {prov.verification_status !== "approved" && (
                            <button
                              type="button"
                              onClick={() => handleApproveProvider(prov.id)}
                              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-[#0E4D4A] text-white text-xs font-semibold cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                            </button>
                          )}
                          {prov.verification_status !== "suspended" && (
                            <button
                              type="button"
                              onClick={() => handleSuspendProvider(prov.id)}
                              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-red-50 text-red-700 border border-red-200 text-xs font-semibold cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" /> Suspend
                            </button>
                          )}
                        </div>
                      </motion.div>
                    ))
                  )}
                </div>
              )}

              {/* SUB-TAB 3: PENDING VERIFICATIONS */}
              {userSubTab === "pending_verifications" && (
                <div className="space-y-3">
                  {verifications.length === 0 ? (
                    <div className="bg-white border border-[#E6DFD3] rounded-2xl p-12 text-center text-sm text-[#5A656C]">
                      No verification requests submitted yet.
                    </div>
                  ) : (
                    verifications.map((req) => (
                      <motion.div
                        key={req.id}
                        whileHover={{ y: -2 }}
                        className="bg-white border border-[#E6DFD3] rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2.5">
                            <h3 className="font-display text-lg font-semibold text-[#0E4D4A]">
                              {req.provider_name}
                            </h3>
                            <StatusBadge status={req.status} />
                          </div>
                          <p className="text-xs text-[#5A656C]">{req.provider_email}</p>
                          {req.submission_notes && (
                            <p className="text-xs text-[#1C2428]">Notes: {req.submission_notes}</p>
                          )}
                          {req.decision_reason && (
                            <p className="text-xs text-[#D95D39]">Reason: {req.decision_reason}</p>
                          )}
                        </div>

                        {req.status === "pending" && (
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => handleVerificationDecision(req.id, "approved")}
                              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-[#0E4D4A] text-white text-xs font-semibold cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => handleVerificationDecision(req.id, "correction_required")}
                              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-[#F6EFE2] text-[#8B5A12] border border-[#E2C290] text-xs font-semibold cursor-pointer"
                            >
                              <ShieldAlert className="w-3.5 h-3.5" /> Request Correction
                            </button>
                            <button
                              type="button"
                              onClick={() => handleVerificationDecision(req.id, "rejected")}
                              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-red-50 text-red-700 border border-red-200 text-xs font-semibold cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" /> Reject
                            </button>
                          </div>
                        )}
                      </motion.div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {/* PAYMENTS & DEPOSITS VERIFICATION TAB */}
          {activeTab === "payments" && (
            <div className="space-y-4">
              {payments.length === 0 ? (
                <div className="bg-white border border-[#E6DFD3] rounded-2xl p-12 text-center text-sm text-[#5A656C]">
                  No payments submitted yet.
                </div>
              ) : (
                payments.map((pay) => (
                  <motion.div
                    key={pay.id}
                    whileHover={{ y: -2 }}
                    className="bg-white border border-[#E6DFD3] rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="font-mono text-sm font-bold text-[#0E4D4A]">
                          {pay.transaction_reference}
                        </span>
                        <StatusBadge status={pay.status} />
                      </div>
                      <p className="text-xs text-[#5A656C]">
                        Booking {pay.booking_reference} - {pay.customer_email} - Provider: {pay.provider_name}
                      </p>
                      <p className="text-xs text-[#1C2428]">
                        Total Paid: <strong>{formatMoney(pay.total_paid, pay.currency)}</strong> (Rental:{" "}
                        {formatMoney(pay.rental_amount, pay.currency)}, Deposit:{" "}
                        {formatMoney(pay.security_deposit_amount, pay.currency)}, Commission:{" "}
                        {formatMoney(pay.commission_amount, pay.currency)})
                      </p>
                    </div>
                    {pay.status === "pending_verification" && (
                      <div className="flex gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleVerifyPayment(pay.id, "verify")}
                          className="px-4 py-2 rounded-full bg-[#0E4D4A] text-white text-xs font-semibold cursor-pointer"
                        >
                          Verify & Confirm Booking
                        </button>
                        <button
                          type="button"
                          onClick={() => handleVerifyPayment(pay.id, "reject")}
                          className="px-4 py-2 rounded-full bg-red-50 text-red-700 border border-red-200 text-xs font-semibold cursor-pointer"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </motion.div>
                ))
              )}
            </div>
          )}

          {/* LISTINGS TAB */}
          {activeTab === "listings" && (
            <div className="space-y-4">
              <div className="flex gap-2 flex-wrap">
                {["", "pending_approval", "approved", "rejected", "suspended"].map((st) => (
                  <button
                    key={st || "all"}
                    type="button"
                    onClick={() => setListingStatusFilter(st)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                      listingStatusFilter === st
                        ? "bg-[#0E4D4A] text-white border-[#0E4D4A]"
                        : "bg-white text-[#1C2428] border-[#E6DFD3]"
                    }`}
                  >
                    {st ? st.replaceAll("_", " ") : "All Statuses"}
                  </button>
                ))}
              </div>

              {filteredListings.length === 0 ? (
                <div className="bg-white border border-[#E6DFD3] rounded-2xl p-12 text-center text-sm text-[#5A656C]">
                  No listings found for this filter.
                </div>
              ) : (
                filteredListings.map((asset) => (
                  <motion.div
                    key={asset.id}
                    whileHover={{ y: -2 }}
                    className="bg-white border border-[#E6DFD3] rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-display text-lg font-semibold text-[#0E4D4A]">
                          {asset.title}
                        </h3>
                        <StatusBadge status={asset.status} />
                        {asset.is_featured && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F6EFE2] text-[#0E4D4A] text-[11px] font-semibold">
                            <Star className="w-3 h-3" /> Featured
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#5A656C]">
                        {asset.category_name} - {asset.asset_type_name} - Provider: {asset.provider_name} - Responsible:{" "}
                        <strong className="text-[#1C2428]">
                          {asset.responsible_person || asset.provider_name}
                        </strong>{" "}
                        -{" "}
                        <strong className="text-[#0E4D4A]">
                          {formatMoney(asset.price_amount, asset.currency)}
                        </strong>
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleListingDecision(asset.id, "approved", false)}
                        className="px-3.5 py-2 rounded-full bg-[#0E4D4A] text-white text-xs font-semibold cursor-pointer"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => handleListingDecision(asset.id, "approved", true)}
                        className="px-3.5 py-2 rounded-full bg-[#D95D39] text-white text-xs font-semibold cursor-pointer"
                      >
                        Approve & Feature
                      </button>
                      <button
                        type="button"
                        onClick={() => handleListingDecision(asset.id, "rejected", false)}
                        className="px-3.5 py-2 rounded-full bg-red-50 text-red-700 border border-red-200 text-xs font-semibold cursor-pointer"
                      >
                        Reject
                      </button>
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          )}

          {/* RESULT REPORT & PDF EXPORT TAB */}
          {activeTab === "reports" && (
            <div className="space-y-6">
              <div className="bg-white border border-[#E6DFD3] rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#0E4D4A]">
                    Platform Result Report & PDF Export
                  </h2>
                  <p className="text-xs text-[#5A656C] mt-1">
                    Live summary and detailed result report from your PostgreSQL database. Export directly to PDF.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const win = window.open("", "_blank", "width=960,height=720");
                    if (!win) {
                      notify("error", "Please allow popups to export the PDF report.");
                      return;
                    }
                    const generatedAt = new Date().toLocaleString();
                    const regionalRows = (platformReport?.regional_performance || [])
                      .map(
                        (r) =>
                          `<tr><td>${r.region__name} (${r.island__name})</td><td style="text-align:right;font-weight:600">${r.listings_count}</td></tr>`
                      )
                      .join("");
                    const categoryRows = (platformReport?.category_performance || [])
                      .map(
                        (c) =>
                          `<tr><td>${c.category__name}</td><td style="text-align:right;font-weight:600">${c.listings_count}</td></tr>`
                      )
                      .join("");
                    const bookingRows = bookings
                      .slice(0, 50)
                      .map(
                        (b) =>
                          `<tr><td>${b.booking_reference}</td><td>${b.asset_title || "-"}</td><td>${b.customer_email || "-"}</td><td>${b.start_date} to ${b.end_date}</td><td style="text-align:right">${formatMoney(b.total_amount, b.currency)}</td><td>${(b.status || "").replaceAll("_", " ")}</td></tr>`
                      )
                      .join("");

                    win.document.write(`<!DOCTYPE html>
<html>
<head>
  <title>RentZanzibar Result Report - PDF</title>
  <style>
    body { font-family: Arial, sans-serif; color: #1C2428; margin: 32px; }
    .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid #0E4D4A; padding-bottom: 14px; margin-bottom: 24px; }
    .brand { font-size: 24px; font-weight: 700; color: #0E4D4A; }
    .brand span { color: #D95D39; }
    .meta { font-size: 12px; color: #5A656C; text-align: right; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 24px; }
    .kpi { border: 1px solid #E6DFD3; border-radius: 10px; padding: 12px; background: #FAF8F4; }
    .kpi-label { font-size: 10px; text-transform: uppercase; color: #5A656C; font-weight: 700; }
    .kpi-val { font-size: 18px; font-weight: 700; color: #0E4D4A; margin-top: 4px; }
    h3 { color: #0E4D4A; font-size: 15px; margin: 20px 0 8px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 16px; }
    th, td { border: 1px solid #E6DFD3; padding: 8px 10px; text-align: left; }
    th { background: #0E4D4A; color: #FFFFFF; font-size: 11px; text-transform: uppercase; }
    tr:nth-child(even) { background: #FAF8F4; }
    .footer { margin-top: 28px; font-size: 11px; color: #5A656C; border-top: 1px solid #E6DFD3; padding-top: 10px; display: flex; justify-content: space-between; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">Rent<span>Zanzibar</span></div>
      <div style="font-size:12px;color:#5A656C;">Official Platform Result Report (Unguja & Pemba)</div>
    </div>
    <div class="meta">
      <div>Generated: ${generatedAt}</div>
      <div>Prepared by: ${user.first_name} ${user.last_name} (${user.email})</div>
    </div>
  </div>

  <div class="kpis">
    <div class="kpi"><div class="kpi-label">Verified Providers</div><div class="kpi-val">${platformReport?.verified_providers ?? 0}</div></div>
    <div class="kpi"><div class="kpi-label">Approved Listings</div><div class="kpi-val">${platformReport?.approved_listings ?? 0}</div></div>
    <div class="kpi"><div class="kpi-label">Verified Payments</div><div class="kpi-val">${formatMoney(platformReport?.verified_payments_total || 0)}</div></div>
    <div class="kpi"><div class="kpi-label">Platform Commissions</div><div class="kpi-val">${formatMoney(platformReport?.platform_commissions_total || 0)}</div></div>
  </div>

  <h3>Regional Performance (Approved Listings)</h3>
  <table>
    <thead><tr><th>Region & Island</th><th style="text-align:right">Approved Listings</th></tr></thead>
    <tbody>${regionalRows || '<tr><td colspan="2">No approved listings recorded yet.</td></tr>'}</tbody>
  </table>

  <h3>Category Performance</h3>
  <table>
    <thead><tr><th>Category</th><th style="text-align:right">Approved Listings</th></tr></thead>
    <tbody>${categoryRows || '<tr><td colspan="2">No category data recorded yet.</td></tr>'}</tbody>
  </table>

  <h3>Bookings Result Report</h3>
  <table>
    <thead><tr><th>Reference</th><th>Asset</th><th>Customer</th><th>Dates</th><th style="text-align:right">Total</th><th>Status</th></tr></thead>
    <tbody>${bookingRows || '<tr><td colspan="6">No bookings recorded yet.</td></tr>'}</tbody>
  </table>

  <div class="footer">
    <span>Copyright (c) 2026 RentZanzibar - Zanzibar Rental Marketplace</span>
    <span>Official Result Report (PDF)</span>
  </div>
</body>
</html>`);
                    win.document.close();
                    win.focus();
                    setTimeout(() => win.print(), 300);
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0E4D4A] hover:bg-[#093634] text-white text-xs font-semibold cursor-pointer"
                >
                  <Download className="w-4 h-4" /> Export Result Report (PDF)
                </button>
              </div>

              {platformReport && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                      { label: "Verified Providers", value: platformReport.verified_providers },
                      { label: "Approved Listings", value: platformReport.approved_listings },
                      { label: "Verified Payments", value: formatMoney(platformReport.verified_payments_total) },
                      { label: "Platform Commissions", value: formatMoney(platformReport.platform_commissions_total) },
                    ].map((s) => (
                      <div key={s.label} className="bg-white border border-[#E6DFD3] rounded-2xl p-5">
                        <p className="text-xs font-semibold uppercase text-[#5A656C]">{s.label}</p>
                        <p className="font-display text-2xl font-semibold text-[#0E4D4A] mt-1">
                          {s.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="bg-white border border-[#E6DFD3] rounded-2xl p-6">
                      <h3 className="font-display text-lg font-semibold text-[#0E4D4A] mb-3">
                        Regional Performance (Approved Listings)
                      </h3>
                      {platformReport.regional_performance?.length === 0 ? (
                        <p className="text-xs text-[#5A656C]">No approved listings yet.</p>
                      ) : (
                        <div className="space-y-2">
                          {platformReport.regional_performance.map((r) => (
                            <div
                              key={`${r.island__name}-${r.region__name}`}
                              className="flex items-center justify-between text-sm p-2.5 rounded-xl bg-[#FAF8F4]"
                            >
                              <span>{r.region__name} ({r.island__name})</span>
                              <strong className="text-[#0E4D4A]">{r.listings_count}</strong>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="bg-white border border-[#E6DFD3] rounded-2xl p-6">
                      <h3 className="font-display text-lg font-semibold text-[#0E4D4A] mb-3">
                        Category Performance & Open Complaints ({complaints.filter((c) => c.status === "open").length})
                      </h3>
                      {platformReport.category_performance?.length === 0 ? (
                        <p className="text-xs text-[#5A656C]">No approved listings yet.</p>
                      ) : (
                        <div className="space-y-2">
                          {platformReport.category_performance.map((c) => (
                            <div
                              key={c.category__name}
                              className="flex items-center justify-between text-sm p-2.5 rounded-xl bg-[#FAF8F4]"
                            >
                              <span>{c.category__name}</span>
                              <strong className="text-[#0E4D4A]">{c.listings_count}</strong>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Detailed Bookings Result Report Table */}
                  <div className="bg-white border border-[#E6DFD3] rounded-2xl overflow-x-auto">
                    <div className="px-6 py-4 border-b border-[#EFECE4] flex items-center justify-between">
                      <h3 className="font-display text-lg font-semibold text-[#0E4D4A]">
                        Detailed Bookings Result Report
                      </h3>
                      <span className="text-xs text-[#5A656C]">
                        Total Records: {bookings.length}
                      </span>
                    </div>
                    <table className="w-full text-sm text-left min-w-[680px]">
                      <thead className="bg-[#FAF8F4] border-b border-[#E6DFD3] text-xs uppercase text-[#5A656C]">
                        <tr>
                          <th className="p-3.5">Reference</th>
                          <th className="p-3.5">Asset</th>
                          <th className="p-3.5">Customer</th>
                          <th className="p-3.5">Dates</th>
                          <th className="p-3.5">Total</th>
                          <th className="p-3.5">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EFECE4]">
                        {bookings.length === 0 ? (
                          <tr>
                            <td colSpan="6" className="p-8 text-center text-xs text-[#5A656C]">
                              No booking results recorded yet.
                            </td>
                          </tr>
                        ) : (
                          bookings.map((b) => (
                            <tr key={b.id} className="hover:bg-[#FAF8F4]/70">
                              <td className="p-3.5 font-mono text-xs font-semibold text-[#0E4D4A]">
                                {b.booking_reference}
                              </td>
                              <td className="p-3.5 font-medium">{b.asset_title}</td>
                              <td className="p-3.5 text-[#5A656C]">{b.customer_email}</td>
                              <td className="p-3.5 text-xs">
                                {b.start_date} to {b.end_date}
                              </td>
                              <td className="p-3.5 font-semibold">
                                {formatMoney(b.total_amount, b.currency)}
                              </td>
                              <td className="p-3.5">
                                <StatusBadge status={b.status} />
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          )}

          {/* BOOKINGS TAB */}
          {activeTab === "bookings" && (
            <div className="bg-white border border-[#E6DFD3] rounded-2xl overflow-x-auto">
              <table className="w-full text-sm text-left min-w-[760px]">
                <thead className="bg-[#FAF8F4] border-b border-[#E6DFD3] text-xs uppercase text-[#5A656C]">
                  <tr>
                    <th className="p-4">Reference</th>
                    <th className="p-4">Asset</th>
                    <th className="p-4">Customer</th>
                    <th className="p-4">Dates</th>
                    <th className="p-4">Qty</th>
                    <th className="p-4">Total</th>
                    <th className="p-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE4]">
                  {bookings.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="p-10 text-center text-[#5A656C]">
                        No bookings recorded yet.
                      </td>
                    </tr>
                  ) : (
                    bookings.map((b) => (
                      <tr key={b.id} className="hover:bg-[#FAF8F4]/70">
                        <td className="p-4 font-mono text-xs font-semibold text-[#0E4D4A]">
                          {b.booking_reference}
                        </td>
                        <td className="p-4 font-medium">{b.asset_title}</td>
                        <td className="p-4 text-[#5A656C]">{b.customer_email}</td>
                        <td className="p-4 text-xs">
                          {b.start_date} to {b.end_date}
                        </td>
                        <td className="p-4">{b.quantity}</td>
                        <td className="p-4 font-semibold">
                          {formatMoney(b.total_amount, b.currency)}
                        </td>
                        <td className="p-4">
                          <StatusBadge status={b.status} />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* CATEGORIES TAB */}
          {activeTab === "categories" && (
            <div className="space-y-6">
              <form
                onSubmit={handleAddAssetType}
                className="bg-white border border-[#E6DFD3] rounded-2xl p-5 flex flex-wrap items-end gap-3"
              >
                <div className="flex-1 min-w-[180px]">
                  <label className="block text-xs font-semibold mb-1">Category</label>
                  <select
                    required
                    value={newAssetType.category}
                    onChange={(e) =>
                      setNewAssetType((p) => ({ ...p, category: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl bg-white"
                  >
                    <option value="">Select Category</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div className="flex-1 min-w-[180px]">
                  <label className="block text-xs font-semibold mb-1">New Asset Type Name</label>
                  <input
                    required
                    value={newAssetType.name}
                    onChange={(e) =>
                      setNewAssetType((p) => ({ ...p, name: e.target.value }))
                    }
                    placeholder="e.g. Boat, Solar Inverter"
                    className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Tracking Mode</label>
                  <select
                    value={newAssetType.tracking_mode}
                    onChange={(e) =>
                      setNewAssetType((p) => ({ ...p, tracking_mode: e.target.value }))
                    }
                    className="px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl bg-white"
                  >
                    <option value="individual">Individual</option>
                    <option value="quantity">Quantity-Based</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-full bg-[#0E4D4A] text-white text-xs font-semibold cursor-pointer"
                >
                  Add Asset Type
                </button>
              </form>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="bg-white border border-[#E6DFD3] rounded-2xl p-5"
                  >
                    <h3 className="font-display text-lg font-semibold text-[#0E4D4A] mb-2">
                      {cat.name}
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      {(cat.asset_types || []).map((at) => (
                        <span
                          key={at.id}
                          className="px-2.5 py-1 rounded-full bg-[#FAF8F4] border border-[#E6DFD3] text-xs"
                        >
                          {at.name} ({at.tracking_mode === "quantity" ? "Qty" : "Single"})
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* LOCATIONS TAB */}
          {activeTab === "locations" && (
            <div className="space-y-6">
              <form
                onSubmit={handleAddShehia}
                className="bg-white border border-[#E6DFD3] rounded-2xl p-5 flex flex-wrap items-end gap-3"
              >
                <div className="flex-1 min-w-[200px]">
                  <label className="block text-xs font-semibold mb-1">District (Wilaya)</label>
                  <select
                    required
                    value={newShehia.district}
                    onChange={(e) =>
                      setNewShehia((p) => ({ ...p, district: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl bg-white"
                  >
                    <option value="">Select District</option>
                    {districts.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.region_name}, {d.island_name})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex-1 min-w-[200px]">
                  <label className="block text-xs font-semibold mb-1">New Shehia Name</label>
                  <input
                    required
                    value={newShehia.name}
                    onChange={(e) =>
                      setNewShehia((p) => ({ ...p, name: e.target.value }))
                    }
                    placeholder="Enter official Shehia name"
                    className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-full bg-[#0E4D4A] text-white text-xs font-semibold cursor-pointer"
                >
                  Add Shehia
                </button>
              </form>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white border border-[#E6DFD3] rounded-2xl p-5">
                  <p className="text-xs uppercase font-semibold text-[#5A656C]">Islands</p>
                  <p className="font-display text-2xl font-semibold text-[#0E4D4A] mt-1">
                    {islands.map((i) => i.name).join(" & ") || "Unguja & Pemba"}
                  </p>
                </div>
                <div className="bg-white border border-[#E6DFD3] rounded-2xl p-5">
                  <p className="text-xs uppercase font-semibold text-[#5A656C]">Districts</p>
                  <p className="font-display text-2xl font-semibold text-[#0E4D4A] mt-1">
                    {districts.length}
                  </p>
                </div>
                <div className="bg-white border border-[#E6DFD3] rounded-2xl p-5">
                  <p className="text-xs uppercase font-semibold text-[#5A656C]">Shehias</p>
                  <p className="font-display text-2xl font-semibold text-[#0E4D4A] mt-1">
                    {shehias.length}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* PROFILE & SECURITY TAB */}
          {activeTab === "profile" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <form
                onSubmit={handleUpdateProfile}
                className="bg-white border border-[#E6DFD3] rounded-2xl p-6 space-y-4"
              >
                <h2 className="font-display text-xl font-semibold text-[#0E4D4A]">
                  Administrator Profile
                </h2>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">First Name</label>
                    <input
                      value={profileForm.first_name}
                      onChange={(e) =>
                        setProfileForm((p) => ({ ...p, first_name: e.target.value }))
                      }
                      className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Last Name</label>
                    <input
                      value={profileForm.last_name}
                      onChange={(e) =>
                        setProfileForm((p) => ({ ...p, last_name: e.target.value }))
                      }
                      className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Phone Number</label>
                  <input
                    value={profileForm.phone_number}
                    onChange={(e) =>
                      setProfileForm((p) => ({ ...p, phone_number: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-full bg-[#0E4D4A] text-white text-xs font-semibold cursor-pointer"
                >
                  Save Profile
                </button>
              </form>

              <form
                onSubmit={handleChangePassword}
                className="bg-white border border-[#E6DFD3] rounded-2xl p-6 space-y-4"
              >
                <h2 className="font-display text-xl font-semibold text-[#0E4D4A]">
                  Change Password
                </h2>
                <div>
                  <label className="block text-xs font-semibold mb-1">Current Password</label>
                  <PasswordInput
                    name="current_password"
                    required
                    value={pwForm.current_password}
                    onChange={(e) =>
                      setPwForm((p) => ({ ...p, current_password: e.target.value }))
                    }
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">New Password</label>
                  <PasswordInput
                    name="new_password"
                    required
                    value={pwForm.new_password}
                    onChange={(e) =>
                      setPwForm((p) => ({ ...p, new_password: e.target.value }))
                    }
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Confirm New Password</label>
                  <PasswordInput
                    name="confirm_new_password"
                    required
                    value={pwForm.confirm_new_password}
                    onChange={(e) =>
                      setPwForm((p) => ({ ...p, confirm_new_password: e.target.value }))
                    }
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-full bg-[#D95D39] text-white text-xs font-semibold cursor-pointer"
                >
                  Update Password
                </button>
              </form>
            </div>
          )}
        </main>
        <footer className="border-t border-[#E6DFD3] bg-white/80 px-6 py-3 flex items-center justify-between text-xs text-[#5A656C]">
          <span>Copyright © {new Date().getFullYear()} RentZanzibar</span>
          <span>Version 1.0.0</span>
        </footer>
      </div>

      {/* Add Provider Modal (Admin / Super Admin) */}
      <AnimatePresence>
        {showProviderModal && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 my-8"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-semibold text-[#0E4D4A]">
                  Add New Rental Provider
                </h2>
                <button
                  type="button"
                  onClick={() => setShowProviderModal(false)}
                  className="p-1 text-[#5A656C]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleCreateProvider} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <input
                    required
                    placeholder="First Name"
                    value={newProvider.first_name}
                    onChange={(e) => setNewProvider((p) => ({ ...p, first_name: e.target.value }))}
                    className="px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl"
                  />
                  <input
                    required
                    placeholder="Last Name"
                    value={newProvider.last_name}
                    onChange={(e) => setNewProvider((p) => ({ ...p, last_name: e.target.value }))}
                    className="px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl"
                  />
                </div>
                <input
                  type="email"
                  required
                  placeholder="Provider Email"
                  value={newProvider.email}
                  onChange={(e) => setNewProvider((p) => ({ ...p, email: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl"
                />
                <PasswordInput
                  name="provider_password"
                  required
                  placeholder="Temporary Password"
                  value={newProvider.password}
                  onChange={(e) => setNewProvider((p) => ({ ...p, password: e.target.value }))}
                />
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={newProvider.provider_type}
                    onChange={(e) => setNewProvider((p) => ({ ...p, provider_type: e.target.value }))}
                    className="px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl bg-white"
                  >
                    <option value="individual">Individual</option>
                    <option value="business">Business</option>
                  </select>
                  <input
                    required
                    placeholder="Public Display Name"
                    value={newProvider.display_name}
                    onChange={(e) => setNewProvider((p) => ({ ...p, display_name: e.target.value }))}
                    className="px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl"
                  />
                </div>
                {newProvider.provider_type === "business" && (
                  <input
                    required
                    placeholder="Registered Business Name"
                    value={newProvider.business_name}
                    onChange={(e) => setNewProvider((p) => ({ ...p, business_name: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl"
                  />
                )}
                <input
                  required
                  placeholder="Contact Phone (+255...)"
                  value={newProvider.contact_phone}
                  onChange={(e) => setNewProvider((p) => ({ ...p, contact_phone: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl"
                />
                <div className="grid grid-cols-3 gap-2">
                  <select
                    required
                    value={newProvider.island}
                    onChange={(e) =>
                      setNewProvider((p) => ({ ...p, island: e.target.value, region: "", district: "" }))
                    }
                    className="px-2.5 py-2 text-xs border border-[#E6DFD3] rounded-xl bg-white"
                  >
                    <option value="">Island *</option>
                    {islands.map((i) => (
                      <option key={i.id} value={i.id}>{i.name}</option>
                    ))}
                  </select>
                  <select
                    required
                    value={newProvider.region}
                    onChange={(e) =>
                      setNewProvider((p) => ({ ...p, region: e.target.value, district: "" }))
                    }
                    className="px-2.5 py-2 text-xs border border-[#E6DFD3] rounded-xl bg-white"
                  >
                    <option value="">Region *</option>
                    {regions
                      .filter((r) => !newProvider.island || String(r.island) === String(newProvider.island))
                      .map((r) => (
                        <option key={r.id} value={r.id}>{r.name}</option>
                      ))}
                  </select>
                  <select
                    required
                    value={newProvider.district}
                    onChange={(e) => setNewProvider((p) => ({ ...p, district: e.target.value }))}
                    className="px-2.5 py-2 text-xs border border-[#E6DFD3] rounded-xl bg-white"
                  >
                    <option value="">District *</option>
                    {districts
                      .filter((d) => !newProvider.region || String(d.region) === String(newProvider.region))
                      .map((d) => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                  </select>
                </div>
                <label className="flex items-center gap-2 text-xs font-medium text-[#1C2428]">
                  <input
                    type="checkbox"
                    checked={newProvider.auto_approve}
                    onChange={(e) =>
                      setNewProvider((p) => ({ ...p, auto_approve: e.target.checked }))
                    }
                    className="accent-[#0E4D4A]"
                  />
                  Approve provider immediately
                </label>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-full bg-[#D95D39] text-white text-sm font-semibold cursor-pointer"
                >
                  Create Provider
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Create Administrator Modal (Super Admin Only) */}
      <AnimatePresence>
        {showAdminModal && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-semibold text-[#0E4D4A]">
                  Create Administrator Account
                </h2>
                <button
                  type="button"
                  onClick={() => setShowAdminModal(false)}
                  className="p-1 text-[#5A656C]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleCreateAdmin} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <input
                    required
                    placeholder="First Name"
                    value={newAdmin.first_name}
                    onChange={(e) => setNewAdmin((p) => ({ ...p, first_name: e.target.value }))}
                    className="px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl"
                  />
                  <input
                    required
                    placeholder="Last Name"
                    value={newAdmin.last_name}
                    onChange={(e) => setNewAdmin((p) => ({ ...p, last_name: e.target.value }))}
                    className="px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl"
                  />
                </div>
                <input
                  type="email"
                  required
                  placeholder="Admin Email"
                  value={newAdmin.email}
                  onChange={(e) => setNewAdmin((p) => ({ ...p, email: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl"
                />
                <input
                  placeholder="Phone Number"
                  value={newAdmin.phone_number}
                  onChange={(e) => setNewAdmin((p) => ({ ...p, phone_number: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl"
                />
                <PasswordInput
                  name="password"
                  required
                  placeholder="Strong Password"
                  value={newAdmin.password}
                  onChange={(e) => setNewAdmin((p) => ({ ...p, password: e.target.value }))}
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-full bg-[#0E4D4A] text-white text-sm font-semibold cursor-pointer"
                >
                  Create Administrator
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
