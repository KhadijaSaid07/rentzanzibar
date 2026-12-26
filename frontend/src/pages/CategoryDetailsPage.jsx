import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft } from "lucide-react";
import CategoryIcon from "../components/CategoryIcon";
import PageTransition from "../components/PageTransition";
import RentalCard from "../components/RentalCard";
import { useLanguage } from "../context/LanguageContext";
import { marketplaceApi } from "../services/marketplace";
import { getDynamicBannerImage } from "../utils/categoryMedia";

export default function CategoryDetailsPage() {
  const { slug } = useParams();
  const { t } = useLanguage();
  const [category, setCategory] = useState(null);
  const [selectedType, setSelectedType] = useState(null);
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setSelectedType(null);
    marketplaceApi
      .getCategories()
      .then((res) => {
        const list = res.data.results || res.data || [];
        const match = list.find((c) => c.slug === slug);
        setCategory(match || null);
      })
      .catch(() => setCategory(null));
  }, [slug]);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    const params = { category_slug: slug };
    if (selectedType?.id) params.asset_type = selectedType.id;
    marketplaceApi
      .getListings(params)
      .then((res) => setListings(res.data.results || []))
      .catch(() => setListings([]))
      .finally(() => setLoading(false));
  }, [slug, selectedType]);

  const bannerImage = getDynamicBannerImage(category?.slug || slug, selectedType?.slug);

  return (
    <PageTransition>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <Link
          to="/explore"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5A646B] hover:text-[#0E4D4A] mb-6"
        >
          <ArrowLeft className="w-4 h-4" /> {t.nav.explore}
        </Link>

        {category && (
          <div className="bg-white border border-[#E6DFD3] rounded-2xl overflow-hidden mb-8">
            <div className="relative h-56 sm:h-72 bg-[#0E4D4A] overflow-hidden">
              <AnimatePresence mode="wait">
                <motion.img
                  key={bannerImage}
                  src={bannerImage}
                  alt={selectedType?.name || category.name}
                  initial={{ opacity: 0, scale: 1.04 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.45 }}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              </AnimatePresence>
              <div className="absolute inset-0 bg-gradient-to-t from-[#093634]/95 via-[#0E4D4A]/45 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-6 flex items-end gap-4 text-white">
                <div className="w-12 h-12 rounded-xl bg-[#E2C290] text-[#093634] flex items-center justify-center shrink-0">
                  <CategoryIcon name={category.icon_name} className="w-6 h-6" />
                </div>
                <div>
                  <h1 className="font-display text-2xl sm:text-4xl font-semibold">
                    {selectedType ? `${category.name} - ${selectedType.name}` : category.name}
                  </h1>
                  <p className="text-sm text-[#EAE6DC] mt-1 max-w-2xl">
                    {category.description}
                  </p>
                </div>
              </div>
            </div>

            {category.asset_types?.length > 0 && (
              <div className="p-5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedType(null)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition-colors ${
                    !selectedType
                      ? "bg-[#0E4D4A] text-white border-[#0E4D4A]"
                      : "bg-[#FAF8F4] text-[#1E2428] border-[#E6DFD3] hover:border-[#0E4D4A]"
                  }`}
                >
                  {t.explore.allAssetTypes}
                </button>
                {category.asset_types.map((at) => (
                  <button
                    key={at.id}
                    type="button"
                    onClick={() => setSelectedType(at)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition-colors ${
                      selectedType?.id === at.id
                        ? "bg-[#D95D39] text-white border-[#D95D39]"
                        : "bg-[#FAF8F4] text-[#1E2428] border-[#E6DFD3] hover:border-[#0E4D4A]"
                    }`}
                  >
                    {at.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-80 bg-white border border-[#E6DFD3] rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : listings.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {listings.map((item) => (
              <RentalCard key={item.id} listing={item} />
            ))}
          </div>
        ) : (
          <div className="bg-white border border-[#E6DFD3] rounded-2xl p-12 text-center">
            <p className="font-display text-lg text-[#0E4D4A]">
              {t.common.noResults}
            </p>
          </div>
        )}
      </div>
    </PageTransition>
  );
}
