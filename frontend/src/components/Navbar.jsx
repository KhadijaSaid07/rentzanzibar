import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useScroll, useSpring } from "motion/react";
import { Globe, LayoutDashboard, LogOut, Menu, Scale, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCompare } from "../context/CompareContext";
import { useLanguage } from "../context/LanguageContext";

const LANGUAGES = [
  { code: "en", label: "EN" },
  { code: "sw", label: "SW" },
  { code: "ar", label: "AR" },
];

export function getDashboardPathForRole(role) {
  if (role === "super_admin" || role === "admin") return "/admin-dashboard";
  if (role === "provider" || role === "staff") return "/provider-dashboard";
  return "/customer-dashboard";
}

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { user, isAuthenticated, logout } = useAuth();
  const { compareIds } = useCompare();
  const { language, setLanguage, t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 160,
    damping: 26,
    restDelta: 0.001,
  });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const navLinks = [
    { to: "/", label: t.nav.home, end: true },
    { to: "/explore", label: t.nav.explore },
    { to: "/how-it-works", label: t.nav.howItWorks },
    { to: "/about", label: t.nav.about },
    { to: "/contact", label: t.nav.contact },
  ];

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate("/login", { replace: true });
  };

  const dashboardPath = getDashboardPathForRole(user?.role);

  return (
    <div className="sticky top-0 z-40 px-3 sm:px-5 pt-3 pb-1 pointer-events-none">
      <motion.header
        layout
        transition={{ duration: 0.25 }}
        className={`pointer-events-auto max-w-7xl mx-auto rounded-2xl border transition-all duration-300 overflow-hidden ${
          scrolled
            ? "bg-[#0E4D4A]/95 backdrop-blur-xl border-[#E2C290]/30 shadow-[0_12px_32px_-12px_rgba(9,54,52,0.45)] text-white"
            : "bg-white/88 backdrop-blur-xl border-[#E6DFD3] shadow-[0_8px_24px_-12px_rgba(14,77,74,0.14)] text-[#1C2428]"
        }`}
      >
        <motion.div
          style={{ scaleX }}
          className="h-[2.5px] bg-[#D95D39] origin-left w-full"
        />

        <div className="px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Original RentZanzibar SVG Logo with hover motion */}
          <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }}>
            <Link to="/" className="flex items-center gap-2.5 shrink-0" aria-label="RentZanzibar Home">
              <img
                src="/rentzanzibar-icon.svg"
                alt="RentZanzibar"
                className="h-9 w-9 rounded-lg border border-[#E2C290]/40"
              />
              <div className="hidden sm:block leading-none">
                <p
                  className={`font-display text-lg font-bold tracking-tight transition-colors ${
                    scrolled ? "text-white" : "text-[#0E4D4A]"
                  }`}
                >
                  Rent<span className={scrolled ? "text-[#E2C290]" : "text-[#D95D39]"}>Zanzibar</span>
                </p>
                <p
                  className={`text-[9px] font-semibold tracking-[0.14em] uppercase mt-0.5 ${
                    scrolled ? "text-[#BAD4D1]" : "text-[#5A656C]"
                  }`}
                >
                  {t.brandTagline}
                </p>
              </div>
            </Link>
          </motion.div>

          {/* Centered Nav Links with Hover Lift & Active Pill */}
          <nav className="hidden lg:flex items-center gap-1">
            {navLinks.map((item) => {
              const isActive = item.end
                ? location.pathname === item.to
                : location.pathname.startsWith(item.to);
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className="relative px-3.5 py-1.5 text-sm font-medium rounded-full group"
                >
                  {isActive && (
                    <motion.span
                      layoutId="nav-active-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className={`absolute inset-0 rounded-full -z-10 ${
                        scrolled ? "bg-[#D95D39]" : "bg-[#0E4D4A]"
                      }`}
                    />
                  )}
                  <motion.span
                    whileHover={{ y: -1.5 }}
                    transition={{ duration: 0.16 }}
                    className={`inline-block transition-colors ${
                      isActive
                        ? "text-white"
                        : scrolled
                        ? "text-[#E3ECEB] group-hover:text-[#E2C290]"
                        : "text-[#1C2428] group-hover:text-[#D95D39]"
                    }`}
                  >
                    {item.label}
                  </motion.span>
                </NavLink>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="hidden lg:flex items-center gap-2.5">
            {compareIds.length > 0 && (
              <motion.div whileHover={{ y: -1.5 }} whileTap={{ scale: 0.96 }}>
                <Link
                  to={`/compare?ids=${compareIds.join(",")}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#F6EFE2] text-[#0E4D4A] border border-[#E2C290]"
                >
                  <Scale className="w-3.5 h-3.5" />
                  {t.nav.compare} ({compareIds.length})
                </Link>
              </motion.div>
            )}

            {/* Language Switcher */}
            <div
              className={`inline-flex items-center rounded-full border p-0.5 transition-colors ${
                scrolled
                  ? "border-white/20 bg-white/10"
                  : "border-[#E6DFD3] bg-[#F9F7F2]"
              }`}
              aria-label="Language switcher"
            >
              <Globe
                className={`w-3.5 h-3.5 mx-1.5 ${
                  scrolled ? "text-[#E2C290]" : "text-[#5A656C]"
                }`}
              />
              {LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => setLanguage(lang.code)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-full transition-all cursor-pointer ${
                    language === lang.code
                      ? scrolled
                        ? "bg-[#E2C290] text-[#093634]"
                        : "bg-[#0E4D4A] text-white"
                      : scrolled
                      ? "text-[#E3ECEB] hover:text-white"
                      : "text-[#5A656C] hover:text-[#0E4D4A]"
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>

            {isAuthenticated ? (
              <div className="flex items-center gap-2">
                <motion.div whileHover={{ y: -1.5 }} whileTap={{ scale: 0.97 }}>
                  <Link
                    to={dashboardPath}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
                      scrolled
                        ? "bg-white/15 text-white hover:bg-white/25"
                        : "bg-[#E5F3F1] text-[#0E4D4A] hover:bg-[#D4EAE7]"
                    }`}
                  >
                    <LayoutDashboard className="w-3.5 h-3.5" />
                    {user?.first_name || t.nav.dashboard}
                  </Link>
                </motion.div>
                <motion.button
                  whileHover={{ y: -1.5 }}
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold bg-[#D95D39] text-white hover:bg-[#BF4B2A] transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  {t.nav.logout}
                </motion.button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <motion.div whileHover={{ y: -1.5 }} whileTap={{ scale: 0.97 }}>
                  <Link
                    to="/login"
                    className={`px-4 py-2 text-sm font-semibold rounded-full transition-colors ${
                      scrolled
                        ? "text-white hover:bg-white/12"
                        : "text-[#0E4D4A] hover:bg-[#E5F3F1]"
                    }`}
                  >
                    {t.nav.login}
                  </Link>
                </motion.div>
                <motion.div whileHover={{ y: -1.5, scale: 1.02 }} whileTap={{ scale: 0.97 }}>
                  <Link
                    to="/register"
                    className="px-5 py-2 text-sm font-semibold text-white bg-[#D95D39] hover:bg-[#BF4B2A] rounded-full transition-colors"
                  >
                    {t.nav.register}
                  </Link>
                </motion.div>
              </div>
            )}
          </div>

          {/* Mobile Controls */}
          <div className="flex lg:hidden items-center gap-2">
            <div
              className={`inline-flex items-center rounded-full border p-0.5 ${
                scrolled
                  ? "border-white/20 bg-white/10"
                  : "border-[#E6DFD3] bg-[#F9F7F2]"
              }`}
            >
              {LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => setLanguage(lang.code)}
                  className={`px-2 py-1 text-[11px] font-semibold rounded-full cursor-pointer ${
                    language === lang.code
                      ? scrolled
                        ? "bg-[#E2C290] text-[#093634]"
                        : "bg-[#0E4D4A] text-white"
                      : scrolled
                      ? "text-[#E3ECEB]"
                      : "text-[#5A656C]"
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className={`p-2 rounded-full border cursor-pointer ${
                scrolled
                  ? "border-white/25 bg-white/10 text-white"
                  : "border-[#E6DFD3] bg-[#F9F7F2] text-[#0E4D4A]"
              }`}
              aria-label="Toggle navigation menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Animated Mobile Drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="lg:hidden overflow-hidden border-t border-[#E6DFD3]/30 bg-white text-[#1C2428]"
            >
              <div className="px-4 py-4 space-y-1.5">
                {navLinks.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `block px-4 py-2.5 rounded-xl text-sm font-medium ${
                        isActive
                          ? "bg-[#0E4D4A] text-white"
                          : "text-[#1C2428] hover:bg-[#F9F7F2]"
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
                <div className="pt-3 mt-2 border-t border-[#E6DFD3] flex gap-2">
                  {isAuthenticated ? (
                    <>
                      <Link
                        to={dashboardPath}
                        onClick={() => setMobileOpen(false)}
                        className="flex-1 text-center py-2.5 text-sm font-semibold text-[#0E4D4A] bg-[#E5F3F1] rounded-full"
                      >
                        {t.nav.dashboard}
                      </Link>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex-1 py-2.5 text-sm font-semibold text-white bg-[#D95D39] rounded-full"
                      >
                        {t.nav.logout}
                      </button>
                    </>
                  ) : (
                    <>
                      <Link
                        to="/login"
                        onClick={() => setMobileOpen(false)}
                        className="flex-1 text-center py-2.5 text-sm font-semibold text-[#0E4D4A] border border-[#0E4D4A] rounded-full"
                      >
                        {t.nav.login}
                      </Link>
                      <Link
                        to="/register"
                        onClick={() => setMobileOpen(false)}
                        className="flex-1 text-center py-2.5 text-sm font-semibold text-white bg-[#D95D39] rounded-full"
                      >
                        {t.nav.register}
                      </Link>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.header>
    </div>
  );
}
