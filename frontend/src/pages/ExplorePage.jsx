import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Filter, RotateCcw, Search } from "lucide-react";
import PageTransition from "../components/PageTransition";
import RentalCard from "../components/RentalCard";
import { useLanguage } from "../context/LanguageContext";
import { marketplaceApi } from "../services/marketplace";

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

  // Load initial reference data
  useEffect(() => {
    Promise.all([marketplaceApi.getCategories(), marketplaceApi.getIslands()])
      .then(([catRes, islRes]) => {
        setCategories(catRes.data.results || catRes.data || []);
        setIslands(islRes.data.results || islRes.data || []);
      })
      .catch(() => {});
  }, []);

  // Dependent Asset Types when Category changes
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

  // Dependent Regions when Island changes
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

  // Dependent Districts when Region changes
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

  // Dependent Shehias when District changes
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

  // Fetch filtered listings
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

  return (
    <PageTransition>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="mb-8">
          <h1 className="font-display text-3xl font-semibold text-[#183B3A]">
            {t.nav.explore}
          </h1>
          <p className="text-sm text-[#5F666C] mt-1">
            {count} approved rental {count === 1 ? "listing" : "listings"} across Zanzibar
          </p>
        </div>

        {/* Filter Bar */}
        <div className="bg-white border border-[#E5DFD3] rounded-lg p-5 mb-8 space-y-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#183B3A]">
              <Filter className="w-4 h-4" /> Search & Filters
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C96D4B] hover:underline cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> {t.common.resetFilters}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="flex items-center gap-2 px-3 py-2 border border-[#E5DFD3] rounded-md bg-[#F8F6F1]">
              <Search className="w-4 h-4 text-[#5F666C]" />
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
              className="px-3 py-2 text-sm border border-[#E5DFD3] rounded-md bg-white"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>

            <select
              value={filters.asset_type}
              onChange={(e) => updateFilter("asset_type", e.target.value)}
              disabled={!filters.category}
              className="px-3 py-2 text-sm border border-[#E5DFD3] rounded-md bg-white disabled:opacity-50"
            >
              <option value="">All Asset Types</option>
              {assetTypes.map((at) => (
                <option key={at.id} value={at.id}>{at.name}</option>
              ))}
            </select>

            <select
              value={filters.ordering}
              onChange={(e) => updateFilter("ordering", e.target.value)}
              className="px-3 py-2 text-sm border border-[#E5DFD3] rounded-md bg-white"
            >
              <option value="-created_at">Newest First</option>
              <option value="price_amount">Price: Low to High</option>
              <option value="-price_amount">Price: High to Low</option>
            </select>
          </div>

          {/* Dependent Zanzibar Location Selectors */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <select
              value={filters.island}
              onChange={(e) => updateFilter("island", e.target.value)}
              className="px-3 py-2 text-sm border border-[#E5DFD3] rounded-md bg-white"
            >
              <option value="">Island (Unguja / Pemba)</option>
              {islands.map((i) => (
                <option key={i.id} value={i.id}>{i.name}</option>
              ))}
            </select>

            <select
              value={filters.region}
              onChange={(e) => updateFilter("region", e.target.value)}
              disabled={!filters.island}
              className="px-3 py-2 text-sm border border-[#E5DFD3] rounded-md bg-white disabled:opacity-50"
            >
              <option value="">Region</option>
              {regions.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>

            <select
              value={filters.district}
              onChange={(e) => updateFilter("district", e.target.value)}
              disabled={!filters.region}
              className="px-3 py-2 text-sm border border-[#E5DFD3] rounded-md bg-white disabled:opacity-50"
            >
              <option value="">District</option>
              {districts.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>

            <select
              value={filters.shehia}
              onChange={(e) => updateFilter("shehia", e.target.value)}
              disabled={!filters.district}
              className="px-3 py-2 text-sm border border-[#E5DFD3] rounded-md bg-white disabled:opacity-50"
            >
              <option value="">Shehia / Area</option>
              {shehias.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>

            <input
              type="number"
              min="0"
              value={filters.min_price}
              onChange={(e) => updateFilter("min_price", e.target.value)}
              placeholder="Min Price"
              className="px-3 py-2 text-sm border border-[#E5DFD3] rounded-md bg-white"
            />
            <input
              type="number"
              min="0"
              value={filters.max_price}
              onChange={(e) => updateFilter("max_price", e.target.value)}
              placeholder="Max Price"
              className="px-3 py-2 text-sm border border-[#E5DFD3] rounded-md bg-white"
            />
          </div>
        </div>

        {/* Listings Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-80 bg-white border border-[#E5DFD3] rounded-lg animate-pulse"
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
                  className="px-4 py-2 text-sm font-semibold rounded-md border border-[#E5DFD3] bg-white disabled:opacity-40 cursor-pointer"
                >
                  Previous
                </button>
                <span className="text-sm text-[#5F666C]">Page {page}</span>
                <button
                  type="button"
                  disabled={!hasNext}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-4 py-2 text-sm font-semibold rounded-md border border-[#E5DFD3] bg-white disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="bg-white border border-[#E5DFD3] rounded-lg p-12 text-center">
            <p className="font-display text-lg text-[#183B3A] mb-2">
              {t.common.noResults}
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-3 px-4 py-2 text-sm font-semibold rounded-md bg-[#183B3A] text-white cursor-pointer"
            >
              {t.common.resetFilters}
            </button>
          </div>
        )}
      </div>
    </PageTransition>
  );
}
