import { useCallback, useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import {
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
  ShieldCheck,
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
    heading: "MENU",
    items: [
      { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
      { id: "browse", label: "Browse Rentals", icon: Compass },
      { id: "favourites", label: "My Favourites", icon: Heart },
      { id: "history", label: "Booking History", icon: History },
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

  // Browse Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [islandFilter, setIslandFilter] = useState("");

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
        notify("success", "Removed from favourites.");
      } else {
        const res = await marketplaceApi.addFavourite(assetId);
        setFavourites((prev) => [res.data, ...prev]);
        notify("success", "Saved to your favourites.");
      }
    } catch {
      notify("error", "Could not update favourites.");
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

  const initials = `${user.first_name?.[0] || "U"}${user.last_name?.[0] || ""}`.toUpperCase();
  const activeLabel =
    NAV_ITEMS.find((i) => i.id === activeTab)?.label || "Dashboard";

  return (
    <div className="min-h-screen flex rz-canvas-bg text-[#1C2428] overflow-x-hidden">
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-black/45 z-40 lg:hidden"
        />
      )}

      {/* Left Sidebar (Desktop Collapsible without affecting layout alignment + Mobile Drawer) */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen bg-[#093634] text-white flex flex-col justify-between shrink-0 transition-all duration-300 ${
          sidebarOpen ? "translate-x-0 w-64" : "-translate-x-full lg:translate-x-0"
        } ${desktopSidebarCollapsed ? "lg:w-0 lg:overflow-hidden" : "lg:w-64"}`}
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
                        {item.id === "favourites" && favourites.length > 0 && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#E2C290] text-[#093634]">
                            {favourites.length}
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

      {/* Main Content Area (flex-1 min-w-0 keeps desktop content stable and unaffected) */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-lg border-b border-[#E6DFD3] px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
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
            </button>
            <div className="leading-tight truncate">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5A656C]">
                Home &gt; <span className="text-[#D95D39]">{activeLabel}</span>
              </p>
              <h1 className="font-display text-lg sm:text-xl font-semibold text-[#0E4D4A] truncate">
                {activeLabel}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={loadAll}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#E6DFD3] bg-[#FAF8F4] text-xs font-semibold text-[#0E4D4A] cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            {/* Profile & Logout Dropdown Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((p) => !p)}
                className="flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full border border-[#E6DFD3] bg-[#FAF8F4] hover:border-[#0E4D4A] cursor-pointer"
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
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    className="absolute right-0 mt-2 w-52 bg-white border border-[#E6DFD3] rounded-2xl shadow-lg p-1.5 z-50"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab("profile");
                        setProfileMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#1C2428] hover:bg-[#FAF8F4] cursor-pointer"
                    >
                      <User className="w-4 h-4 text-[#0E4D4A]" /> My Profile
                    </button>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" /> Log Out
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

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
          {/* DASHBOARD OVERVIEW */}
          {activeTab === "dashboard" && (
            <div className="space-y-6">
              {/* Customer Workspace Card (SUZA-inspired clean structure) */}
              <div className="bg-white border border-[#E6DFD3] rounded-2xl p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0E4D4A]">
                      CUSTOMER WORKSPACE
                    </p>
                    <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C2428] mt-1">
                      {user.first_name} {user.last_name}
                    </h2>
                    <p className="text-xs text-[#5A656C] mt-0.5">
                      {user.email} - Verified Zanzibar Marketplace Member
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E5F3F1] text-[#0E4D4A] text-xs font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5" /> Account Active
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-4 rounded-xl bg-[#FAF8F4] border border-[#EFECE4]">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#5A656C]">
                      ACCOUNT ROLE
                    </p>
                    <p className="text-sm font-semibold text-[#1C2428] mt-1">
                      Customer
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#FAF8F4] border border-[#EFECE4]">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#5A656C]">
                      CONTACT PHONE
                    </p>
                    <p className="text-sm font-semibold text-[#1C2428] mt-1">
                      {user.phone_number || "Not added yet"}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#FAF8F4] border border-[#EFECE4]">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#5A656C]">
                      COVERAGE
                    </p>
                    <p className="text-sm font-semibold text-[#1C2428] mt-1">
                      Unguja & Pemba, Zanzibar
                    </p>
                  </div>
                </div>
              </div>

              {/* Summary KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-[#E6DFD3] rounded-2xl p-5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#5A656C]">
                    TOTAL BOOKINGS
                  </p>
                  <p className="font-display text-3xl font-semibold text-[#0E4D4A] mt-2">
                    {bookings.length}
                  </p>
                </div>
                <div className="bg-white border border-[#E6DFD3] rounded-2xl p-5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#5A656C]">
                    ACTIVE / PENDING
                  </p>
                  <p className="font-display text-3xl font-semibold text-[#D95D39] mt-2">
                    {activeBookingsCount}
                  </p>
                </div>
                <div className="bg-white border border-[#E6DFD3] rounded-2xl p-5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#5A656C]">
                    SAVED FAVOURITES
                  </p>
                  <p className="font-display text-3xl font-semibold text-[#0E4D4A] mt-2">
                    {favourites.length}
                  </p>
                </div>
                <div className="bg-white border border-[#E6DFD3] rounded-2xl p-5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#5A656C]">
                    COMPLETED RENTALS
                  </p>
                  <p className="font-display text-3xl font-semibold text-[#0E4D4A] mt-2">
                    {completedBookingsCount}
                  </p>
                </div>
              </div>

              {/* Financial & Quick Action Overview */}
              <div className="bg-white border border-[#E6DFD3] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#5A656C]">
                    RENTAL SPEND SUMMARY
                  </p>
                  <p className="font-display text-2xl font-semibold text-[#0E4D4A] mt-1">
                    {formatMoney(totalSpent)}
                  </p>
                  <p className="text-xs text-[#5A656C] mt-0.5">
                    Confirmed and completed bookings across Zanzibar.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab("browse")}
                    className="px-5 py-2.5 rounded-full bg-[#0E4D4A] text-white text-xs font-semibold cursor-pointer"
                  >
                    Browse Rentals
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("favourites")}
                    className="px-5 py-2.5 rounded-full bg-[#FAF8F4] border border-[#E6DFD3] text-[#0E4D4A] text-xs font-semibold cursor-pointer"
                  >
                    View Favourites ({favourites.length})
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* BROWSE RENTALS INSIDE DASHBOARD */}
          {activeTab === "browse" && (
            <div className="space-y-5">
              <div className="bg-white border border-[#E6DFD3] rounded-2xl p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
                <div className="md:col-span-2 flex items-center gap-2 px-3 py-2 rounded-xl border border-[#E6DFD3] bg-[#FAF8F4]">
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
                  className="px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl bg-white"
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
                  className="px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl bg-white"
                >
                  <option value="">All Islands</option>
                  {islands.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name}
                    </option>
                  ))}
                </select>
              </div>

              {filteredListings.length === 0 ? (
                <div className="bg-white border border-[#E6DFD3] rounded-2xl p-12 text-center text-sm text-[#5A656C]">
                  No approved rentals match your filter yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {filteredListings.map((item) => {
                    const isFav = favouriteAssetIds.has(item.id);
                    return (
                      <div
                        key={item.id}
                        className="bg-white border border-[#E6DFD3] rounded-2xl overflow-hidden flex flex-col"
                      >
                        <div className="relative aspect-[4/3] bg-[#EFECE4]">
                          <img
                            src={
                              item.primary_image ||
                              getCategoryMedia(item.category_slug).image
                            }
                            alt={item.title}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => handleToggleFavourite(item.id)}
                            className={`absolute top-3 right-3 p-2 rounded-full border cursor-pointer transition-colors ${
                              isFav
                                ? "bg-[#D95D39] text-white border-[#D95D39]"
                                : "bg-white/90 text-[#0E4D4A] border-white"
                            }`}
                            title={isFav ? "Remove favourite" : "Save favourite"}
                          >
                            <Heart className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="p-4 flex-1 flex flex-col">
                          <span className="text-[11px] font-semibold text-[#D95D39]">
                            {item.category_name}
                          </span>
                          <h3 className="font-display text-lg font-semibold text-[#0E4D4A] mt-0.5 line-clamp-1">
                            {item.title}
                          </h3>
                          <p className="text-xs text-[#5A656C] inline-flex items-center gap-1 mt-1">
                            <MapPin className="w-3.5 h-3.5 text-[#D95D39]" />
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
                              <p className="text-sm font-bold text-[#0E4D4A]">
                                {formatMoney(item.price_amount, item.currency)}
                              </p>
                              <p className="text-[10px] text-[#5A656C]">
                                {item.pricing_period_display}
                              </p>
                            </div>
                            <Link
                              to={`/rentals/${item.id}`}
                              className="px-3.5 py-2 rounded-full bg-[#0E4D4A] text-white text-xs font-semibold"
                            >
                              View & Rent
                            </Link>
                          </div>
                        </div>
                      </div>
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
                  <p className="text-sm text-[#5A656C]">
                    You have not saved any favourite rentals yet.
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
                      <div
                        key={fav.id}
                        className="bg-white border border-[#E6DFD3] rounded-2xl p-5 flex items-center justify-between gap-4"
                      >
                        <div className="min-w-0">
                          <h3 className="font-display text-lg font-semibold text-[#0E4D4A] truncate">
                            {asset.title || `Rental #${assetId}`}
                          </h3>
                          <p className="text-xs text-[#5A656C]">
                            {asset.category_name} -{" "}
                            {asset.price_amount
                              ? formatMoney(asset.price_amount, asset.currency)
                              : ""}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Link
                            to={`/rentals/${assetId}`}
                            className="px-3.5 py-2 rounded-full bg-[#0E4D4A] text-white text-xs font-semibold"
                          >
                            View
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleToggleFavourite(assetId)}
                            className="px-3 py-2 rounded-full bg-red-50 text-red-700 text-xs font-semibold cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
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
                      setProfileForm((p) => ({ ...p, first_name: e.target.value }))
                    }
                    placeholder="First Name"
                    className="px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl"
                  />
                  <input
                    required
                    value={profileForm.last_name}
                    onChange={(e) =>
                      setProfileForm((p) => ({ ...p, last_name: e.target.value }))
                    }
                    placeholder="Last Name"
                    className="px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl"
                  />
                </div>
                <input
                  value={profileForm.phone_number}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, phone_number: e.target.value }))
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
                    const firstErr = Object.values(err.response?.data || {}).flat()[0];
                    notify("error", String(firstErr || "Could not change password."));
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
                    setPwForm((p) => ({ ...p, current_password: e.target.value }))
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
        </main>

        {/* Clean Versioned Footer */}
        <footer className="border-t border-[#E6DFD3] bg-white/80 px-4 sm:px-8 py-3.5 text-xs text-[#5A656C] flex flex-wrap items-center justify-between gap-2">
          <span>Copyright (c) 2026 RentZanzibar - Customer Portal</span>
          <span className="font-semibold text-[#0E4D4A]">Version 1.0.0</span>
        </footer>
      </div>
    </div>
  );
}
