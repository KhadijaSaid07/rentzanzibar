import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import PageTransition from "../components/PageTransition";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextPath = searchParams.get("next") || "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login(email, password);
      navigate(nextPath, { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Invalid email or password. Please check your credentials."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageTransition>
      <div className="max-w-md mx-auto px-4 py-14">
        <div className="bg-white border border-[#E5DFD3] rounded-lg p-7">
          <h1 className="font-display text-2xl font-semibold text-[#183B3A] mb-1">
            Log in to RentZanzibar
          </h1>
          <p className="text-sm text-[#5F666C] mb-6">
            Access your bookings, saved favourites, or provider account.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#303438] mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-[#E5DFD3] rounded-md"
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#303438] mb-1">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-[#E5DFD3] rounded-md"
              />
            </div>

            {error && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded p-2.5">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-md bg-[#183B3A] hover:bg-[#122E2D] text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
            >
              {submitting ? "Signing in..." : "Log In"}
            </button>
          </form>

          <p className="text-xs text-[#5F666C] text-center mt-5">
            New to RentZanzibar?{" "}
            <Link
              to={`/register?next=${encodeURIComponent(nextPath)}`}
              className="font-semibold text-[#C96D4B] hover:underline"
            >
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </PageTransition>
  );
}
