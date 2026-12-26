import { useCallback, useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import {
  Bell,
  Building2,
  CalendarCheck2,
  CheckCircle2,
  ChevronDown,
  ImagePlus,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Pencil,
  Plus,
  Receipt,
  RefreshCw,
  Shield,
  Sparkles,
  Trash2,
  User,
  Users,
  Wrench,
  X,
} from "lucide-react";
import PasswordInput from "../components/PasswordInput";
import { useAuth } from "../context/AuthContext";
import { authApi, marketplaceApi } from "../services/marketplace";
import { providerApi } from "../services/providerApi";
import { formatMoney } from "../utils/translations";

const SIDEBAR_GROUPS = [
  {
    heading: "WORKSPACE",
    items: [
      { id: "overview", label: "Dashboard", icon: LayoutDashboard },
      { id: "notifications", label: "Notifications", icon: Bell },
    ],
  },
  {
    heading: "RENTAL OPERATIONS",
    items: [
      { id: "assets", label: "My Assets & Photos", icon: Package },
      { id: "bookings", label: "Bookings & Handover", icon: CalendarCheck2 },
      { id: "expenses", label: "Expenses & Maintenance", icon: Wrench },
    ],
  },
  {
    heading: "TEAM & ACCOUNT",
    items: [
      { id: "staff", label: "Staff Permissions", icon: Users, ownerOnly: true },
      { id: "profile", label: "My Profile", icon: User },
    ],
  },
];

const NAV_ITEMS = SIDEBAR_GROUPS.flatMap((g) => g.items);

const STAFF_PERMISSIONS = [
  { key: "can_view_assets", label: "View Assets" },
  { key: "can_add_assets", label: "Add Assets" },
  { key: "can_update_assets", label: "Update Assets" },
  { key: "can_manage_bookings", label: "Manage Bookings" },
  { key: "can_view_customers", label: "View Customers" },
  { key: "can_record_expenses", label: "Record Expenses" },
  { key: "can_view_payments", label: "View Payments" },
  { key: "can_manage_maintenance", label: "Manage Maintenance" },
];

export default function ProviderDashboardPage() {
  const { user, setUser, loading, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [desktopSidebarCollapsed, setDesktopSidebarCollapsed] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState(null);

  const [summary, setSummary] = useState(null);
  const [assets, setAssets] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [maintenance, setMaintenance] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [notifications, setNotifications] = useState([]);

  // Reference data for Add Asset modal
  const [categories, setCategories] = useState([]);
  const [islands, setIslands] = useState([]);
  const [regions, setRegions] = useState([]);
  const [districts, setDistricts] = useState([]);

  // Add / Edit Asset modal (supports multiple photos, multi-category & responsible person)
  const [assetCategoryFilter, setAssetCategoryFilter] = useState("");
  const [showAssetModal, setShowAssetModal] = useState(false);
  const [editingAsset, setEditingAsset] = useState(null);
  const [assetFiles, setAssetFiles] = useState([]);
  const [newAsset, setNewAsset] = useState({
    category: "",
    asset_type: "",
    title: "",
    description: "",
    island: "",
    region: "",
    district: "",
    price_amount: "",
    currency: "TZS",
    pricing_period: "daily",
    security_deposit: "0",
    total_quantity: 1,
    rental_conditions: "",
    responsible_staff: "",
    responsible_person_name: "",
    submit_for_approval: true,
  });

  // Expense & Maintenance forms
  const [expForm, setExpForm] = useState({
    title: "",
    category: "fuel",
    amount: "",
    expense_date: new Date().toISOString().slice(0, 10),
    asset: "",
  });
  const [maintForm, setMaintForm] = useState({
    asset: "",
    title: "",
    start_date: new Date().toISOString().slice(0, 10),
    end_date: new Date().toISOString().slice(0, 10),
    cost_amount: "0",
  });

  // Add Staff modal
  const [showStaffModal, setShowStaffModal] = useState(false);
  const [newStaff, setNewStaff] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone_number: "",
    password: "",
    job_title: "",
    can_view_assets: true,
    can_manage_bookings: true,
    can_manage_maintenance: false,
    can_record_expenses: false,
  });

  // Profile & password
  const [profileForm, setProfileForm] = useState({
    first_name: "",
    last_name: "",
    phone_number: "",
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
      });
    }
  }, [user]);

  const loadAll = useCallback(async () => {
    setRefreshing(true);
    const results = await Promise.allSettled([
      providerApi.getSummary(),
      providerApi.getMyAssets({ page_size: 50 }),
      providerApi.getBookings({ page_size: 50 }),
      providerApi.getExpenses(),
      providerApi.getMaintenance(),
      providerApi.getStaff(),
      providerApi.getNotifications(),
      marketplaceApi.getCategories(),
      marketplaceApi.getIslands(),
      marketplaceApi.getRegions({ page_size: 50 }),
      marketplaceApi.getDistricts({ page_size: 50 }),
    ]);

    const val = (i, fallback) =>
      results[i].status === "fulfilled"
        ? results[i].value.data.results || results[i].value.data || fallback
        : fallback;

    setSummary(results[0].status === "fulfilled" ? results[0].value.data : null);
    setAssets(val(1, []));
    setBookings(val(2, []));
    setExpenses(val(3, []));
    setMaintenance(val(4, []));
    setStaffList(val(5, []));
    setNotifications(val(6, []));
    setCategories(val(7, []));
    setIslands(val(8, []));
    setRegions(val(9, []));
    setDistricts(val(10, []));
    setRefreshing(false);
  }, []);

  useEffect(() => {
    if (isAuthenticated && (user?.role === "provider" || user?.role === "staff")) {
      loadAll();
    }
  }, [isAuthenticated, user, loadAll]);

  if (loading) return null;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user.role !== "provider" && user.role !== "staff") {
    return <Navigate to="/become-a-provider" replace />;
  }

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  const openCreateAssetModal = () => {
    setEditingAsset(null);
    setAssetFiles([]);
    setNewAsset({
      category: "",
      asset_type: "",
      title: "",
      description: "",
      island: "",
      region: "",
      district: "",
      price_amount: "",
      currency: "TZS",
      pricing_period: "daily",
      security_deposit: "0",
      total_quantity: 1,
      rental_conditions: "",
      responsible_staff: "",
      responsible_person_name: "",
      submit_for_approval: true,
    });
    setShowAssetModal(true);
  };

  const openEditAssetModal = (asset) => {
    setEditingAsset(asset);
    setAssetFiles([]);
    setNewAsset({
      category: String(asset.category || ""),
      asset_type: String(asset.asset_type || ""),
      title: asset.title || "",
      description: asset.description || "",
      island: String(asset.island || ""),
      region: String(asset.region || ""),
      district: String(asset.district || ""),
      price_amount: String(asset.price_amount || ""),
      currency: asset.currency || "TZS",
      pricing_period: asset.pricing_period || "daily",
      security_deposit: String(asset.security_deposit || "0"),
      total_quantity: asset.total_quantity || 1,
      rental_conditions: asset.rental_conditions || "",
      responsible_staff: asset.responsible_staff ? String(asset.responsible_staff) : "",
      responsible_person_name: asset.responsible_person_name || "",
      submit_for_approval: true,
    });
    setShowAssetModal(true);
  };

  const handleSaveAsset = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...newAsset,
        available_quantity: Number(newAsset.total_quantity || 1),
        responsible_staff: newAsset.responsible_staff ? Number(newAsset.responsible_staff) : null,
      };
      const res = editingAsset
        ? await providerApi.updateAsset(editingAsset.id, payload)
        : await providerApi.createAsset(payload);
      const savedAssetId = res.data.id;

      // Upload one or more selected photographs sequentially
      for (let i = 0; i < assetFiles.length; i++) {
        const fd = new FormData();
        fd.append("image", assetFiles[i]);
        fd.append("is_primary", String(!editingAsset && i === 0));
        fd.append("display_order", String(i));
        await providerApi.uploadAssetImage(savedAssetId, fd);
      }

      setShowAssetModal(false);
      setEditingAsset(null);
      setAssetFiles([]);
      notify(
        "success",
        editingAsset
          ? "Rental asset updated successfully."
          : "Rental asset created and submitted for administrator approval."
      );
      loadAll();
    } catch (err) {
      const firstErr = Object.values(err.response?.data || {}).flat()[0];
      notify("error", String(firstErr || "Could not save asset."));
    }
  };

  const handleBookingDecision = async (bookingId, decision) => {
    let provider_notes = "";
    if (decision === "reject") {
      provider_notes = window.prompt("Enter reason for rejecting this booking:");
      if (!provider_notes || !provider_notes.trim()) return;
    }
    try {
      await providerApi.decideBooking(bookingId, { decision, provider_notes });
      notify("success", `Booking ${decision}d.`);
      loadAll();
    } catch (err) {
      notify("error", err.response?.data?.detail || "Could not update booking.");
    }
  };

  const handleBookingTransition = async (bookingId, nextStatus) => {
    try {
      await providerApi.transitionBooking(bookingId, { status: nextStatus });
      notify("success", `Booking moved to ${nextStatus.replaceAll("_", " ")}.`);
      loadAll();
    } catch (err) {
      notify("error", err.response?.data?.detail || "Could not update booking.");
    }
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...expForm };
      if (!payload.asset) delete payload.asset;
      await providerApi.createExpense(payload);
      setExpForm({
        title: "",
        category: "fuel",
        amount: "",
        expense_date: new Date().toISOString().slice(0, 10),
        asset: "",
      });
      notify("success", "Expense recorded.");
      loadAll();
    } catch (err) {
      notify("error", err.response?.data?.detail || "Could not record expense.");
    }
  };

  const handleAddMaintenance = async (e) => {
    e.preventDefault();
    try {
      await providerApi.createMaintenance(maintForm);
      setMaintForm({
        asset: "",
        title: "",
        start_date: new Date().toISOString().slice(0, 10),
        end_date: new Date().toISOString().slice(0, 10),
        cost_amount: "0",
      });
      notify("success", "Maintenance recorded and dates blocked automatically.");
      loadAll();
    } catch (err) {
      notify("error", err.response?.data?.detail || "Could not record maintenance.");
    }
  };

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    try {
      await providerApi.createStaff(newStaff);
      setShowStaffModal(false);
      setNewStaff({
        first_name: "",
        last_name: "",
        email: "",
        phone_number: "",
        password: "",
        job_title: "",
        can_view_assets: true,
        can_manage_bookings: true,
        can_manage_maintenance: false,
        can_record_expenses: false,
      });
      notify("success", "Staff account created.");
      loadAll();
    } catch (err) {
      const firstErr = Object.values(err.response?.data || {}).flat()[0];
      notify("error", String(firstErr || "Could not create staff member."));
    }
  };

  const handleToggleStaffPerm = async (staff, permKey) => {
    try {
      await providerApi.updateStaff(staff.id, { [permKey]: !staff[permKey] });
      loadAll();
    } catch {
      notify("error", "Could not update staff permission.");
    }
  };

  const selectedCatObj = categories.find(
    (c) => String(c.id) === String(newAsset.category)
  );
  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const initials = `${user.first_name?.[0] || "P"}${user.last_name?.[0] || ""}`.toUpperCase();

  return (
    <div className="h-screen w-screen overflow-hidden flex rz-canvas-bg text-[#1C2428]">
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-black/50 backdrop-blur-[2px] z-40 lg:hidden"
        />
      )}

      {/* Fixed Full-Height Provider Ocean Teal Sidebar (Never cuts off, never jumps) */}
      <aside
        className={`fixed lg:relative inset-y-0 left-0 z-50 h-full bg-gradient-to-b from-[#093634] via-[#0B3F3C] to-[#072A28] text-white flex flex-col justify-between shrink-0 transition-all duration-300 shadow-xl lg:shadow-none ${
          sidebarOpen ? "translate-x-0 w-64" : "-translate-x-full lg:translate-x-0"
        } ${desktopSidebarCollapsed ? "lg:w-0 lg:overflow-hidden" : "lg:w-64"}`}
      >
        <div className="p-5 overflow-y-auto flex-1">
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
                  Provider Workspace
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
                  {group.items
                    .filter((item) => !(user.role === "staff" && item.ownerOnly))
                    .map((item) => {
                      const active = activeTab === item.id;
                      return (
                        <motion.button
                          key={item.id}
                          type="button"
                          whileHover={{ x: 3 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => {
                            setActiveTab(item.id);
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
                            <span>{item.label}</span>
                          </span>
                          {item.id === "notifications" && unreadCount > 0 && (
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#E2C290] text-[#093634]">
                              {unreadCount}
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

        <div className="p-4 border-t border-white/10 bg-[#072A28]">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-[#D95D39] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" /> Log Out
          </button>
        </div>
      </aside>

      {/* Main Content Shell (Fixed Top Header + Independently Scrollable Body) */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <header className="shrink-0 z-30 bg-white/95 backdrop-blur-lg border-b border-[#E6DFD3] px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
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
                Provider Portal &gt;{" "}
                <span className="text-[#D95D39]">
                  {NAV_ITEMS.find((i) => i.id === activeTab)?.label || "Dashboard"}
                </span>
              </p>
              <h1 className="font-display text-lg sm:text-xl font-semibold text-[#0E4D4A]">
                {NAV_ITEMS.find((i) => i.id === activeTab)?.label || "Dashboard"}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={loadAll}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#E6DFD3] bg-[#FAF8F4] text-xs font-semibold text-[#0E4D4A] cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("notifications")}
              className="relative p-2.5 rounded-full border border-[#E6DFD3] bg-[#FAF8F4] text-[#0E4D4A] cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#D95D39] text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((p) => !p)}
                className="flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-full border border-[#E6DFD3] bg-[#FAF8F4] cursor-pointer"
              >
                <span className="w-8 h-8 rounded-full bg-[#0E4D4A] text-[#E2C290] text-xs font-bold flex items-center justify-center">
                  {initials}
                </span>
                <span className="hidden sm:block text-xs font-semibold">
                  {user.first_name}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[#5A656C]" />
              </button>
              <AnimatePresence>
                {profileMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    className="absolute right-0 mt-2 w-48 bg-white border border-[#E6DFD3] rounded-2xl shadow-lg p-2 z-50"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab("profile");
                        setProfileMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm hover:bg-[#FAF8F4] cursor-pointer"
                    >
                      <User className="w-4 h-4 text-[#0E4D4A]" /> My Profile
                    </button>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-[#D95D39] hover:bg-red-50 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" /> Log Out
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto flex flex-col">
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

        <main className="p-4 sm:p-8 flex-1 w-full max-w-6xl mx-auto">
          {/* OVERVIEW - Photographic Coastal Hero & Tinted Financial Summary */}
          {activeTab === "overview" && (
            <div className="space-y-6">
              {/* Photographic Zanzibar Provider Hero Banner */}
              <div className="relative rounded-3xl overflow-hidden border border-[#E2C290]/40 bg-[#093634] text-white min-h-[200px] flex items-end">
                <img
                  src="/images/cat-properties.jpg"
                  alt="Zanzibar rentals"
                  className="absolute inset-0 w-full h-full object-cover opacity-50"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#093634]/95 via-[#0E4D4A]/80 to-[#093634]/45" />
                <div className="relative z-10 w-full p-6 sm:p-8 flex flex-col md:flex-row md:items-end justify-between gap-5">
                  <div>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-[#E2C290]/45 text-[11px] font-semibold text-[#E2C290] mb-3">
                      <Sparkles className="w-3.5 h-3.5" /> Verified Zanzibar Provider
                    </span>
                    <h2 className="font-display text-2xl sm:text-3xl font-semibold">
                      {summary?.provider_name || `${user.first_name} ${user.last_name}`}
                    </h2>
                    <p className="text-xs sm:text-sm text-[#D1E3E1] mt-1">
                      {user.email} - Manage your properties, vehicles, bridal & event assets
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    <motion.button
                      whileHover={{ y: -2, scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                      type="button"
                      onClick={openCreateAssetModal}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#D95D39] hover:bg-[#BF4B2A] text-white text-xs font-semibold cursor-pointer shadow-lg shadow-black/20"
                    >
                      <Plus className="w-4 h-4" /> Add Rental Asset
                    </motion.button>
                    <motion.button
                      whileHover={{ y: -2, scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                      type="button"
                      onClick={() => setActiveTab("bookings")}
                      className="px-5 py-2.5 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 text-white text-xs font-semibold cursor-pointer"
                    >
                      View Bookings ({bookings.length})
                    </motion.button>
                  </div>
                </div>
              </div>

              {/* Structured Provider Workspace Card */}
              <div className="bg-white border border-[#E6DFD3] rounded-2xl p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-widest text-[#19726D]">
                      INVENTORY & STATUS
                    </p>
                    <h3 className="font-display text-xl font-semibold text-[#0E4D4A] mt-0.5">
                      Business Overview
                    </h3>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-[#E5F3F1] text-[#0E4D4A] text-xs font-semibold capitalize">
                      {summary?.verification_status || "Approved"}
                    </span>
                    <motion.button
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                      type="button"
                      onClick={openCreateAssetModal}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#D95D39] hover:bg-[#BF4B2A] text-white text-xs font-semibold cursor-pointer"
                    >
                      <Plus className="w-4 h-4" /> Add Rental Asset
                    </motion.button>
                  </div>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
                  <div className="p-4 rounded-xl bg-[#FAF8F4] border border-[#E6DFD3]">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#5A656C]">TOTAL ASSETS</p>
                    <p className="font-display text-2xl font-semibold text-[#0E4D4A] mt-1">
                      {summary?.total_assets ?? assets.length}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#E5F3F1]/60 border border-[#0E4D4A]/15">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#0E4D4A]">APPROVED LISTINGS</p>
                    <p className="font-display text-2xl font-semibold text-[#0E4D4A] mt-1">
                      {summary?.approved_listings ?? 0}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#F6EFE2] border border-[#E2C290]/60">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#8B5A12]">PENDING APPROVAL</p>
                    <p className="font-display text-2xl font-semibold text-[#8B5A12] mt-1">
                      {summary?.pending_listings ?? 0}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#FAF8F4] border border-[#E6DFD3]">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#5A656C]">ACTIVE BOOKINGS</p>
                    <p className="font-display text-2xl font-semibold text-[#0E4D4A] mt-1">
                      {summary?.current_bookings ?? 0}
                    </p>
                  </div>
                </div>
              </div>

              {/* Tinted Financial Summary Card */}
              <div className="bg-white border border-[#E6DFD3] rounded-2xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-widest text-[#19726D]">
                      FINANCIAL SUMMARY
                    </p>
                    <h3 className="font-display text-xl font-semibold text-[#0E4D4A] mt-0.5">
                      Income, Expenses & Separate Security Deposits
                    </h3>
                    <p className="text-xs text-[#5A656C] mt-0.5">
                      Refundable security deposits are held separately and never counted as rental income.
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold">
                    Live Database Figures
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <motion.div
                    whileHover={{ y: -3 }}
                    className="p-5 rounded-2xl bg-emerald-50/75 border border-emerald-200/80"
                  >
                    <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                      MONTHLY RENTAL INCOME
                    </p>
                    <p className="font-display text-2xl font-semibold text-emerald-950 mt-1">
                      {formatMoney(summary?.monthly_rental_income || 0)}
                    </p>
                  </motion.div>

                  <motion.div
                    whileHover={{ y: -3 }}
                    className="p-5 rounded-2xl bg-[#E5F3F1]/80 border border-[#0E4D4A]/20"
                  >
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#0E4D4A]">
                      ESTIMATED NET PROFIT
                    </p>
                    <p className="font-display text-2xl font-semibold text-[#093634] mt-1">
                      {formatMoney(summary?.estimated_net_profit || 0)}
                    </p>
                  </motion.div>

                  <motion.div
                    whileHover={{ y: -3 }}
                    className="p-5 rounded-2xl bg-amber-50/80 border border-amber-200/80"
                  >
                    <p className="text-[11px] font-bold uppercase tracking-wider text-amber-900">
                      EXPENSES + MAINTENANCE
                    </p>
                    <p className="font-display text-2xl font-semibold text-amber-950 mt-1">
                      {formatMoney(
                        Number(summary?.total_expenses || 0) +
                          Number(summary?.maintenance_costs || 0)
                      )}
                    </p>
                  </motion.div>

                  <motion.div
                    whileHover={{ y: -3 }}
                    className="p-5 rounded-2xl bg-[#F6EFE2] border border-[#E2C290]"
                  >
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#8B5A12]">
                      HELD SECURITY DEPOSITS (SEPARATE)
                    </p>
                    <p className="font-display text-2xl font-semibold text-[#5C3A08] mt-1">
                      {formatMoney(summary?.held_deposits || 0)}
                    </p>
                  </motion.div>
                </div>
              </div>
            </div>
          )}

          {/* MY ASSETS */}
          {activeTab === "assets" && (
            <div className="space-y-5">
              <div className="bg-white border border-[#E6DFD3] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <select
                    value={assetCategoryFilter}
                    onChange={(e) => setAssetCategoryFilter(e.target.value)}
                    className="px-3 py-2 text-xs font-medium border border-[#E6DFD3] rounded-xl bg-[#FAF8F4] text-[#0E4D4A]"
                  >
                    <option value="">All Categories ({assets.length})</option>
                    {categories.map((c) => (
                      <option key={c.id} value={String(c.id)}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <span className="text-xs text-[#5A656C]">
                    You can list assets across multiple categories under one provider account.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={openCreateAssetModal}
                  className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-[#0E4D4A] text-white text-xs font-semibold cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" /> Add New Asset
                </button>
              </div>
              {assets.filter(
                (a) => !assetCategoryFilter || String(a.category) === assetCategoryFilter
              ).length === 0 ? (
                <div className="bg-white border border-[#E6DFD3] rounded-2xl p-12 text-center text-sm text-[#5A656C]">
                  No rental assets found for this filter.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {assets
                    .filter(
                      (a) => !assetCategoryFilter || String(a.category) === assetCategoryFilter
                    )
                    .map((a) => (
                    <div
                      key={a.id}
                      className="bg-white border border-[#E6DFD3] rounded-2xl p-5 flex items-start justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#F6EFE2] text-[#0E4D4A] capitalize">
                            {a.status.replaceAll("_", " ")}
                          </span>
                          <span className="text-[11px] text-[#5A656C]">
                            {a.images?.length || 0} photo(s)
                          </span>
                        </div>
                        <h3 className="font-display text-lg font-semibold text-[#0E4D4A] mt-2 truncate">
                          {a.title}
                        </h3>
                        <p className="text-xs text-[#5A656C]">
                          {a.category_name} - {formatMoney(a.price_amount, a.currency)} ({a.pricing_period})
                        </p>
                        <p className="text-xs text-[#5A656C]">
                          Qty: {a.available_quantity}/{a.total_quantity} - {a.district_name}, {a.island_name}
                        </p>
                        <p className="text-xs text-[#0E4D4A] font-medium mt-1">
                          Responsible: {a.responsible_person || a.provider_name}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditAssetModal(a)}
                          className="p-2 rounded-full text-[#0E4D4A] hover:bg-[#E5F3F1] cursor-pointer"
                          title="Edit Asset & Photos"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await providerApi.deleteAsset(a.id);
                            loadAll();
                          }}
                          className="p-2 rounded-full text-red-600 hover:bg-red-50 cursor-pointer"
                          title="Archive / Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* BOOKINGS */}
          {activeTab === "bookings" && (
            <div className="space-y-4">
              {bookings.length === 0 ? (
                <div className="bg-white border border-[#E6DFD3] rounded-2xl p-12 text-center text-sm text-[#5A656C]">
                  No booking requests yet.
                </div>
              ) : (
                bookings.map((b) => (
                  <div
                    key={b.id}
                    className="bg-white border border-[#E6DFD3] rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div>
                      <p className="font-mono text-xs font-bold text-[#0E4D4A]">
                        {b.booking_reference} - <span className="capitalize">{b.status.replaceAll("_", " ")}</span>
                      </p>
                      <h3 className="font-display text-lg font-semibold">{b.asset_title}</h3>
                      <p className="text-xs text-[#5A656C]">
                        {b.customer_email} - {b.start_date} to {b.end_date} (Qty: {b.quantity}) -{" "}
                        {formatMoney(b.total_amount, b.currency)}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {b.status === "pending" && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleBookingDecision(b.id, "approve")}
                            className="px-4 py-2 rounded-full bg-[#0E4D4A] text-white text-xs font-semibold cursor-pointer"
                          >
                            Approve Request
                          </button>
                          <button
                            type="button"
                            onClick={() => handleBookingDecision(b.id, "reject")}
                            className="px-4 py-2 rounded-full bg-red-50 text-red-700 border border-red-200 text-xs font-semibold cursor-pointer"
                          >
                            Reject
                          </button>
                        </>
                      )}
                      {b.status === "confirmed" && (
                        <button
                          type="button"
                          onClick={() => handleBookingTransition(b.id, "active")}
                          className="px-4 py-2 rounded-full bg-[#D95D39] text-white text-xs font-semibold cursor-pointer"
                        >
                          Confirm Handover (Start)
                        </button>
                      )}
                      {b.status === "active" && (
                        <button
                          type="button"
                          onClick={() => handleBookingTransition(b.id, "completed")}
                          className="px-4 py-2 rounded-full bg-[#0E4D4A] text-white text-xs font-semibold cursor-pointer"
                        >
                          Complete Return
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* EXPENSES & MAINTENANCE */}
          {activeTab === "expenses" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white border border-[#E6DFD3] rounded-2xl p-6 space-y-4">
                <h2 className="font-display text-xl font-semibold text-[#0E4D4A] flex items-center gap-2">
                  <Receipt className="w-5 h-5" /> Record Business Expense
                </h2>
                <form onSubmit={handleAddExpense} className="space-y-3">
                  <input
                    required
                    placeholder="Expense Title (e.g. Fuel, Insurance)"
                    value={expForm.title}
                    onChange={(e) => setExpForm((p) => ({ ...p, title: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <select
                      value={expForm.category}
                      onChange={(e) => setExpForm((p) => ({ ...p, category: e.target.value }))}
                      className="px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl bg-white"
                    >
                      <option value="fuel">Fuel & Transport</option>
                      <option value="repairs">Repairs</option>
                      <option value="insurance">Insurance</option>
                      <option value="utilities">Utilities</option>
                      <option value="staff_wages">Staff Wages</option>
                      <option value="cleaning">Cleaning</option>
                      <option value="other">Other</option>
                    </select>
                    <input
                      type="number"
                      required
                      min="1"
                      placeholder="Amount (TZS)"
                      value={expForm.amount}
                      onChange={(e) => setExpForm((p) => ({ ...p, amount: e.target.value }))}
                      className="px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl"
                    />
                  </div>
                  <input
                    type="date"
                    required
                    value={expForm.expense_date}
                    onChange={(e) => setExpForm((p) => ({ ...p, expense_date: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl"
                  />
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-full bg-[#0E4D4A] text-white text-xs font-semibold cursor-pointer"
                  >
                    Save Expense
                  </button>
                </form>

                <div className="pt-3 border-t border-[#EFECE4] space-y-2">
                  {expenses.map((ex) => (
                    <div
                      key={ex.id}
                      className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-[#FAF8F4]"
                    >
                      <span>
                        <strong>{ex.title}</strong> ({ex.category_display}) - {ex.expense_date}
                      </span>
                      <span className="font-semibold text-[#D95D39]">
                        {formatMoney(ex.amount, ex.currency)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-[#E6DFD3] rounded-2xl p-6 space-y-4">
                <h2 className="font-display text-xl font-semibold text-[#0E4D4A] flex items-center gap-2">
                  <Wrench className="w-5 h-5" /> Schedule Maintenance
                </h2>
                <form onSubmit={handleAddMaintenance} className="space-y-3">
                  <select
                    required
                    value={maintForm.asset}
                    onChange={(e) => setMaintForm((p) => ({ ...p, asset: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl bg-white"
                  >
                    <option value="">Select Asset *</option>
                    {assets.map((a) => (
                      <option key={a.id} value={a.id}>{a.title}</option>
                    ))}
                  </select>
                  <input
                    required
                    placeholder="Maintenance Title (e.g. Engine Service)"
                    value={maintForm.title}
                    onChange={(e) => setMaintForm((p) => ({ ...p, title: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="date"
                      required
                      value={maintForm.start_date}
                      onChange={(e) => setMaintForm((p) => ({ ...p, start_date: e.target.value }))}
                      className="px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl"
                    />
                    <input
                      type="date"
                      required
                      value={maintForm.end_date}
                      onChange={(e) => setMaintForm((p) => ({ ...p, end_date: e.target.value }))}
                      className="px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl"
                    />
                  </div>
                  <input
                    type="number"
                    min="0"
                    placeholder="Cost (TZS)"
                    value={maintForm.cost_amount}
                    onChange={(e) => setMaintForm((p) => ({ ...p, cost_amount: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl"
                  />
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-full bg-[#D95D39] text-white text-xs font-semibold cursor-pointer"
                  >
                    Record Maintenance & Block Dates
                  </button>
                </form>

                <div className="pt-3 border-t border-[#EFECE4] space-y-2">
                  {maintenance.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-[#FAF8F4]"
                    >
                      <span>
                        <strong>{m.title}</strong> ({m.asset_title}) - {m.start_date} to {m.end_date}
                      </span>
                      <span className="font-semibold text-[#0E4D4A]">
                        {formatMoney(m.cost_amount, m.currency)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STAFF MANAGEMENT (Owner Only) */}
          {activeTab === "staff" && user.role === "provider" && (
            <div className="space-y-5">
              <div className="flex justify-between items-center">
                <p className="text-sm text-[#5A656C]">
                  Create staff accounts and toggle exact business permissions below.
                </p>
                <button
                  type="button"
                  onClick={() => setShowStaffModal(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0E4D4A] text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Add Staff Member
                </button>
              </div>

              {staffList.length === 0 ? (
                <div className="bg-white border border-[#E6DFD3] rounded-2xl p-12 text-center text-sm text-[#5A656C]">
                  No staff members added yet.
                </div>
              ) : (
                staffList.map((st) => (
                  <div
                    key={st.id}
                    className="bg-white border border-[#E6DFD3] rounded-2xl p-5 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold text-[#0E4D4A]">
                          {st.first_name} {st.last_name} ({st.job_title || "Staff"})
                        </h3>
                        <p className="text-xs text-[#5A656C]">{st.email}</p>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0E4D4A]">
                        <Shield className="w-3.5 h-3.5" /> Scoped Permissions
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {STAFF_PERMISSIONS.map((perm) => (
                        <button
                          key={perm.key}
                          type="button"
                          onClick={() => handleToggleStaffPerm(st, perm.key)}
                          className={`px-3 py-1 rounded-full text-xs font-semibold border cursor-pointer transition-colors ${
                            st[perm.key]
                              ? "bg-[#0E4D4A] text-white border-[#0E4D4A]"
                              : "bg-[#FAF8F4] text-[#5A656C] border-[#E6DFD3]"
                          }`}
                        >
                          {perm.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* NOTIFICATIONS */}
          {activeTab === "notifications" && (
            <div className="space-y-3">
              {notifications.length > 0 && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={async () => {
                      await providerApi.clearAllNotifications();
                      setNotifications([]);
                    }}
                    className="px-4 py-2 rounded-full bg-red-50 text-red-700 border border-red-200 text-xs font-semibold cursor-pointer"
                  >
                    Clear All
                  </button>
                </div>
              )}
              {notifications.length === 0 ? (
                <div className="bg-white border border-[#E6DFD3] rounded-2xl p-12 text-center text-sm text-[#5A656C]">
                  No notifications right now.
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className="bg-white border border-[#E6DFD3] rounded-2xl p-4 flex items-start justify-between gap-4"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#0E4D4A]">{n.title}</p>
                      <p className="text-xs text-[#5A656C] mt-0.5">{n.message}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await providerApi.clearNotification(n.id);
                        setNotifications((p) => p.filter((x) => x.id !== n.id));
                      }}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-full cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {/* PROFILE */}
          {activeTab === "profile" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await authApi.updateMe(profileForm);
                  setUser(res.data);
                  notify("success", "Profile updated.");
                }}
                className="bg-white border border-[#E6DFD3] rounded-2xl p-6 space-y-4"
              >
                <h2 className="font-display text-xl font-semibold text-[#0E4D4A]">
                  My Profile
                </h2>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    value={profileForm.first_name}
                    onChange={(e) => setProfileForm((p) => ({ ...p, first_name: e.target.value }))}
                    placeholder="First Name"
                    className="px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl"
                  />
                  <input
                    value={profileForm.last_name}
                    onChange={(e) => setProfileForm((p) => ({ ...p, last_name: e.target.value }))}
                    placeholder="Last Name"
                    className="px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl"
                  />
                </div>
                <input
                  value={profileForm.phone_number}
                  onChange={(e) => setProfileForm((p) => ({ ...p, phone_number: e.target.value }))}
                  placeholder="Phone Number"
                  className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-full bg-[#0E4D4A] text-white text-xs font-semibold cursor-pointer"
                >
                  Save Profile
                </button>
              </form>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await authApi.changePassword(pwForm);
                    setPwForm({ current_password: "", new_password: "", confirm_new_password: "" });
                    notify("success", "Password updated.");
                  } catch {
                    notify("error", "Could not update password.");
                  }
                }}
                className="bg-white border border-[#E6DFD3] rounded-2xl p-6 space-y-4"
              >
                <h2 className="font-display text-xl font-semibold text-[#0E4D4A]">
                  Change Password
                </h2>
                <PasswordInput
                  name="current_password"
                  required
                  placeholder="Current Password"
                  value={pwForm.current_password}
                  onChange={(e) => setPwForm((p) => ({ ...p, current_password: e.target.value }))}
                />
                <PasswordInput
                  name="new_password"
                  required
                  placeholder="New Password"
                  value={pwForm.new_password}
                  onChange={(e) => setPwForm((p) => ({ ...p, new_password: e.target.value }))}
                />
                <PasswordInput
                  name="confirm_new_password"
                  required
                  placeholder="Confirm New Password"
                  value={pwForm.confirm_new_password}
                  onChange={(e) =>
                    setPwForm((p) => ({ ...p, confirm_new_password: e.target.value }))
                  }
                />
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
        <footer className="border-t border-[#E6DFD3] bg-white/80 px-6 py-3 flex items-center justify-between text-xs text-[#5A656C] shrink-0">
          <span>Copyright (c) {new Date().getFullYear()} RentZanzibar - Provider Portal</span>
          <span className="font-semibold text-[#0E4D4A]">Version 1.0.0</span>
        </footer>
        </div>
      </div>

      {/* Add / Edit Asset Modal with Multi-Photo Upload */}
      <AnimatePresence>
        {showAssetModal && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 my-8"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-semibold text-[#0E4D4A]">
                  {editingAsset ? "Edit Rental Asset & Photos" : "Add Rental Asset"}
                </h2>
                <button type="button" onClick={() => setShowAssetModal(false)}>
                  <X className="w-5 h-5 text-[#5A656C]" />
                </button>
              </div>
              <form onSubmit={handleSaveAsset} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <select
                    required
                    value={newAsset.category}
                    onChange={(e) =>
                      setNewAsset((p) => ({ ...p, category: e.target.value, asset_type: "" }))
                    }
                    className="px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl bg-white"
                  >
                    <option value="">Category *</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                  <select
                    required
                    value={newAsset.asset_type}
                    onChange={(e) => setNewAsset((p) => ({ ...p, asset_type: e.target.value }))}
                    className="px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl bg-white"
                  >
                    <option value="">Asset Type *</option>
                    {(selectedCatObj?.asset_types || []).map((at) => (
                      <option key={at.id} value={at.id}>{at.name}</option>
                    ))}
                  </select>
                </div>
                <input
                  required
                  placeholder="Asset Title"
                  value={newAsset.title}
                  onChange={(e) => setNewAsset((p) => ({ ...p, title: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl"
                />
                <textarea
                  required
                  rows="2"
                  placeholder="Description"
                  value={newAsset.description}
                  onChange={(e) => setNewAsset((p) => ({ ...p, description: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl"
                />
                <div className="grid grid-cols-3 gap-2">
                  <select
                    required
                    value={newAsset.island}
                    onChange={(e) =>
                      setNewAsset((p) => ({ ...p, island: e.target.value, region: "", district: "" }))
                    }
                    className="px-2 py-2 text-xs border border-[#E6DFD3] rounded-xl bg-white"
                  >
                    <option value="">Island *</option>
                    {islands.map((i) => (
                      <option key={i.id} value={i.id}>{i.name}</option>
                    ))}
                  </select>
                  <select
                    required
                    value={newAsset.region}
                    onChange={(e) =>
                      setNewAsset((p) => ({ ...p, region: e.target.value, district: "" }))
                    }
                    className="px-2 py-2 text-xs border border-[#E6DFD3] rounded-xl bg-white"
                  >
                    <option value="">Region *</option>
                    {regions
                      .filter((r) => !newAsset.island || String(r.island) === String(newAsset.island))
                      .map((r) => (
                        <option key={r.id} value={r.id}>{r.name}</option>
                      ))}
                  </select>
                  <select
                    required
                    value={newAsset.district}
                    onChange={(e) => setNewAsset((p) => ({ ...p, district: e.target.value }))}
                    className="px-2 py-2 text-xs border border-[#E6DFD3] rounded-xl bg-white"
                  >
                    <option value="">District *</option>
                    {districts
                      .filter((d) => !newAsset.region || String(d.region) === String(newAsset.region))
                      .map((d) => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="Price"
                    value={newAsset.price_amount}
                    onChange={(e) => setNewAsset((p) => ({ ...p, price_amount: e.target.value }))}
                    className="px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl"
                  />
                  <select
                    value={newAsset.pricing_period}
                    onChange={(e) => setNewAsset((p) => ({ ...p, pricing_period: e.target.value }))}
                    className="px-2 py-2 text-xs border border-[#E6DFD3] rounded-xl bg-white"
                  >
                    <option value="hourly">Per Hour</option>
                    <option value="daily">Per Day</option>
                    <option value="weekly">Per Week</option>
                    <option value="monthly">Per Month</option>
                  </select>
                  <input
                    type="number"
                    min="0"
                    placeholder="Deposit"
                    value={newAsset.security_deposit}
                    onChange={(e) => setNewAsset((p) => ({ ...p, security_deposit: e.target.value }))}
                    className="px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl"
                  />
                  <input
                    type="number"
                    min="1"
                    placeholder="Qty"
                    value={newAsset.total_quantity}
                    onChange={(e) => setNewAsset((p) => ({ ...p, total_quantity: e.target.value }))}
                    className="px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl"
                  />
                </div>
                <input
                  placeholder="Rental Conditions (optional)"
                  value={newAsset.rental_conditions}
                  onChange={(e) => setNewAsset((p) => ({ ...p, rental_conditions: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <select
                    value={newAsset.responsible_staff}
                    onChange={(e) =>
                      setNewAsset((p) => ({ ...p, responsible_staff: e.target.value }))
                    }
                    className="px-3 py-2 text-xs border border-[#E6DFD3] rounded-xl bg-white"
                  >
                    <option value="">Responsible Staff (Owner by default)</option>
                    {staffList.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.staff_name} ({st.job_title || "Staff"})
                      </option>
                    ))}
                  </select>
                  <input
                    placeholder="Or Responsible Caretaker Name"
                    value={newAsset.responsible_person_name}
                    onChange={(e) =>
                      setNewAsset((p) => ({ ...p, responsible_person_name: e.target.value }))
                    }
                    className="px-3 py-2 text-xs border border-[#E6DFD3] rounded-xl"
                  />
                </div>

                {/* Existing Photos when Editing */}
                {editingAsset?.images?.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-[#5A656C]">Current Photos</p>
                    <div className="flex flex-wrap gap-2">
                      {editingAsset.images.map((img) => (
                        <div key={img.id} className="relative w-16 h-14 rounded-lg overflow-hidden border border-[#E6DFD3]">
                          <img src={img.image} alt="" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={async () => {
                              await providerApi.deleteAssetImage(editingAsset.id, img.id);
                              setEditingAsset((prev) => ({
                                ...prev,
                                images: prev.images.filter((x) => x.id !== img.id),
                              }));
                              loadAll();
                            }}
                            className="absolute top-0.5 right-0.5 bg-red-600 text-white rounded-full p-0.5 cursor-pointer"
                            title="Delete photo"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Upload One or More Photos + Live Previews */}
                <label className="flex items-center justify-center gap-2 p-3 rounded-xl border border-dashed border-[#0E4D4A]/40 bg-[#FAF8F4] text-xs font-semibold text-[#0E4D4A] cursor-pointer hover:bg-[#E5F3F1]/60 transition-colors">
                  <ImagePlus className="w-4 h-4" />
                  {assetFiles.length > 0
                    ? `${assetFiles.length} photo(s) ready to upload (click to add/change)`
                    : "Upload one or more photographs (JPG, PNG, WEBP)"}
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => setAssetFiles(Array.from(e.target.files || []))}
                    className="hidden"
                  />
                </label>

                {assetFiles.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {assetFiles.map((file, idx) => (
                      <div
                        key={`${file.name}-${idx}`}
                        className="relative w-16 h-14 rounded-lg overflow-hidden border border-[#0E4D4A]/30"
                      >
                        <img
                          src={URL.createObjectURL(file)}
                          alt={file.name}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setAssetFiles((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="absolute top-0.5 right-0.5 bg-red-600 text-white rounded-full p-0.5 cursor-pointer"
                          title="Remove selected photo"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-full bg-[#0E4D4A] text-white text-sm font-semibold cursor-pointer"
                >
                  {editingAsset ? "Save Changes" : "Save & Submit for Approval"}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Staff Modal */}
      <AnimatePresence>
        {showStaffModal && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-semibold text-[#0E4D4A]">
                  Add Business Staff Member
                </h2>
                <button type="button" onClick={() => setShowStaffModal(false)}>
                  <X className="w-5 h-5 text-[#5A656C]" />
                </button>
              </div>
              <form onSubmit={handleCreateStaff} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <input
                    required
                    placeholder="First Name"
                    value={newStaff.first_name}
                    onChange={(e) => setNewStaff((p) => ({ ...p, first_name: e.target.value }))}
                    className="px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl"
                  />
                  <input
                    required
                    placeholder="Last Name"
                    value={newStaff.last_name}
                    onChange={(e) => setNewStaff((p) => ({ ...p, last_name: e.target.value }))}
                    className="px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl"
                  />
                </div>
                <input
                  type="email"
                  required
                  placeholder="Staff Email"
                  value={newStaff.email}
                  onChange={(e) => setNewStaff((p) => ({ ...p, email: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl"
                />
                <input
                  placeholder="Job Title (e.g. Booking Manager)"
                  value={newStaff.job_title}
                  onChange={(e) => setNewStaff((p) => ({ ...p, job_title: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl"
                />
                <PasswordInput
                  name="staff_password"
                  required
                  placeholder="Staff Password"
                  value={newStaff.password}
                  onChange={(e) => setNewStaff((p) => ({ ...p, password: e.target.value }))}
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-full bg-[#0E4D4A] text-white text-sm font-semibold cursor-pointer"
                >
                  Create Staff Account
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
