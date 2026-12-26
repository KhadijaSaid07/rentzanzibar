import { useCallback, useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import {
  BadgeCheck,
  Bell,
  CalendarCheck2,
  CheckCircle2,
  ChevronDown,
  Compass,
  Heart,
  History,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  RefreshCw,
  Search,
  Shield,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
  X,
} from "lucide-react";
import PasswordInput from "../components/PasswordInput";
import { useAuth } from "../context/AuthContext";
import { authApi, marketplaceApi } from "../services/marketplace";
import { getCategoryMedia } from "../utils/categoryMedia";
import { formatMoney } from "../utils/translations";

const SIDEBAR_GROUPS = [
  {
    heading: "WORKSPACE",
    items: [
      { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
      { id: "browse", label: "Browse Rentals", icon: Compass },
      { id: "favourites", label: "My Favourites", icon: Heart },
      { id: "history", label: "Booking History", icon: History },
    ],
  },
  {
    heading: "ACCOUNT",
    items: [
      { id: "notifications", label: "Notifications", icon: Bell },
      { id: "profile", label: "My Profile", icon: User },
    ],
  },
];

const NAV_ITEMS = SIDEBAR_GROUPS.flatMap((g) => g.items);

export default function CustomerDashboardPage() {
  const { user, setUser, loading, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [desktopSidebarCollapsed, setDesktopSidebarCollapsed] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState(null);

  // Data
  const [listings, setListings] = useState([]);
  const [categories, setCategories] = useState([]);
  const [islands, setIslands] = useState([]);
  const [favourites, setFavourites] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [notifications, setNotifications] = useState([]);

  // Browse Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [islandFilter, setIslandFilter] = useState("");

  // In-dashboard Rental Detail & Rent Now Modal (keeps sidebar & navbar untouched)
  const [selectedAsset, setSelectedAsset] = useState(null);
  const [selectedAssetDetail, setSelectedAssetDetail] = useState(null);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [bookingForm, setBookingForm] = useState({
    start_date: "",
    end_date: "",
    quantity: 1,
    customer_notes: "",
  });
  const [submittingBooking, setSubmittingBooking] = useState(false);

  // Profile & Password Forms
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
      marketplaceApi.getListings({ page_size: 40 }),
      marketplaceApi.getCategories(),
      marketplaceApi.getIslands(),
      marketplaceApi.getFavourites(),
      marketplaceApi.getMyBookings({ page_size: 50 }),
      marketplaceApi.getNotifications({ page_size: 50 }),
    ]);

    const val = (idx, fallback = []) =>
      results[idx].status === "fulfilled"
        ? results[idx].value.data.results || results[idx].value.data || fallback
        : fallback;

    setListings(val(0, []));
    setCategories(val(1, []));
    setIslands(val(2, []));
    setFavourites(val(3, []));
    setBookings(val(4, []));
    setNotifications(val(5, []));
    setRefreshing(false);
  }, []);

  useEffect(() => {
    if (isAuthenticated && user?.role === "customer") {
      loadAll();
    }
  }, [isAuthenticated, user, loadAll]);

  if (loading) return null;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user.role === "super_admin" || user.role === "admin") {
    return <Navigate to="/admin-dashboard" replace />;
  }
  if (user.role === "provider" || user.role === "staff") {
    return <Navigate to="/provider-dashboard" replace />;
  }

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  const favouriteAssetIds = new Set(
    favourites.map((f) => f.asset_detail?.id || f.asset)
  );

  const handleToggleFavourite = async (assetId) => {
    const existing = favourites.find(
      (f) => (f.asset_detail?.id || f.asset) === assetId
    );
    try {
      if (existing) {
        await marketplaceApi.removeFavourite(existing.id);
        setFavourites((prev) => prev.filter((f) => f.id !== existing.id));
        notify("success", "Removed from your favourites.");
      } else {
        const res = await marketplaceApi.addFavourite(assetId);
        setFavourites((prev) => [res.data, ...prev]);
        notify("success", "Saved to your favourites!");
      }
    } catch {
      notify("error", "Could not update favourites.");
    }
  };

  const openAssetModal = async (asset) => {
    setSelectedAsset(asset);
    setSelectedAssetDetail(null);
    setActivePhotoIdx(0);
    setBookingForm({
      start_date: "",
      end_date: "",
      quantity: 1,
      customer_notes: "",
    });
    try {
      const res = await marketplaceApi.getListingDetail(asset.id);
      setSelectedAssetDetail(res.data);
    } catch {
      setSelectedAssetDetail(asset);
    }
  };

  const handleSubmitBooking = async (e) => {
    e.preventDefault();
    if (!selectedAsset) return;
    setSubmittingBooking(true);
    try {
      const res = await marketplaceApi.createBooking({
        asset: selectedAsset.id,
        start_date: bookingForm.start_date,
        end_date: bookingForm.end_date,
        quantity: Number(bookingForm.quantity || 1),
        customer_notes: bookingForm.customer_notes,
      });
      notify(
        "success",
        `Booking request ${res.data.booking_reference} submitted! Track it in Booking History.`
      );
      setSelectedAsset(null);
      loadAll();
    } catch (err) {
      const data = err.response?.data;
      const msg =
        data && typeof data === "object"
          ? Object.values(data).flat()[0]
          : "Could not submit booking request.";
      notify("error", String(msg));
    } finally {
      setSubmittingBooking(false);
    }
  };

  const filteredListings = listings.filter((item) => {
    const matchesSearch =
      !searchQuery.trim() ||
      item.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.category_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.district_name?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCat =
      !categoryFilter || String(item.category) === String(categoryFilter);
    const matchesIsland =
      !islandFilter || String(item.island) === String(islandFilter);
    return matchesSearch && matchesCat && matchesIsland;
  });

  const activeBookingsCount = bookings.filter((b) =>
    ["pending", "approved", "awaiting_payment", "confirmed", "active"].includes(
      b.status
    )
  ).length;
  const completedBookingsCount = bookings.filter(
    (b) => b.status === "completed"
  ).length;
  const totalSpent = bookings
    .filter((b) => ["confirmed", "active", "completed"].includes(b.status))
    .reduce((sum, b) => sum + Number(b.total_amount || 0), 0);
  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const initials = `${user.first_name?.[0] || "U"}${user.last_name?.[0] || ""}`.toUpperCase();
  const activeLabel =
    NAV_ITEMS.find((i) => i.id === activeTab)?.label || "Dashboard";

  const detailObj = selectedAssetDetail || selectedAsset;
  const detailPhotos = detailObj?.images?.length
    ? detailObj.images.map((img) => img.image)
    : detailObj?.primary_image
      ? [detailObj.primary_image]
      : detailObj
        ? [getCategoryMedia(detailObj.category_slug).image]
        : [];

  return (
    <div className="h-screen w-screen overflow-hidden flex rz-canvas-bg text-[#1C2428]">
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-black/50 backdrop-blur-[2px] z-40 lg:hidden"
        />
      )}

      {/* Fixed Full-Height Ocean Teal Sidebar (Never cuts off, never jumps) */}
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
                  Customer Portal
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
                    const active = activeTab === item.id;
                    return (
                      <motion.button
                        key={item.id}
                        type="button"
                        whileHover={{ x: 4 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => {
                          setActiveTab(item.id);
                          setSidebarOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                          active
                            ? "bg-[#D95D39] text-white shadow-md shadow-[#D95D39]/25"
                            : "text-[#D1E3E1] hover:bg-white/10 hover:text-white"
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <item.icon className="w-4 h-4 shrink-0" />
                          <span>{item.label}</span>
                        </span>
                        {item.id === "favourites" && favourites.length > 0 && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#E2C290] text-[#093634]">
                            {favourites.length}
                          </span>
                        )}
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

      {/* Right Shell: Fixed Top Header + Independently Scrollable Main Content */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <header className="shrink-0 z-30 bg-white/95 backdrop-blur-lg border-b border-[#E6DFD3] px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              type="button"
              onClick={() => {
                if (window.innerWidth < 1024) {
                  setSidebarOpen(true);
                } else {
                  setDesktopSidebarCollapsed((prev) => !prev);
                }
              }}
              className="p-2 rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] hover:border-[#0E4D4A] text-[#0E4D4A] cursor-pointer transition-colors shrink-0"
              aria-label="Toggle sidebar"
            >
              <Menu className="w-5 h-5" />
            </motion.button>
            <div className="leading-tight truncate">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5A656C]">
                Home &gt; <span className="text-[#D95D39]">{activeLabel}</span>
              </p>
              <h1 className="font-display text-lg sm:text-xl font-semibold text-[#0E4D4A] truncate">
                {activeLabel}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={loadAll}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#E6DFD3] bg-[#FAF8F4] hover:border-[#0E4D4A] text-xs font-semibold text-[#0E4D4A] cursor-pointer transition-colors"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">Refresh</span>
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.95 }}
              type="button"
              onClick={() => setActiveTab("notifications")}
              className="relative p-2.5 rounded-full border border-[#E6DFD3] bg-[#FAF8F4] hover:border-[#0E4D4A] text-[#0E4D4A] cursor-pointer transition-colors"
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#D95D39] text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </motion.button>

            {/* Profile & Logout Dropdown Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((p) => !p)}
                className="flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full border border-[#E6DFD3] bg-[#FAF8F4] hover:border-[#0E4D4A] cursor-pointer transition-colors"
              >
                <span className="w-8 h-8 rounded-full bg-[#0E4D4A] text-[#E2C290] text-xs font-bold flex items-center justify-center">
                  {initials}
                </span>
                <span className="hidden md:block text-left leading-tight">
                  <span className="block text-xs font-semibold text-[#0E4D4A]">
                    {user.first_name} {user.last_name}
                  </span>
                  <span className="block text-[10px] text-[#5A656C]">Customer</span>
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[#5A656C]" />
              </button>

              <AnimatePresence>
                {profileMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    className="absolute right-0 mt-2 w-52 bg-white border border-[#E6DFD3] rounded-2xl shadow-xl p-1.5 z-50"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab("profile");
                        setProfileMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-[#1C2428] hover:bg-[#FAF8F4] cursor-pointer"
                    >
                      <User className="w-4 h-4 text-[#0E4D4A]" /> My Profile
                    </button>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" /> Log Out
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Scrollable Main Viewport (Navbar and Sidebar stay fixed!) */}
        <div className="flex-1 overflow-y-auto flex flex-col">
          <AnimatePresence>
            {toast && (
              <motion.div
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                className={`mx-4 sm:mx-8 mt-4 p-3.5 rounded-xl text-sm font-medium border flex items-center justify-between ${
                  toast.type === "error"
                    ? "bg-red-50 border-red-200 text-red-800"
                    : "bg-[#E5F3F1] border-[#0E4D4A]/25 text-[#0E4D4A]"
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
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
              >
                {/* DASHBOARD OVERVIEW */}
                {activeTab === "dashboard" && (
                  <div className="space-y-6">
                    {/* Photographic Zanzibar Welcome Banner */}
                    <div className="relative rounded-3xl overflow-hidden border border-[#E2C290]/40 bg-[#093634] text-white min-h-[210px] flex items-end">
                      <img
                        src="/images/hero-zanzibar.jpg"
                        alt="Zanzibar coast"
                        className="absolute inset-0 w-full h-full object-cover opacity-55"
                      />
                      <div className="absolute inset-0 bg-gradient-to-r from-[#093634]/95 via-[#0E4D4A]/80 to-[#093634]/45" />
                      <div className="relative z-10 w-full p-6 sm:p-8 flex flex-col md:flex-row md:items-end justify-between gap-5">
                        <div>
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-[#E2C290]/45 text-[11px] font-semibold text-[#E2C290] mb-3">
                            <Sparkles className="w-3.5 h-3.5" /> Welcome to RentZanzibar
                          </span>
                          <h2 className="font-display text-2xl sm:text-3xl font-semibold">
                            Hello, {user.first_name} {user.last_name}
                          </h2>
                          <p className="text-xs sm:text-sm text-[#D1E3E1] mt-1">
                            {user.email} - {user.phone_number || "Unguja & Pemba Member"}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2.5">
                          <motion.button
                            whileHover={{ y: -2, scale: 1.03 }}
                            whileTap={{ scale: 0.97 }}
                            type="button"
                            onClick={() => setActiveTab("browse")}
                            className="px-5 py-2.5 rounded-full bg-[#D95D39] hover:bg-[#BF4B2A] text-white text-xs font-semibold cursor-pointer shadow-lg shadow-black/20"
                          >
                            Browse Rentals
                          </motion.button>
                          <motion.button
                            whileHover={{ y: -2, scale: 1.03 }}
                            whileTap={{ scale: 0.97 }}
                            type="button"
                            onClick={() => setActiveTab("favourites")}
                            className="px-5 py-2.5 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 text-white text-xs font-semibold cursor-pointer"
                          >
                            My Favourites ({favourites.length})
                          </motion.button>
                        </div>
                      </div>
                    </div>

                    {/* Animated KPI Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      {[
                        {
                          label: "Total Bookings",
                          value: bookings.length,
                          icon: CalendarCheck2,
                          accent: "bg-[#E5F3F1] text-[#0E4D4A]",
                        },
                        {
                          label: "Active / Pending",
                          value: activeBookingsCount,
                          icon: History,
                          accent: "bg-[#FCECE6] text-[#D95D39]",
                        },
                        {
                          label: "Saved Favourites",
                          value: favourites.length,
                          icon: Heart,
                          accent: "bg-[#F6EFE2] text-[#8B5A12]",
                        },
                        {
                          label: "Completed Rentals",
                          value: completedBookingsCount,
                          icon: CheckCircle2,
                          accent: "bg-emerald-50 text-emerald-700",
                        },
                      ].map((kpi) => (
                        <motion.div
                          key={kpi.label}
                          whileHover={{ y: -4 }}
                          transition={{ duration: 0.2 }}
                          className="bg-white border border-[#E6DFD3] hover:border-[#D8B990] rounded-2xl p-5 flex items-center justify-between gap-3 transition-colors"
                        >
                          <div>
                            <p className="text-[11px] font-bold uppercase tracking-wider text-[#5A656C]">
                              {kpi.label}
                            </p>
                            <p className="font-display text-3xl font-semibold text-[#0E4D4A] mt-1.5">
                              {kpi.value}
                            </p>
                          </div>
                          <span
                            className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${kpi.accent}`}
                          >
                            <kpi.icon className="w-5 h-5" />
                          </span>
                        </motion.div>
                      ))}
                    </div>

                    {/* Quick Explore Categories Strip */}
                    <div className="bg-white border border-[#E6DFD3] rounded-2xl p-6 space-y-4">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <h3 className="font-display text-lg font-semibold text-[#0E4D4A]">
                            Explore Categories Across Zanzibar
                          </h3>
                          <p className="text-xs text-[#5A656C]">
                            Click any category to browse approved rentals and save favourites.
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-[#0E4D4A] bg-[#FAF8F4] px-3 py-1.5 rounded-full border border-[#E6DFD3]">
                          Total Spend: {formatMoney(totalSpent)}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                        {categories.map((cat) => (
                          <motion.button
                            key={cat.id}
                            whileHover={{ y: -4 }}
                            whileTap={{ scale: 0.97 }}
                            type="button"
                            onClick={() => {
                              setCategoryFilter(String(cat.id));
                              setActiveTab("browse");
                            }}
                            className="group relative h-28 rounded-2xl overflow-hidden text-left border border-[#E6DFD3] cursor-pointer"
                          >
                            <img
                              src={getCategoryMedia(cat.slug).image}
                              alt={cat.name}
                              className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-[#093634]/95 via-[#093634]/45 to-transparent" />
                            <span className="relative z-10 p-3 h-full flex items-end text-xs font-semibold text-white leading-snug">
                              {cat.name}
                            </span>
                          </motion.button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* BROWSE RENTALS INSIDE DASHBOARD */}
                {activeTab === "browse" && (
                  <div className="space-y-5">
                    <div className="bg-white border border-[#E6DFD3] rounded-2xl p-4 space-y-3">
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                        <div className="md:col-span-2 flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] focus-within:border-[#0E4D4A]">
                          <Search className="w-4 h-4 text-[#5A656C] shrink-0" />
                          <input
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search houses, cars, wedding dresses, generators..."
                            className="w-full text-sm bg-transparent outline-none"
                          />
                        </div>
                        <select
                          value={categoryFilter}
                          onChange={(e) => setCategoryFilter(e.target.value)}
                          className="px-3 py-2.5 text-sm border border-[#E6DFD3] rounded-xl bg-white"
                        >
                          <option value="">All Categories</option>
                          {categories.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                        <select
                          value={islandFilter}
                          onChange={(e) => setIslandFilter(e.target.value)}
                          className="px-3 py-2.5 text-sm border border-[#E6DFD3] rounded-xl bg-white"
                        >
                          <option value="">All Islands</option>
                          {islands.map((i) => (
                            <option key={i.id} value={i.id}>
                              {i.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Quick Category Pills */}
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setCategoryFilter("")}
                          className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                            !categoryFilter
                              ? "bg-[#0E4D4A] text-white"
                              : "bg-[#FAF8F4] text-[#5A656C] hover:bg-[#E5F3F1]"
                          }`}
                        >
                          All ({listings.length})
                        </button>
                        {categories.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => setCategoryFilter(String(c.id))}
                            className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                              String(categoryFilter) === String(c.id)
                                ? "bg-[#D95D39] text-white"
                                : "bg-[#FAF8F4] text-[#5A656C] hover:bg-[#E5F3F1]"
                            }`}
                          >
                            {c.name}
                          </button>
                        ))}
                      </div>
                    </div>

                    {filteredListings.length === 0 ? (
                      <div className="bg-white border border-[#E6DFD3] rounded-2xl p-12 text-center text-sm text-[#5A656C]">
                        No approved rentals match your filter yet. Once providers add and admins approve listings, they will appear right here.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                        {filteredListings.map((item) => {
                          const isFav = favouriteAssetIds.has(item.id);
                          return (
                            <motion.div
                              key={item.id}
                              whileHover={{ y: -5 }}
                              transition={{ duration: 0.2 }}
                              className="group bg-white border border-[#E6DFD3] hover:border-[#D8B990] rounded-2xl overflow-hidden flex flex-col transition-colors"
                            >
                              <div className="relative aspect-[4/3] bg-[#EFECE4] overflow-hidden">
                                <img
                                  src={
                                    item.primary_image ||
                                    getCategoryMedia(item.category_slug).image
                                  }
                                  alt={item.title}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                />
                                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#093634]/85 backdrop-blur-sm text-[11px] font-semibold text-white">
                                  {item.category_name}
                                </span>
                                <motion.button
                                  whileHover={{ scale: 1.12 }}
                                  whileTap={{ scale: 0.9 }}
                                  type="button"
                                  onClick={() => handleToggleFavourite(item.id)}
                                  className={`absolute top-3 right-3 p-2 rounded-full border cursor-pointer transition-colors shadow-sm ${
                                    isFav
                                      ? "bg-[#D95D39] text-white border-[#D95D39]"
                                      : "bg-white/95 text-[#0E4D4A] border-white hover:text-[#D95D39]"
                                  }`}
                                  title={
                                    isFav ? "Remove from favourites" : "Save to favourites"
                                  }
                                >
                                  <Heart
                                    className={`w-4 h-4 ${isFav ? "fill-current" : ""}`}
                                  />
                                </motion.button>
                              </div>
                              <div className="p-4 flex-1 flex flex-col">
                                <h3 className="font-display text-lg font-semibold text-[#0E4D4A] line-clamp-1">
                                  {item.title}
                                </h3>
                                <p className="text-xs text-[#5A656C] inline-flex items-center gap-1 mt-1">
                                  <MapPin className="w-3.5 h-3.5 text-[#D95D39] shrink-0" />
                                  {item.district_name}, {item.island_name}
                                </p>
                                {(item.responsible_person || item.provider_name) && (
                                  <p className="text-[11px] text-[#5A656C] mt-1">
                                    Responsible:{" "}
                                    <strong className="text-[#0E4D4A]">
                                      {item.responsible_person || item.provider_name}
                                    </strong>
                                  </p>
                                )}
                                <div className="mt-auto pt-3 border-t border-[#EFECE4] flex items-center justify-between gap-2">
                                  <div>
                                    <p className="text-base font-bold text-[#0E4D4A]">
                                      {formatMoney(item.price_amount, item.currency)}
                                    </p>
                                    <p className="text-[10px] text-[#5A656C]">
                                      {item.pricing_period_display}
                                    </p>
                                  </div>
                                  <motion.button
                                    whileHover={{ scale: 1.04 }}
                                    whileTap={{ scale: 0.96 }}
                                    type="button"
                                    onClick={() => openAssetModal(item)}
                                    className="px-4 py-2 rounded-full bg-[#0E4D4A] hover:bg-[#D95D39] text-white text-xs font-semibold cursor-pointer transition-colors"
                                  >
                                    View & Rent
                                  </motion.button>
                                </div>
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* MY FAVOURITES */}
                {activeTab === "favourites" && (
                  <div className="space-y-4">
                    {favourites.length === 0 ? (
                      <div className="bg-white border border-[#E6DFD3] rounded-2xl p-12 text-center space-y-3">
                        <Heart className="w-10 h-10 text-[#D95D39] mx-auto opacity-70" />
                        <p className="text-sm text-[#5A656C]">
                          You have not saved any favourite rentals yet. Tap the heart icon on any listing in Browse Rentals!
                        </p>
                        <button
                          type="button"
                          onClick={() => setActiveTab("browse")}
                          className="px-5 py-2.5 rounded-full bg-[#0E4D4A] text-white text-xs font-semibold cursor-pointer"
                        >
                          Browse Rentals
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {favourites.map((fav) => {
                          const asset = fav.asset_detail || {};
                          const assetId = asset.id || fav.asset;
                          return (
                            <motion.div
                              key={fav.id}
                              whileHover={{ y: -3 }}
                              className="bg-white border border-[#E6DFD3] rounded-2xl p-4 flex items-center justify-between gap-4"
                            >
                              <div className="flex items-center gap-3.5 min-w-0">
                                <img
                                  src={
                                    asset.primary_image ||
                                    getCategoryMedia(asset.category_slug).image
                                  }
                                  alt={asset.title || "Rental"}
                                  className="w-16 h-16 rounded-xl object-cover shrink-0 border border-[#E6DFD3]"
                                />
                                <div className="min-w-0">
                                  <h3 className="font-display text-base font-semibold text-[#0E4D4A] truncate">
                                    {asset.title || `Rental #${assetId}`}
                                  </h3>
                                  <p className="text-xs text-[#5A656C]">
                                    {asset.category_name} -{" "}
                                    {asset.price_amount
                                      ? formatMoney(
                                          asset.price_amount,
                                          asset.currency
                                        )
                                      : ""}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    openAssetModal({ ...asset, id: assetId })
                                  }
                                  className="px-3.5 py-2 rounded-full bg-[#0E4D4A] text-white text-xs font-semibold cursor-pointer"
                                >
                                  Rent Now
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleToggleFavourite(assetId)}
                                  className="p-2 rounded-full bg-red-50 text-red-700 hover:bg-red-100 cursor-pointer"
                                  title="Remove favourite"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* BOOKING HISTORY */}
                {activeTab === "history" && (
                  <div className="bg-white border border-[#E6DFD3] rounded-2xl overflow-x-auto">
                    <div className="px-6 py-4 border-b border-[#EFECE4] flex items-center justify-between">
                      <h2 className="font-display text-lg font-semibold text-[#0E4D4A] flex items-center gap-2">
                        <CalendarCheck2 className="w-5 h-5" /> My Booking History
                      </h2>
                      <span className="text-xs text-[#5A656C]">
                        {bookings.length} booking(s)
                      </span>
                    </div>
                    <table className="w-full text-sm text-left min-w-[640px]">
                      <thead className="bg-[#FAF8F4] border-b border-[#E6DFD3] text-xs uppercase text-[#5A656C]">
                        <tr>
                          <th className="p-3.5">Reference</th>
                          <th className="p-3.5">Rental Item</th>
                          <th className="p-3.5">Dates</th>
                          <th className="p-3.5">Qty</th>
                          <th className="p-3.5">Total</th>
                          <th className="p-3.5">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EFECE4]">
                        {bookings.length === 0 ? (
                          <tr>
                            <td
                              colSpan="6"
                              className="p-10 text-center text-xs text-[#5A656C]"
                            >
                              You have no rental bookings yet.
                            </td>
                          </tr>
                        ) : (
                          bookings.map((b) => (
                            <tr key={b.id} className="hover:bg-[#FAF8F4]/70">
                              <td className="p-3.5 font-mono text-xs font-semibold text-[#0E4D4A]">
                                {b.booking_reference}
                              </td>
                              <td className="p-3.5 font-medium">{b.asset_title}</td>
                              <td className="p-3.5 text-xs">
                                {b.start_date} to {b.end_date}
                              </td>
                              <td className="p-3.5">{b.quantity}</td>
                              <td className="p-3.5 font-semibold">
                                {formatMoney(b.total_amount, b.currency)}
                              </td>
                              <td className="p-3.5">
                                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#F6EFE2] text-[#0E4D4A] capitalize">
                                  {(b.status || "").replaceAll("_", " ")}
                                </span>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* NOTIFICATIONS */}
                {activeTab === "notifications" && (
                  <div className="space-y-4">
                    <div className="bg-white border border-[#E6DFD3] rounded-2xl p-4 flex items-center justify-between gap-3">
                      <p className="text-xs font-semibold text-[#0E4D4A]">
                        {notifications.length} notification(s) - {unreadCount} unread
                      </p>
                      {notifications.length > 0 && (
                        <button
                          type="button"
                          onClick={async () => {
                            await marketplaceApi.clearAllNotifications();
                            setNotifications([]);
                            notify("success", "All notifications cleared.");
                          }}
                          className="px-3.5 py-1.5 rounded-full bg-red-50 text-red-700 text-xs font-semibold cursor-pointer"
                        >
                          Clear All
                        </button>
                      )}
                    </div>

                    {notifications.length === 0 ? (
                      <div className="bg-white border border-[#E6DFD3] rounded-2xl p-12 text-center text-sm text-[#5A656C]">
                        No notifications yet. You will be notified when your bookings are approved or updated.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <motion.div
                          key={n.id}
                          whileHover={{ y: -2 }}
                          className={`bg-white border rounded-2xl p-4 flex items-start justify-between gap-4 ${
                            n.is_read ? "border-[#E6DFD3]" : "border-[#D95D39]"
                          }`}
                        >
                          <div>
                            <p className="text-sm font-semibold text-[#0E4D4A]">
                              {n.title}
                            </p>
                            <p className="text-xs text-[#5A656C] mt-1">
                              {n.message}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {!n.is_read && (
                              <button
                                type="button"
                                onClick={async () => {
                                  await marketplaceApi.markNotificationRead(n.id);
                                  setNotifications((prev) =>
                                    prev.map((x) =>
                                      x.id === n.id ? { ...x, is_read: true } : x
                                    )
                                  );
                                }}
                                className="px-3 py-1 rounded-full bg-[#E5F3F1] text-[#0E4D4A] text-xs font-semibold cursor-pointer"
                              >
                                Mark Read
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={async () => {
                                await marketplaceApi.clearNotification(n.id);
                                setNotifications((prev) =>
                                  prev.filter((x) => x.id !== n.id)
                                );
                              }}
                              className="p-1.5 rounded-full text-red-600 hover:bg-red-50 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </motion.div>
                      ))
                    )}
                  </div>
                )}

                {/* MY PROFILE */}
                {activeTab === "profile" && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        try {
                          const res = await authApi.updateMe(profileForm);
                          setUser(res.data);
                          notify("success", "Profile updated successfully.");
                        } catch {
                          notify("error", "Could not update profile.");
                        }
                      }}
                      className="bg-white border border-[#E6DFD3] rounded-2xl p-6 space-y-4"
                    >
                      <h2 className="font-display text-xl font-semibold text-[#0E4D4A]">
                        Personal Information
                      </h2>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          required
                          value={profileForm.first_name}
                          onChange={(e) =>
                            setProfileForm((p) => ({
                              ...p,
                              first_name: e.target.value,
                            }))
                          }
                          placeholder="First Name"
                          className="px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl"
                        />
                        <input
                          required
                          value={profileForm.last_name}
                          onChange={(e) =>
                            setProfileForm((p) => ({
                              ...p,
                              last_name: e.target.value,
                            }))
                          }
                          placeholder="Last Name"
                          className="px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl"
                        />
                      </div>
                      <input
                        value={profileForm.phone_number}
                        onChange={(e) =>
                          setProfileForm((p) => ({
                            ...p,
                            phone_number: e.target.value,
                          }))
                        }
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
                          setPwForm({
                            current_password: "",
                            new_password: "",
                            confirm_new_password: "",
                          });
                          notify("success", "Password changed successfully.");
                        } catch (err) {
                          const firstErr = Object.values(
                            err.response?.data || {}
                          ).flat()[0];
                          notify(
                            "error",
                            String(firstErr || "Could not change password.")
                          );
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
                        onChange={(e) =>
                          setPwForm((p) => ({
                            ...p,
                            current_password: e.target.value,
                          }))
                        }
                      />
                      <PasswordInput
                        name="new_password"
                        required
                        placeholder="New Password"
                        value={pwForm.new_password}
                        onChange={(e) =>
                          setPwForm((p) => ({ ...p, new_password: e.target.value }))
                        }
                      />
                      <PasswordInput
                        name="confirm_new_password"
                        required
                        placeholder="Confirm New Password"
                        value={pwForm.confirm_new_password}
                        onChange={(e) =>
                          setPwForm((p) => ({
                            ...p,
                            confirm_new_password: e.target.value,
                          }))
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
              </motion.div>
            </AnimatePresence>
          </main>

          {/* Clean Versioned Footer */}
          <footer className="border-t border-[#E6DFD3] bg-white/80 px-4 sm:px-8 py-3.5 text-xs text-[#5A656C] flex flex-wrap items-center justify-between gap-2 shrink-0">
            <span>Copyright (c) 2026 RentZanzibar - Customer Portal</span>
            <span className="font-semibold text-[#0E4D4A]">Version 1.0.0</span>
          </footer>
        </div>
      </div>

      {/* In-Dashboard Rental Detail & Booking Modal (keeps Sidebar & Navbar completely intact) */}
      <AnimatePresence>
        {selectedAsset && detailObj && (
          <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              className="bg-white rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl my-6 max-h-[90vh] flex flex-col"
            >
              <div className="px-6 py-4 border-b border-[#EFECE4] flex items-center justify-between">
                <div className="min-w-0">
                  <span className="text-[11px] font-semibold uppercase text-[#D95D39]">
                    {detailObj.category_name}
                  </span>
                  <h2 className="font-display text-xl font-semibold text-[#0E4D4A] truncate">
                    {detailObj.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedAsset(null)}
                  className="p-2 rounded-full hover:bg-[#FAF8F4] cursor-pointer"
                >
                  <X className="w-5 h-5 text-[#5A656C]" />
                </button>
              </div>

              <div className="p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-12 gap-6">
                {/* Gallery & Details */}
                <div className="md:col-span-7 space-y-4">
                  <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-[#EFECE4]">
                    <img
                      src={detailPhotos[activePhotoIdx] || detailPhotos[0]}
                      alt={detailObj.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  {detailPhotos.length > 1 && (
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {detailPhotos.map((src, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setActivePhotoIdx(idx)}
                          className={`w-16 h-12 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer ${
                            idx === activePhotoIdx
                              ? "border-[#0E4D4A]"
                              : "border-transparent"
                          }`}
                        >
                          <img
                            src={src}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                  <p className="text-xs text-[#5A656C] inline-flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#D95D39]" />
                    {[detailObj.shehia_name, detailObj.district_name, detailObj.island_name]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                  <p className="text-sm text-[#1C2428] leading-relaxed">
                    {detailObj.description}
                  </p>
                  <div className="p-3.5 rounded-xl bg-[#FAF8F4] border border-[#E6DFD3] text-xs space-y-1">
                    <p className="inline-flex items-center gap-1.5 font-semibold text-[#0E4D4A]">
                      <BadgeCheck className="w-4 h-4 text-[#D95D39]" />
                      Provider: {detailObj.provider_name}
                    </p>
                    <p className="text-[#5A656C]">
                      Responsible Person:{" "}
                      <strong className="text-[#1C2428]">
                        {detailObj.responsible_person || detailObj.provider_name}
                      </strong>
                    </p>
                  </div>
                </div>

                {/* Booking Form */}
                <form
                  onSubmit={handleSubmitBooking}
                  className="md:col-span-5 bg-[#FAF8F4] border border-[#E6DFD3] rounded-2xl p-4 space-y-3 h-fit"
                >
                  <div>
                    <p className="font-display text-2xl font-semibold text-[#0E4D4A]">
                      {formatMoney(detailObj.price_amount, detailObj.currency)}
                    </p>
                    <p className="text-xs text-[#5A656C]">
                      {detailObj.pricing_period_display}
                    </p>
                  </div>
                  <div className="flex items-center justify-between text-xs py-2 border-y border-[#E6DFD3]">
                    <span className="inline-flex items-center gap-1 text-[#5A656C]">
                      <Shield className="w-3.5 h-3.5 text-[#0E4D4A]" /> Deposit
                    </span>
                    <strong className="text-[#0E4D4A]">
                      {formatMoney(detailObj.security_deposit || 0, detailObj.currency)}
                    </strong>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Start Date *
                    </label>
                    <input
                      type="date"
                      required
                      value={bookingForm.start_date}
                      onChange={(e) =>
                        setBookingForm((p) => ({ ...p, start_date: e.target.value }))
                      }
                      className="w-full px-3 py-2 text-xs border border-[#E6DFD3] rounded-xl bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      End Date *
                    </label>
                    <input
                      type="date"
                      required
                      value={bookingForm.end_date}
                      onChange={(e) =>
                        setBookingForm((p) => ({ ...p, end_date: e.target.value }))
                      }
                      className="w-full px-3 py-2 text-xs border border-[#E6DFD3] rounded-xl bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Quantity
                    </label>
                    <input
                      type="number"
                      min="1"
                      max={detailObj.available_quantity || 1}
                      value={bookingForm.quantity}
                      onChange={(e) =>
                        setBookingForm((p) => ({ ...p, quantity: e.target.value }))
                      }
                      className="w-full px-3 py-2 text-xs border border-[#E6DFD3] rounded-xl bg-white"
                    />
                  </div>
                  <textarea
                    rows="2"
                    placeholder="Notes for provider (optional)"
                    value={bookingForm.customer_notes}
                    onChange={(e) =>
                      setBookingForm((p) => ({ ...p, customer_notes: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-xs border border-[#E6DFD3] rounded-xl bg-white"
                  />
                  <button
                    type="submit"
                    disabled={submittingBooking}
                    className="w-full py-2.5 rounded-full bg-[#D95D39] hover:bg-[#BF4B2A] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {submittingBooking ? "Submitting..." : "Submit Rental Request"}
                  </button>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
