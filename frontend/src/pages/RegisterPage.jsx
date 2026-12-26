import { useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, Building2, CheckCircle2, Globe, User } from "lucide-react";
import { getDashboardPathForRole } from "../components/Navbar";
import PasswordInput from "../components/PasswordInput";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { authApi } from "../services/marketplace";

const LANGUAGES = [
  { code: "en", label: "EN" },
  { code: "sw", label: "SW" },
  { code: "ar", label: "AR" },
];

export default function RegisterPage() {
  const { user, isAuthenticated } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const [searchParams] = useSearchParams();
  const initialIntent =
    searchParams.get("role") === "provider" ? "provider" : "customer";

  const [accountIntent, setAccountIntent] = useState(initialIntent);
  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone_number: "",
    preferred_language: language || "en",
    password: "",
    confirm_password: "",
  });
  const [error, setError] = useState("");
  const [successInfo, setSuccessInfo] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated && user) {
    return <Navigate to={getDashboardPathForRole(user.role)} replace />;
  }

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirm_password) {
      setError("Passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await authApi.register({
        ...form,
        account_type: accountIntent,
      });
      setSuccessInfo({
        requiresApproval: Boolean(
          res.data?.requires_approval || accountIntent === "provider"
        ),
        message:
          res.data?.message ||
          (accountIntent === "provider"
            ? "Your provider account is already registered. Please wait for administrator approval before signing in."
            : "Account registered successfully! Please sign in to access your dashboard."),
      });
    } catch (err) {
      const data = err.response?.data;
      if (data && typeof data === "object") {
        const firstMsg = Object.values(data).flat()[0];
        setError(String(firstMsg || "Registration failed. Please verify your details."));
      } else {
        setError("Registration failed. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const backdropImg =
    accountIntent === "provider"
      ? "/images/cat-properties.jpg"
      : "/images/cat-events.jpg";

  return (
    <div className="relative min-h-screen flex flex-col justify-between overflow-hidden bg-[#093634]">
      {/* Dynamic Full-Bleed Zanzibar Backdrop that shifts by chosen role */}
      <AnimatePresence mode="wait">
        <motion.img
          key={backdropImg}
          src={backdropImg}
          alt="Zanzibar rentals"
          initial={{ opacity: 0, scale: 1.03 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45 }}
          className="absolute inset-0 w-full h-full object-cover"
        />
      </AnimatePresence>
      <div className="absolute inset-0 bg-gradient-to-br from-[#093634]/90 via-[#0E4D4A]/76 to-[#1C2428]/88 backdrop-blur-[2px]" />

      {/* Top Bar */}
      <div className="relative z-10 max-w-6xl mx-auto w-full px-4 sm:px-6 pt-6 flex items-center justify-between">
        <motion.div whileHover={{ x: -3 }}>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/12 hover:bg-white/22 backdrop-blur-md border border-white/20 text-xs font-semibold text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> {t.auth.backHome}
          </Link>
        </motion.div>

        <div className="inline-flex items-center rounded-full border border-white/20 bg-white/12 backdrop-blur-md p-0.5">
          <Globe className="w-3.5 h-3.5 text-[#E2C290] mx-2" />
          {LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              type="button"
              onClick={() => setLanguage(lang.code)}
              className={`px-2.5 py-1 text-xs font-semibold rounded-full cursor-pointer transition-colors ${
                language === lang.code
                  ? "bg-[#E2C290] text-[#093634]"
                  : "text-white/85 hover:text-white"
              }`}
            >
              {lang.label}
            </button>
          ))}
        </div>
      </div>

      {/* Centered Floating Glass Registration Card */}
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-2xl mx-auto px-4 my-8"
      >
        <div className="bg-[#FAF8F4]/95 backdrop-blur-xl border border-[#E2C290]/45 rounded-3xl p-6 sm:p-9 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.45)]">
          {/* Original RentZanzibar Logo */}
          <Link to="/" className="flex items-center justify-center gap-3 mb-6">
            <img
              src="/rentzanzibar-icon.svg"
              alt="RentZanzibar"
              className="w-11 h-11 rounded-xl"
            />
            <div className="leading-tight">
              <span className="font-display text-2xl font-bold text-[#0E4D4A] block">
                Rent<span className="text-[#D95D39]">Zanzibar</span>
              </span>
              <span className="text-[10px] font-semibold tracking-[0.14em] uppercase text-[#5A656C]">
                {t.brandTagline}
              </span>
            </div>
          </Link>

          <div className="text-center mb-6">
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#0E4D4A]">
              {successInfo ? "Registration Successful" : t.auth.registerTitle}
            </h1>
            {!successInfo && (
              <p className="text-xs sm:text-sm text-[#5A656C] mt-1">
                {t.auth.registerSubtitle}
              </p>
            )}
          </div>

          {successInfo ? (
            <div className="text-center py-6 space-y-5">
              <div className="w-14 h-14 mx-auto rounded-full bg-[#E5F3F1] text-[#0E4D4A] flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div className="space-y-2 max-w-md mx-auto">
                <h2 className="font-display text-xl font-semibold text-[#0E4D4A]">
                  {successInfo.requiresApproval
                    ? "Account Registered - Waiting for Approval"
                    : "Account Registered Successfully"}
                </h2>
                <p className="text-sm text-[#5A656C] leading-relaxed">
                  {successInfo.message}
                </p>
              </div>
              <div className="pt-2">
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center px-8 py-3 rounded-full bg-[#0E4D4A] hover:bg-[#093634] text-white text-sm font-semibold transition-colors"
                >
                  Go to Login
                </Link>
              </div>
            </div>
          ) : (
          <>
          {/* Interactive Role Selector: Customer vs Rental Provider */}
          <div className="mb-6">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5A656C] mb-2.5">
              {t.auth.chooseRoleLabel}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                {
                  id: "customer",
                  icon: User,
                  title: t.auth.customerRole,
                  desc: t.auth.customerRoleDesc,
                },
                {
                  id: "provider",
                  icon: Building2,
                  title: t.auth.providerRole,
                  desc: t.auth.providerRoleDesc,
                },
              ].map((option) => {
                const selected = accountIntent === option.id;
                return (
                  <motion.button
                    key={option.id}
                    type="button"
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.99 }}
                    onClick={() => setAccountIntent(option.id)}
                    className={`text-left p-4 rounded-2xl border-2 transition-colors cursor-pointer ${
                      selected
                        ? "border-[#0E4D4A] bg-[#E5F3F1]/75"
                        : "border-[#E6DFD3] bg-white hover:border-[#E2C290]"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span
                        className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                          selected
                            ? "bg-[#0E4D4A] text-white"
                            : "bg-[#F9F7F2] text-[#0E4D4A]"
                        }`}
                      >
                        <option.icon className="w-4 h-4" />
                      </span>
                      {selected && (
                        <CheckCircle2 className="w-4 h-4 text-[#0E4D4A]" />
                      )}
                    </div>
                    <p className="font-display text-base font-semibold text-[#0E4D4A]">
                      {option.title}
                    </p>
                    <p className="text-xs text-[#5A656C] mt-1 leading-relaxed">
                      {option.desc}
                    </p>
                  </motion.button>
                );
              })}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">{t.auth.firstName}</label>
                <input
                  name="first_name"
                  required
                  value={form.first_name}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E6DFD3] rounded-xl bg-white focus:border-[#0E4D4A] outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">{t.auth.lastName}</label>
                <input
                  name="last_name"
                  required
                  value={form.last_name}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E6DFD3] rounded-xl bg-white focus:border-[#0E4D4A] outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">{t.auth.email}</label>
              <input
                type="email"
                name="email"
                required
                value={form.email}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E6DFD3] rounded-xl bg-white focus:border-[#0E4D4A] outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">{t.auth.phone}</label>
                <input
                  name="phone_number"
                  value={form.phone_number}
                  onChange={handleChange}
                  placeholder="+255 7XX XXX XXX"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E6DFD3] rounded-xl bg-white focus:border-[#0E4D4A] outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">{t.auth.language}</label>
                <select
                  name="preferred_language"
                  value={form.preferred_language}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E6DFD3] rounded-xl bg-white"
                >
                  <option value="en">English</option>
                  <option value="sw">Kiswahili</option>
                  <option value="ar">Arabic</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">{t.auth.password}</label>
                <PasswordInput
                  name="password"
                  required
                  value={form.password}
                  onChange={handleChange}
                  autoComplete="new-password"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">{t.auth.confirmPassword}</label>
                <PasswordInput
                  name="confirm_password"
                  required
                  value={form.confirm_password}
                  onChange={handleChange}
                  autoComplete="new-password"
                />
              </div>
            </div>

            {error && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
                {error}
              </p>
            )}

            <motion.button
              whileHover={{ scale: 1.015 }}
              whileTap={{ scale: 0.985 }}
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-full bg-[#D95D39] hover:bg-[#BF4B2A] text-white text-sm font-semibold disabled:opacity-60 cursor-pointer transition-colors"
            >
              {submitting ? t.auth.creatingAccount : t.auth.createAccountBtn}
            </motion.button>
          </form>

          <p className="text-xs text-[#5A656C] text-center mt-5">
            {t.auth.haveAccount}{" "}
            <Link
              to="/login"
              className="font-semibold text-[#0E4D4A] hover:underline"
            >
              {t.auth.loginLink}
            </Link>
          </p>
          </>
          )}
        </div>
      </motion.div>

      <div className="relative z-10 text-center text-xs text-[#D1E3E1] pb-5">
        © {new Date().getFullYear()} RentZanzibar - Unguja & Pemba
      </div>
    </div>
  );
}
