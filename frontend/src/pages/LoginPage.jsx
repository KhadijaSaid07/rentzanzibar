import { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "motion/react";
import { ArrowLeft, Globe } from "lucide-react";
import { getDashboardPathForRole } from "../components/Navbar";
import PasswordInput from "../components/PasswordInput";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";

const LANGUAGES = [
  { code: "en", label: "EN" },
  { code: "sw", label: "SW" },
  { code: "ar", label: "AR" },
];

export default function LoginPage() {
  const { user, isAuthenticated, login } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const explicitNext = searchParams.get("next");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated && user) {
    return <Navigate to={getDashboardPathForRole(user.role)} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const loggedInUser = await login(email, password);
      const destination =
        explicitNext || getDashboardPathForRole(loggedInUser?.role);
      navigate(destination, { replace: true });
    } catch (err) {
      const data = err.response?.data;
      const detail = data?.detail;
      const fallbackMsg =
        data && typeof data === "object"
          ? Object.values(data).flat()[0]
          : null;
      setError(
        Array.isArray(detail)
          ? detail[0]
          : detail ||
              fallbackMsg ||
              "Invalid email or password. Please check your credentials."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col justify-between overflow-hidden bg-[#093634]">
      {/* Full-Bleed Zanzibar Coastal Photography Backdrop */}
      <img
        src="/images/hero-zanzibar.jpg"
        alt="Zanzibar coast"
        className="absolute inset-0 w-full h-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-br from-[#093634]/88 via-[#0E4D4A]/72 to-[#1C2428]/85 backdrop-blur-[2px]" />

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

      {/* Centered Floating Glass Card */}
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-md mx-auto px-4 my-10"
      >
        <div className="bg-[#FAF8F4]/95 backdrop-blur-xl border border-[#E2C290]/45 rounded-3xl p-7 sm:p-9 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.45)]">
          {/* Original RentZanzibar Logo */}
          <Link to="/" className="flex flex-col items-center text-center mb-7">
            <img
              src="/rentzanzibar-icon.svg"
              alt="RentZanzibar"
              className="w-13 h-13 rounded-2xl mb-3"
            />
            <span className="font-display text-2xl font-bold text-[#0E4D4A]">
              Rent<span className="text-[#D95D39]">Zanzibar</span>
            </span>
            <span className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#5A656C] mt-0.5">
              {t.brandTagline}
            </span>
          </Link>

          <div className="text-center mb-6">
            <h1 className="font-display text-2xl font-semibold text-[#0E4D4A]">
              {t.auth.loginTitle}
            </h1>
            <p className="text-xs text-[#5A656C] mt-1">{t.auth.loginSubtitle}</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#1C2428] mb-1.5">
                {t.auth.email}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E6DFD3] rounded-xl bg-white focus:border-[#0E4D4A] outline-none transition-colors"
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1C2428] mb-1.5">
                {t.auth.password}
              </label>
              <PasswordInput
                name="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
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
              className="w-full py-3 rounded-full bg-[#0E4D4A] hover:bg-[#093634] text-white text-sm font-semibold disabled:opacity-60 cursor-pointer transition-colors"
            >
              {submitting ? t.auth.signingIn : t.auth.signInBtn}
            </motion.button>
          </form>

          <p className="text-xs text-[#5A656C] text-center mt-6">
            {t.auth.noAccount}{" "}
            <Link
              to={
                explicitNext
                  ? `/register?next=${encodeURIComponent(explicitNext)}`
                  : "/register"
              }
              className="font-semibold text-[#D95D39] hover:underline"
            >
              {t.auth.createAccountLink}
            </Link>
          </p>
        </div>
      </motion.div>

      <div className="relative z-10 text-center text-xs text-[#D1E3E1] pb-5">
        © {new Date().getFullYear()} RentZanzibar - Unguja & Pemba
      </div>
    </div>
  );
}
