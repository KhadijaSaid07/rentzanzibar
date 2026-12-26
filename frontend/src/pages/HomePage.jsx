import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  CalendarCheck2,
  CheckCircle2,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import CategoryIcon from "../components/CategoryIcon";
import PageTransition from "../components/PageTransition";
import RentalCard from "../components/RentalCard";
import { useLanguage } from "../context/LanguageContext";
import { marketplaceApi } from "../services/marketplace";

export default function HomePage() {
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [islands, setIslands] = useState([]);
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedIsland, setSelectedIsland] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      marketplaceApi.getCategories(),
      marketplaceApi.getIslands(),
      marketplaceApi.getListings({ page_size: 6 }),
    ])
      .then(([catRes, islandRes, listRes]) => {
        if (!active) return;
        setCategories(catRes.data.results || catRes.data || []);
        setIslands(islandRes.data.results || islandRes.data || []);
        setListings(listRes.data.results || []);
      })
      .catch(() => {
        // Keep empty state gracefully if backend is offline
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set("search", searchQuery.trim());
    if (selectedIsland) params.set("island", selectedIsland);
    if (selectedCategory) params.set("category", selectedCategory);
    navigate(`/explore?${params.toString()}`);
  };

  return (
    <PageTransition>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#183B3A] text-[#F8F6F1]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-22">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-8"
            >
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-[#D8B990]/40 text-xs font-semibold text-[#D8B990] mb-5">
                <ShieldCheck className="w-3.5 h-3.5" />
                {t.hero.badge}
              </span>

              <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight leading-tight text-white mb-5">
                {t.hero.title}
              </h1>

              <p className="text-base sm:text-lg text-[#D6E0DF] max-w-2xl leading-relaxed mb-8">
                {t.hero.subtitle}
              </p>

              {/* Live Marketplace Search Bar */}
              <form
                onSubmit={handleSearch}
                className="bg-[#F8F6F1] p-2.5 rounded-lg grid grid-cols-1 sm:grid-cols-12 gap-2.5 text-[#303438]"
              >
                <div className="sm:col-span-5 flex items-center gap-2 px-3 py-2 bg-white rounded-md border border-[#E5DFD3]">
                  <Search className="w-4 h-4 text-[#5F666C] shrink-0" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t.hero.searchPlaceholder}
                    className="w-full text-sm bg-transparent outline-none"
                  />
                </div>

                <select
                  value={selectedIsland}
                  onChange={(e) => setSelectedIsland(e.target.value)}
                  className="sm:col-span-2 px-3 py-2 text-sm bg-white rounded-md border border-[#E5DFD3] outline-none"
                  aria-label="Island"
                >
                  <option value="">{t.hero.allIslands}</option>
                  {islands.map((island) => (
                    <option key={island.id} value={island.id}>
                      {island.name}
                    </option>
                  ))}
                </select>

                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="sm:col-span-3 px-3 py-2 text-sm bg-white rounded-md border border-[#E5DFD3] outline-none"
                  aria-label="Category"
                >
                  <option value="">{t.hero.allCategories}</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>

                <button
                  type="submit"
                  className="sm:col-span-2 px-4 py-2.5 rounded-md bg-[#C96D4B] hover:bg-[#B25B3B] text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  {t.hero.searchBtn}
                </button>
              </form>
            </motion.div>

            {/* Zanzibar Arch Emblem Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="hidden lg:flex lg:col-span-4 justify-end"
            >
              <div className="w-full max-w-xs bg-[#122E2D] border border-[#D8B990]/30 rounded-xl p-6 space-y-5">
                <div className="flex items-center gap-3">
                  <img
                    src="/rentzanzibar-icon.svg"
                    alt="RentZanzibar Mark"
                    className="w-12 h-12"
                  />
                  <div>
                    <p className="font-display text-lg text-white">Unguja & Pemba</p>
                    <p className="text-xs text-[#D8B990]">5 Regions · 11 Districts</p>
                  </div>
                </div>
                <ul className="space-y-3 text-sm text-[#D6E0DF]">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#D8B990] shrink-0 mt-0.5" />
                    <span>Browse prices & photos without registering</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#D8B990] shrink-0 mt-0.5" />
                    <span>Admin-verified individual & business providers</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#D8B990] shrink-0 mt-0.5" />
                    <span>Individual & quantity-based rental inventory</span>
                  </li>
                </ul>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Five Rental Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#183B3A]">
              {t.sections.categoriesTitle}
            </h2>
            <p className="text-sm text-[#5F666C] mt-1">{t.sections.categoriesSub}</p>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#C96D4B] hover:text-[#B25B3B]"
          >
            {t.sections.viewAll} <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {categories.map((category, index) => (
            <motion.div
              key={category.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.3, delay: index * 0.06 }}
            >
              <Link
                to={`/categories/${category.slug}`}
                className="group block h-full bg-white border border-[#E5DFD3] rounded-lg p-5 hover:border-[#183B3A] transition-colors"
              >
                <div className="w-11 h-11 rounded-lg bg-[#E8F0EF] text-[#183B3A] group-hover:bg-[#183B3A] group-hover:text-white flex items-center justify-center transition-colors mb-4">
                  <CategoryIcon name={category.icon_name} className="w-5 h-5" />
                </div>
                <h3 className="font-display text-base font-semibold text-[#303438] group-hover:text-[#183B3A] mb-1.5">
                  {category.name}
                </h3>
                <p className="text-xs text-[#5F666C] line-clamp-2">
                  {category.asset_types?.length || 0} asset types
                </p>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Featured & Approved Rentals */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#183B3A]">
              {t.sections.featuredTitle}
            </h2>
            <p className="text-sm text-[#5F666C] mt-1">{t.sections.featuredSub}</p>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#183B3A] hover:text-[#C96D4B]"
          >
            {t.sections.viewAll} <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-80 bg-white border border-[#E5DFD3] rounded-lg animate-pulse"
              />
            ))}
          </div>
        ) : listings.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {listings.map((listing) => (
              <RentalCard key={listing.id} listing={listing} />
            ))}
          </div>
        ) : (
          <div className="bg-white border border-[#E5DFD3] rounded-lg p-10 text-center">
            <p className="font-display text-lg text-[#183B3A] mb-2">
              Approved listings will appear here
            </p>
            <p className="text-sm text-[#5F666C] max-w-md mx-auto mb-5">
              Only administrator-approved listings from verified providers are displayed
              publicly. You can register as a provider or load clearly marked demo listings.
            </p>
            <Link
              to="/become-a-provider"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#183B3A] text-white text-sm font-semibold hover:bg-[#122E2D]"
            >
              {t.sections.ctaBtn}
            </Link>
          </div>
        )}
      </section>

      {/* How RentZanzibar Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#183B3A] mb-8">
          {t.sections.howTitle}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: Search,
              step: "01",
              title: "Browse & Compare Freely",
              body: "Filter by island, region, district, shehia, category, and price without creating an account.",
            },
            {
              icon: CalendarCheck2,
              step: "02",
              title: "Select Dates & Submit Request",
              body: "Pick rental dates and quantity, log in only when ready to book, and receive provider confirmation.",
            },
            {
              icon: BadgeCheck,
              step: "03",
              title: "Verified Handover & Return",
              body: "Track verified payments, refundable security deposits, handover, and return inspection cleanly.",
            },
          ].map((item) => (
            <div
              key={item.step}
              className="bg-white border border-[#E5DFD3] rounded-lg p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-md bg-[#F3EAD9] text-[#183B3A] flex items-center justify-center">
                  <item.icon className="w-5 h-5" />
                </div>
                <span className="font-display text-2xl text-[#D8B990] font-semibold">
                  {item.step}
                </span>
              </div>
              <h3 className="font-display text-lg font-semibold text-[#303438] mb-2">
                {item.title}
              </h3>
              <p className="text-sm text-[#5F666C] leading-relaxed">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Benefits for Customers & Providers */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border border-[#E5DFD3] rounded-lg p-8">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#C96D4B] mb-3">
              <Users className="w-4 h-4" /> For Customers
            </div>
            <h3 className="font-display text-2xl font-semibold text-[#183B3A] mb-3">
              Transparent pricing & verified local owners
            </h3>
            <ul className="space-y-2.5 text-sm text-[#5F666C]">
              <li>• View photos, specifications, deposits, and pricing upfront.</li>
              <li>• Compare up to four listings side by side before requesting.</li>
              <li>• Every provider and listing passes administrator verification.</li>
            </ul>
          </div>

          <div className="bg-[#183B3A] text-white rounded-lg p-8">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#D8B990] mb-3">
              <Building2 className="w-4 h-4" /> For Rental Providers
            </div>
            <h3 className="font-display text-2xl font-semibold text-white mb-3">
              {t.sections.ctaTitle}
            </h3>
            <p className="text-sm text-[#D6E0DF] leading-relaxed mb-6">
              {t.sections.ctaSub}
            </p>
            <Link
              to="/become-a-provider"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#D8B990] text-[#183B3A] text-sm font-semibold hover:bg-[#C9A87C] transition-colors"
            >
              {t.sections.ctaBtn} <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    </PageTransition>
  );
}
