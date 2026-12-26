import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { Globe, LogOut, Menu, Scale, User, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCompare } from "../context/CompareContext";
import { useLanguage } from "../context/LanguageContext";

const LANGUAGES = [
  { code: "en", label: "EN" },
  { code: "sw", label: "SW" },
  { code: "ar", label: "AR" },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, isAuthenticated, logout } = useAuth();
  const { compareIds } = useCompare();
  const { language, setLanguage, t } = useLanguage();
  const navigate = useNavigate();

  const navLinks = [
    { to: "/", label: t.nav.home, end: true },
    { to: "/explore", label: t.nav.explore },
    { to: "/how-it-works", label: t.nav.howItWorks },
    { to: "/become-a-provider", label: t.nav.becomeProvider },
    { to: "/about", label: t.nav.about },
    { to: "/contact", label: t.nav.contact },
  ];

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-40 bg-[#F8F6F1]/95 backdrop-blur-md border-b border-[#E5DFD3]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-4">
        {/* Original RentZanzibar SVG Logo */}
        <Link to="/" className="flex items-center shrink-0" aria-label="RentZanzibar Home">
          <img
            src="/rentzanzibar-logo.svg"
            alt="RentZanzibar"
            className="h-10 hidden sm:block"
          />
          <img
            src="/rentzanzibar-icon.svg"
            alt="RentZanzibar"
            className="h-9 w-9 sm:hidden"
          />
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden lg:flex items-center gap-1">
          {navLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `relative px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                  isActive
                    ? "text-[#183B3A] bg-[#F3EAD9]"
                    : "text-[#303438] hover:text-[#183B3A] hover:bg-[#EFECE4]"
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Right Actions */}
        <div className="hidden lg:flex items-center gap-3">
          {compareIds.length > 0 && (
            <Link
              to={`/compare?ids=${compareIds.join(",")}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-[#F3EAD9] text-[#183B3A] border border-[#D8B990] hover:bg-[#EBDAC0] transition-colors"
            >
              <Scale className="w-3.5 h-3.5" />
              {t.nav.compare} ({compareIds.length})
            </Link>
          )}

          {/* Language Switcher */}
          <div
            className="inline-flex items-center rounded-md border border-[#E5DFD3] bg-white p-0.5"
            aria-label="Language switcher"
          >
            <Globe className="w-3.5 h-3.5 text-[#5F666C] mx-1.5" />
            {LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => setLanguage(lang.code)}
                className={`px-2 py-1 text-xs font-semibold rounded transition-colors cursor-pointer ${
                  language === lang.code
                    ? "bg-[#183B3A] text-white"
                    : "text-[#5F666C] hover:text-[#183B3A]"
                }`}
              >
                {lang.label}
              </button>
            ))}
          </div>

          {isAuthenticated ? (
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white border border-[#E5DFD3] text-xs font-medium text-[#303438]">
                <User className="w-3.5 h-3.5 text-[#183B3A]" />
                {user?.first_name || user?.email}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold text-[#C96D4B] border border-[#C96D4B]/40 hover:bg-[#C96D4B] hover:text-white transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                {t.nav.logout}
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="px-3.5 py-2 text-sm font-semibold text-[#183B3A] hover:bg-[#EFECE4] rounded-md transition-colors"
              >
                {t.nav.login}
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 text-sm font-semibold text-white bg-[#183B3A] hover:bg-[#122E2D] rounded-md transition-colors"
              >
                {t.nav.register}
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Controls */}
        <div className="flex lg:hidden items-center gap-2">
          <div className="inline-flex items-center rounded-md border border-[#E5DFD3] bg-white p-0.5">
            {LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => setLanguage(lang.code)}
                className={`px-1.5 py-1 text-[11px] font-semibold rounded cursor-pointer ${
                  language === lang.code
                    ? "bg-[#183B3A] text-white"
                    : "text-[#5F666C]"
                }`}
              >
                {lang.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="p-2 rounded-md border border-[#E5DFD3] bg-white text-[#183B3A]"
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
            className="lg:hidden overflow-hidden border-t border-[#E5DFD3] bg-[#F8F6F1]"
          >
            <div className="px-4 py-4 space-y-1.5">
              {navLinks.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `block px-3 py-2.5 rounded-md text-sm font-medium ${
                      isActive
                        ? "bg-[#F3EAD9] text-[#183B3A]"
                        : "text-[#303438] hover:bg-[#EFECE4]"
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              {compareIds.length > 0 && (
                <Link
                  to={`/compare?ids=${compareIds.join(",")}`}
                  onClick={() => setMobileOpen(false)}
                  className="block px-3 py-2.5 rounded-md text-sm font-semibold text-[#183B3A] bg-[#F3EAD9]"
                >
                  {t.nav.compare} ({compareIds.length})
                </Link>
              )}
              <div className="pt-3 mt-2 border-t border-[#E5DFD3] flex gap-2">
                {isAuthenticated ? (
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full py-2.5 text-sm font-semibold text-white bg-[#C96D4B] rounded-md"
                  >
                    {t.nav.logout} ({user?.first_name || user?.email})
                  </button>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setMobileOpen(false)}
                      className="flex-1 text-center py-2.5 text-sm font-semibold text-[#183B3A] border border-[#183B3A] rounded-md"
                    >
                      {t.nav.login}
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setMobileOpen(false)}
                      className="flex-1 text-center py-2.5 text-sm font-semibold text-white bg-[#183B3A] rounded-md"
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
    </header>
  );
}
