import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import PageTransition from "../components/PageTransition";
import { useAuth } from "../context/AuthContext";

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextPath = searchParams.get("next") || "/";

  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone_number: "",
    preferred_language: "en",
    password: "",
    confirm_password: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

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
      await register(form);
      navigate(nextPath, { replace: true });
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

  return (
    <PageTransition>
      <div className="max-w-lg mx-auto px-4 py-12">
        <div className="bg-white border border-[#E5DFD3] rounded-lg p-7">
          <h1 className="font-display text-2xl font-semibold text-[#183B3A] mb-1">
            Create your RentZanzibar account
          </h1>
          <p className="text-sm text-[#5F666C] mb-6">
            Register once to save favourites, request rentals, or apply as a verified provider.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">First Name</label>
                <input
                  name="first_name"
                  required
                  value={form.first_name}
                  onChange={handleChange}
                  className="w-full px-3 py-2 text-sm border border-[#E5DFD3] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Last Name</label>
                <input
                  name="last_name"
                  required
                  value={form.last_name}
                  onChange={handleChange}
                  className="w-full px-3 py-2 text-sm border border-[#E5DFD3] rounded-md"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Email Address</label>
              <input
                type="email"
                name="email"
                required
                value={form.email}
                onChange={handleChange}
                className="w-full px-3 py-2 text-sm border border-[#E5DFD3] rounded-md"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Phone Number</label>
                <input
                  name="phone_number"
                  value={form.phone_number}
                  onChange={handleChange}
                  placeholder="+255 7XX XXX XXX"
                  className="w-full px-3 py-2 text-sm border border-[#E5DFD3] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Preferred Language</label>
                <select
                  name="preferred_language"
                  value={form.preferred_language}
                  onChange={handleChange}
                  className="w-full px-3 py-2 text-sm border border-[#E5DFD3] rounded-md bg-white"
                >
                  <option value="en">English</option>
                  <option value="sw">Kiswahili</option>
                  <option value="ar">Arabic</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Password</label>
                <input
                  type="password"
                  name="password"
                  required
                  value={form.password}
                  onChange={handleChange}
                  className="w-full px-3 py-2 text-sm border border-[#E5DFD3] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Confirm Password</label>
                <input
                  type="password"
                  name="confirm_password"
                  required
                  value={form.confirm_password}
                  onChange={handleChange}
                  className="w-full px-3 py-2 text-sm border border-[#E5DFD3] rounded-md"
                />
              </div>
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
              {submitting ? "Creating account..." : "Create Account"}
            </button>
          </form>

          <p className="text-xs text-[#5F666C] text-center mt-5">
            Already have an account?{" "}
            <Link
              to={`/login?next=${encodeURIComponent(nextPath)}`}
              className="font-semibold text-[#C96D4B] hover:underline"
            >
              Log in
            </Link>
          </p>
        </div>
      </div>
    </PageTransition>
  );
}
