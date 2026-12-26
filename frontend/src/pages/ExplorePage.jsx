import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { Filter, RotateCcw, Search } from "lucide-react";
import PageTransition from "../components/PageTransition";
import RentalCard from "../components/RentalCard";
import { useLanguage } from "../context/LanguageContext";
import { marketplaceApi } from "../services/marketplace";
import { getDynamicBannerImage } from "../utils/categoryMedia";

export default function ExplorePage() {
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const [categories, setCategories] = useState([]);
  const [assetTypes, setAssetTypes] = useState([]);
  const [islands, setIslands] = useState([]);
  const [regions, setRegions] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [shehias, setShehias] = useState([]);

  const [listings, setListings] = useState([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [hasPrev, setHasPrev] = useState(false);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    search: searchParams.get("search") || "",
    category: searchParams.get("category") || "",
    asset_type: searchParams.get("asset_type") || "",
    island: searchParams.get("island") || "",
    region: searchParams.get("region") || "",
    district: searchParams.get("district") || "",
    shehia: searchParams.get("shehia") || "",
    min_price: searchParams.get("min_price") || "",
    max_price: searchParams.get("max_price") || "",
    ordering: searchParams.get("ordering") || "-created_at",
  });

  useEffect(() => {
    Promise.all([marketplaceApi.getCategories(), marketplaceApi.getIslands()])
      .then(([catRes, islRes]) => {
        setCategories(catRes.data.results || catRes.data || []);
        setIslands(islRes.data.results || islRes.data || []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!filters.category) {
      setAssetTypes([]);
      return;
    }
    marketplaceApi
      .getAssetTypes({ category: filters.category })
      .then((res) => setAssetTypes(res.data.results || res.data || []))
      .catch(() => setAssetTypes([]));
  }, [filters.category]);

  useEffect(() => {
    if (!filters.island) {
      setRegions([]);
      setDistricts([]);
      setShehias([]);
      return;
    }
    marketplaceApi
      .getRegions({ island: filters.island })
      .then((res) => setRegions(res.data.results || res.data || []))
      .catch(() => setRegions([]));
  }, [filters.island]);

  useEffect(() => {
    if (!filters.region) {
      setDistricts([]);
      setShehias([]);
      return;
    }
    marketplaceApi
      .getDistricts({ region: filters.region })
      .then((res) => setDistricts(res.data.results || res.data || []))
      .catch(() => setDistricts([]));
  }, [filters.region]);

  useEffect(() => {
    if (!filters.district) {
      setShehias([]);
      return;
    }
    marketplaceApi
      .getShehias({ district: filters.district })
      .then((res) => setShehias(res.data.results || res.data || []))
      .catch(() => setShehias([]));
  }, [filters.district]);

  useEffect(() => {
    setLoading(true);
    const params = { page };
    Object.entries(filters).forEach(([key, val]) => {
      if (val) params[key] = val;
    });

    marketplaceApi
      .getListings(params)
      .then((res) => {
        setListings(res.data.results || []);
        setCount(res.data.count || 0);
        setHasNext(Boolean(res.data.next));
        setHasPrev(Boolean(res.data.previous));
      })
      .catch(() => {
        setListings([]);
        setCount(0);
      })
      .finally(() => setLoading(false));
  }, [filters, page]);

  const updateFilter = (key, value) => {
    setPage(1);
    setFilters((prev) => {
      const next = { ...prev, [key]: value };
      if (key === "category") next.asset_type = "";
      if (key === "island") {
        next.region = "";
        next.district = "";
        next.shehia = "";
      }
      if (key === "region") {
        next.district = "";
        next.shehia = "";
      }
      if (key === "district") next.shehia = "";
      return next;
    });
  };

  const resetFilters = () => {
    setPage(1);
    setFilters({
      search: "",
      category: "",
      asset_type: "",
      island: "",
      region: "",
      district: "",
      shehia: "",
      min_price: "",
      max_price: "",
      ordering: "-created_at",
    });
    setSearchParams({});
  };

  const activeCategoryObj = categories.find(
    (c) => String(c.id) === String(filters.category)
  );
  const activeTypeObj = assetTypes.find(
    (a) => String(a.id) === String(filters.asset_type)
  );
  const bannerImage = getDynamicBannerImage(
    activeCategoryObj?.slug,
    activeTypeObj?.slug
  );
  const bannerTitle =
    activeTypeObj?.name || activeCategoryObj?.name || t.explore.title;

  return (
    <PageTransition>
      {/* Dynamic Background Banner that changes per Category & Asset Type */}
      <section className="relative overflow-hidden bg-[#0E4D4A] text-white min-h-[250px] flex items-end">
        <AnimatePresence mode="wait">
          <motion.img
            key={bannerImage}
            src={bannerImage}
            alt={bannerTitle}
            initial={{ opacity: 0, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45 }}
            className="absolute inset-0 w-full h-full object-cover"
          />
        </AnimatePresence>
        <div className="absolute inset-0 bg-gradient-to-t from-[#093634]/95 via-[#0E4D4A]/65 to-[#0E4D4A]/35" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">
            {bannerTitle}
          </h1>
          <p className="text-sm text-[#D1E3E1] mt-1">
            {count} {t.explore.subtitle}
          </p>

          {/* Interactive Category Pills */}
          {categories.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => updateFilter("category", "")}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  !filters.category
                    ? "bg-[#D95D39] text-white"
                    : "bg-white/15 hover:bg-white/25 text-white border border-white/25"
                }`}
              >
                {t.explore.allCategories}
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => updateFilter("category", String(cat.id))}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    String(filters.category) === String(cat.id)
                      ? "bg-[#D95D39] text-white"
                      : "bg-white/15 hover:bg-white/25 text-white border border-white/25"
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          )}

          {/* Interactive Asset Type Pills (e.g. House, Office, Villa, Room -> switches background!) */}
          {assetTypes.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => updateFilter("asset_type", "")}
                className={`px-3 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                  !filters.asset_type
                    ? "bg-[#E2C290] text-[#093634]"
                    : "bg-[#093634]/70 text-[#E2C290] border border-[#E2C290]/40 hover:bg-[#E2C290] hover:text-[#093634]"
                }`}
              >
                {t.explore.allAssetTypes}
              </button>
              {assetTypes.map((at) => (
                <button
                  key={at.id}
                  type="button"
                  onClick={() => updateFilter("asset_type", String(at.id))}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold cursor-pointer transition-colors ${
                    String(filters.asset_type) === String(at.id)
                      ? "bg-[#E2C290] text-[#093634]"
                      : "bg-[#093634]/70 text-[#E2C290] border border-[#E2C290]/40 hover:bg-[#E2C290] hover:text-[#093634]"
                  }`}
                >
                  {at.name}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Filter Bar */}
        <div className="bg-white border border-[#E6DFD3] rounded-2xl p-5 mb-8 space-y-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#0E4D4A]">
              <Filter className="w-4 h-4" /> {t.explore.filtersTitle}
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D95D39] hover:underline cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> {t.common.resetFilters}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="flex items-center gap-2 px-3 py-2 border border-[#E6DFD3] rounded-xl bg-[#FAF8F4]">
              <Search className="w-4 h-4 text-[#5A646B]" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) => updateFilter("search", e.target.value)}
                placeholder={t.hero.searchPlaceholder}
                className="w-full text-sm bg-transparent outline-none"
              />
            </div>

            <select
              value={filters.category}
              onChange={(e) => updateFilter("category", e.target.value)}
              className="px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl bg-white"
            >
              <option value="">{t.explore.allCategories}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>

            <select
              value={filters.asset_type}
              onChange={(e) => updateFilter("asset_type", e.target.value)}
              disabled={!filters.category}
              className="px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl bg-white disabled:opacity-50"
            >
              <option value="">{t.explore.allAssetTypes}</option>
              {assetTypes.map((at) => (
                <option key={at.id} value={at.id}>{at.name}</option>
              ))}
            </select>

            <select
              value={filters.ordering}
              onChange={(e) => updateFilter("ordering", e.target.value)}
              className="px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl bg-white"
            >
              <option value="-created_at">{t.explore.newest}</option>
              <option value="price_amount">{t.explore.priceLow}</option>
              <option value="-price_amount">{t.explore.priceHigh}</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <select
              value={filters.island}
              onChange={(e) => updateFilter("island", e.target.value)}
              className="px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl bg-white"
            >
              <option value="">{t.explore.island}</option>
              {islands.map((i) => (
                <option key={i.id} value={i.id}>{i.name}</option>
              ))}
            </select>

            <select
              value={filters.region}
              onChange={(e) => updateFilter("region", e.target.value)}
              disabled={!filters.island}
              className="px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl bg-white disabled:opacity-50"
            >
              <option value="">{t.explore.region}</option>
              {regions.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>

            <select
              value={filters.district}
              onChange={(e) => updateFilter("district", e.target.value)}
              disabled={!filters.region}
              className="px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl bg-white disabled:opacity-50"
            >
              <option value="">{t.explore.district}</option>
              {districts.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>

            <select
              value={filters.shehia}
              onChange={(e) => updateFilter("shehia", e.target.value)}
              disabled={!filters.district}
              className="px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl bg-white disabled:opacity-50"
            >
              <option value="">{t.explore.shehia}</option>
              {shehias.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>

            <input
              type="number"
              min="0"
              value={filters.min_price}
              onChange={(e) => updateFilter("min_price", e.target.value)}
              placeholder={t.explore.minPrice}
              className="px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl bg-white"
            />
            <input
              type="number"
              min="0"
              value={filters.max_price}
              onChange={(e) => updateFilter("max_price", e.target.value)}
              placeholder={t.explore.maxPrice}
              className="px-3 py-2 text-sm border border-[#E6DFD3] rounded-xl bg-white"
            />
          </div>
        </div>

        {/* Listings Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-80 bg-white border border-[#E6DFD3] rounded-2xl animate-pulse"
              />
            ))}
          </div>
        ) : listings.length > 0 ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {listings.map((item) => (
                <RentalCard key={item.id} listing={item} />
              ))}
            </div>

            {(hasPrev || hasNext) && (
              <div className="mt-10 flex items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={!hasPrev}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-4 py-2 text-sm font-semibold rounded-full border border-[#E6DFD3] bg-white disabled:opacity-40 cursor-pointer"
                >
                  {t.explore.prev}
                </button>
                <span className="text-sm text-[#5A646B]">
                  {t.explore.page} {page}
                </span>
                <button
                  type="button"
                  disabled={!hasNext}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-4 py-2 text-sm font-semibold rounded-full border border-[#E6DFD3] bg-white disabled:opacity-40 cursor-pointer"
                >
                  {t.explore.next}
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="bg-white border border-[#E6DFD3] rounded-2xl p-12 text-center">
            <p className="font-display text-lg text-[#0E4D4A] mb-2">
              {t.common.noResults}
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-3 px-5 py-2 text-sm font-semibold rounded-full bg-[#0E4D4A] text-white cursor-pointer"
            >
              {t.common.resetFilters}
            </button>
          </div>
        )}
      </div>
    </PageTransition>
  );
}
