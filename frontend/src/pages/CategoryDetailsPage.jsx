import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import CategoryIcon from "../components/CategoryIcon";
import PageTransition from "../components/PageTransition";
import RentalCard from "../components/RentalCard";
import { marketplaceApi } from "../services/marketplace";

export default function CategoryDetailsPage() {
  const { slug } = useParams();
  const [category, setCategory] = useState(null);
  const [selectedType, setSelectedType] = useState("");
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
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
    if (selectedType) params.asset_type = selectedType;
    marketplaceApi
      .getListings(params)
      .then((res) => setListings(res.data.results || []))
      .catch(() => setListings([]))
      .finally(() => setLoading(false));
  }, [slug, selectedType]);

  return (
    <PageTransition>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <Link
          to="/explore"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5F666C] hover:text-[#183B3A] mb-6"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Explore Rentals
        </Link>

        {category && (
          <div className="bg-white border border-[#E5DFD3] rounded-lg p-6 mb-8">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-lg bg-[#183B3A] text-white flex items-center justify-center shrink-0">
                <CategoryIcon name={category.icon_name} className="w-6 h-6" />
              </div>
              <div>
                <h1 className="font-display text-3xl font-semibold text-[#183B3A]">
                  {category.name}
                </h1>
                <p className="text-sm text-[#5F666C] mt-1 max-w-2xl">
                  {category.description}
                </p>
              </div>
            </div>

            {category.asset_types?.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedType("")}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold border cursor-pointer ${
                    !selectedType
                      ? "bg-[#183B3A] text-white border-[#183B3A]"
                      : "bg-[#F8F6F1] text-[#303438] border-[#E5DFD3]"
                  }`}
                >
                  All Types
                </button>
                {category.asset_types.map((at) => (
                  <button
                    key={at.id}
                    type="button"
                    onClick={() => setSelectedType(String(at.id))}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold border cursor-pointer ${
                      selectedType === String(at.id)
                        ? "bg-[#183B3A] text-white border-[#183B3A]"
                        : "bg-[#F8F6F1] text-[#303438] border-[#E5DFD3]"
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
              <div key={n} className="h-80 bg-white border border-[#E5DFD3] rounded-lg animate-pulse" />
            ))}
          </div>
        ) : listings.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {listings.map((item) => (
              <RentalCard key={item.id} listing={item} />
            ))}
          </div>
        ) : (
          <div className="bg-white border border-[#E5DFD3] rounded-lg p-12 text-center">
            <p className="font-display text-lg text-[#183B3A]">
              No approved rentals in this category yet.
            </p>
          </div>
        )}
      </div>
    </PageTransition>
  );
}
