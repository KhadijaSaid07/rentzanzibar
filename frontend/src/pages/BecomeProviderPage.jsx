import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BadgeCheck, Building2, CheckCircle2, ShieldCheck } from "lucide-react";
import PageTransition from "../components/PageTransition";
import { useAuth } from "../context/AuthContext";
import { marketplaceApi } from "../services/marketplace";

export default function BecomeProviderPage() {
  const { isAuthenticated, user } = useAuth();
  const [existingProfile, setExistingProfile] = useState(null);
  const [islands, setIslands] = useState([]);
  const [regions, setRegions] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [shehias, setShehias] = useState([]);

  const [form, setForm] = useState({
    provider_type: "individual",
    display_name: "",
    business_name: "",
    business_registration_number: "",
    contact_phone: "",
    contact_email: "",
    description: "",
    island: "",
    region: "",
    district: "",
    shehia: "",
    street_address: "",
    submission_notes: "",
  });

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    marketplaceApi
      .getIslands()
      .then((res) => setIslands(res.data.results || res.data || []))
      .catch(() => {});

    if (isAuthenticated) {
      setForm((prev) => ({
        ...prev,
        contact_email: prev.contact_email || user?.email || "",
        contact_phone: prev.contact_phone || user?.phone_number || "",
      }));
      marketplaceApi
        .getMyProviderProfile()
        .then((res) => setExistingProfile(res.data))
        .catch(() => setExistingProfile(null));
    }
  }, [isAuthenticated, user]);

  useEffect(() => {
    if (!form.island) return setRegions([]);
    marketplaceApi
      .getRegions({ island: form.island })
      .then((res) => setRegions(res.data.results || res.data || []))
      .catch(() => setRegions([]));
  }, [form.island]);

  useEffect(() => {
    if (!form.region) return setDistricts([]);
    marketplaceApi
      .getDistricts({ region: form.region })
      .then((res) => setDistricts(res.data.results || res.data || []))
      .catch(() => setDistricts([]));
  }, [form.region]);

  useEffect(() => {
    if (!form.district) return setShehias([]);
    marketplaceApi
      .getShehias({ district: form.district })
      .then((res) => setShehias(res.data.results || res.data || []))
      .catch(() => setShehias([]));
  }, [form.district]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => {
      const next = { ...prev, [name]: value };
      if (name === "island") {
        next.region = "";
        next.district = "";
        next.shehia = "";
      }
      if (name === "region") {
        next.district = "";
        next.shehia = "";
      }
      if (name === "district") next.shehia = "";
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSubmitting(true);
    try {
      const payload = { ...form };
      if (!payload.shehia) delete payload.shehia;
      const res = await marketplaceApi.applyProvider(payload);
      setExistingProfile(res.data);
      setSuccess("Provider application submitted for administrator verification.");
    } catch (err) {
      const data = err.response?.data;
      const firstMsg =
        data && typeof data === "object"
          ? Object.values(data).flat()[0]
          : "Could not submit provider application.";
      setError(String(firstMsg));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageTransition>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-10">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#C96D4B] mb-2">
            <Building2 className="w-4 h-4" /> Partner With RentZanzibar
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#183B3A]">
            Become a Verified Rental Provider
          </h1>
          <p className="text-sm text-[#5F666C] mt-2 max-w-2xl">
            List properties, vehicles, construction tools, event gear, or other assets
            across Unguja and Pemba. Every provider is verified by an administrator
            before publishing listings.
          </p>
        </div>

        {!isAuthenticated ? (
          <div className="bg-white border border-[#E5DFD3] rounded-lg p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#183B3A] mb-1">
                Sign in or create an account to apply
              </h2>
              <p className="text-sm text-[#5F666C]">
                Your account links your provider profile, verification status, and rental dashboard.
              </p>
            </div>
            <div className="flex gap-3 shrink-0">
              <Link
                to="/login?next=/become-a-provider"
                className="px-4 py-2.5 text-sm font-semibold rounded-md border border-[#183B3A] text-[#183B3A]"
              >
                Log In
              </Link>
              <Link
                to="/register?next=/become-a-provider"
                className="px-4 py-2.5 text-sm font-semibold rounded-md bg-[#183B3A] text-white"
              >
                Register
              </Link>
            </div>
          </div>
        ) : existingProfile ? (
          <div className="bg-white border border-[#E5DFD3] rounded-lg p-8 space-y-4">
            <div className="flex items-center gap-2 text-[#183B3A]">
              <BadgeCheck className="w-6 h-6 text-[#C96D4B]" />
              <h2 className="font-display text-2xl font-semibold">
                {existingProfile.display_name}
              </h2>
            </div>
            <p className="text-sm text-[#5F666C]">
              Verification Status:{" "}
              <span className="font-semibold uppercase text-[#183B3A]">
                {existingProfile.verification_status.replaceAll("_", " ")}
              </span>
            </p>
            {success && (
              <p className="text-sm text-[#183B3A] bg-[#E8F0EF] p-3 rounded-md flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" /> {success}
              </p>
            )}
            <p className="text-sm text-[#5F666C]">
              Location: {existingProfile.district_name}, {existingProfile.region_name},{" "}
              {existingProfile.island_name}
            </p>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="bg-white border border-[#E5DFD3] rounded-lg p-6 sm:p-8 space-y-5"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Provider Type</label>
                <select
                  name="provider_type"
                  value={form.provider_type}
                  onChange={handleChange}
                  className="w-full px-3 py-2 text-sm border border-[#E5DFD3] rounded-md bg-white"
                >
                  <option value="individual">Individual Provider</option>
                  <option value="business">Business Provider</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Public Display Name
                </label>
                <input
                  name="display_name"
                  required
                  value={form.display_name}
                  onChange={handleChange}
                  className="w-full px-3 py-2 text-sm border border-[#E5DFD3] rounded-md"
                />
              </div>
            </div>

            {form.provider_type === "business" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Registered Business Name *
                  </label>
                  <input
                    name="business_name"
                    required
                    value={form.business_name}
                    onChange={handleChange}
                    className="w-full px-3 py-2 text-sm border border-[#E5DFD3] rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Registration / License Number (Private)
                  </label>
                  <input
                    name="business_registration_number"
                    value={form.business_registration_number}
                    onChange={handleChange}
                    className="w-full px-3 py-2 text-sm border border-[#E5DFD3] rounded-md"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Contact Phone *</label>
                <input
                  name="contact_phone"
                  required
                  value={form.contact_phone}
                  onChange={handleChange}
                  className="w-full px-3 py-2 text-sm border border-[#E5DFD3] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Contact Email *</label>
                <input
                  type="email"
                  name="contact_email"
                  required
                  value={form.contact_email}
                  onChange={handleChange}
                  className="w-full px-3 py-2 text-sm border border-[#E5DFD3] rounded-md"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <select
                name="island"
                required
                value={form.island}
                onChange={handleChange}
                className="px-3 py-2 text-sm border border-[#E5DFD3] rounded-md bg-white"
              >
                <option value="">Select Island *</option>
                {islands.map((i) => (
                  <option key={i.id} value={i.id}>{i.name}</option>
                ))}
              </select>

              <select
                name="region"
                required
                disabled={!form.island}
                value={form.region}
                onChange={handleChange}
                className="px-3 py-2 text-sm border border-[#E5DFD3] rounded-md bg-white disabled:opacity-50"
              >
                <option value="">Select Region *</option>
                {regions.map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>

              <select
                name="district"
                required
                disabled={!form.region}
                value={form.district}
                onChange={handleChange}
                className="px-3 py-2 text-sm border border-[#E5DFD3] rounded-md bg-white disabled:opacity-50"
              >
                <option value="">Select District *</option>
                {districts.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>

              <select
                name="shehia"
                disabled={!form.district}
                value={form.shehia}
                onChange={handleChange}
                className="px-3 py-2 text-sm border border-[#E5DFD3] rounded-md bg-white disabled:opacity-50"
              >
                <option value="">Shehia (Optional)</option>
                {shehias.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Exact Street Address (Kept Private)
              </label>
              <input
                name="street_address"
                value={form.street_address}
                onChange={handleChange}
                className="w-full px-3 py-2 text-sm border border-[#E5DFD3] rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                About Your Rental Services
              </label>
              <textarea
                name="description"
                rows="3"
                value={form.description}
                onChange={handleChange}
                className="w-full px-3 py-2 text-sm border border-[#E5DFD3] rounded-md"
              />
            </div>

            {error && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded p-3">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-3 rounded-md bg-[#183B3A] hover:bg-[#122E2D] text-white text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              {submitting ? "Submitting..." : "Submit Provider Application"}
            </button>
          </form>
        )}
      </div>
    </PageTransition>
  );
}
