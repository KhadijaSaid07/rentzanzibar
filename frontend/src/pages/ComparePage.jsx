import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Scale, Trash2 } from "lucide-react";
import PageTransition from "../components/PageTransition";
import { useCompare } from "../context/CompareContext";
import { marketplaceApi } from "../services/marketplace";
import { formatMoney } from "../utils/translations";

export default function ComparePage() {
  const [searchParams] = useSearchParams();
  const { compareIds, clearCompare } = useCompare();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const idsParam = searchParams.get("ids");
  const activeIds = idsParam
    ? idsParam.split(",").map((n) => Number(n)).filter(Boolean)
    : compareIds;

  useEffect(() => {
    if (activeIds.length < 2) {
      setItems([]);
      return;
    }
    setLoading(true);
    marketplaceApi
      .compareListings(activeIds)
      .then((res) => setItems(res.data || []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [idsParam, compareIds.length]);

  return (
    <PageTransition>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-display text-3xl font-semibold text-[#183B3A]">
              Compare Rentals
            </h1>
            <p className="text-sm text-[#5F666C] mt-1">
              Compare 2 to 4 approved listings side by side.
            </p>
          </div>
          {activeIds.length > 0 && (
            <button
              type="button"
              onClick={clearCompare}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#C96D4B] border border-[#C96D4B]/40 rounded-md cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Clear Selection
            </button>
          )}
        </div>

        {loading ? (
          <div className="h-64 bg-white border border-[#E5DFD3] rounded-lg animate-pulse" />
        ) : items.length >= 2 ? (
          <div className="bg-white border border-[#E5DFD3] rounded-lg overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse min-w-[640px]">
              <thead>
                <tr className="border-b border-[#E5DFD3] bg-[#F8F6F1]">
                  <th className="p-4 font-semibold text-[#5F666C] w-44">Attribute</th>
                  {items.map((item) => (
                    <th key={item.id} className="p-4 font-display text-base text-[#183B3A]">
                      <Link to={`/rentals/${item.id}`} className="hover:underline">
                        {item.title}
                      </Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE4]">
                <tr>
                  <td className="p-4 font-medium text-[#5F666C]">Price</td>
                  {items.map((i) => (
                    <td key={i.id} className="p-4 font-bold text-[#183B3A]">
                      {formatMoney(i.price_amount, i.currency)}{" "}
                      <span className="text-xs font-normal text-[#5F666C]">
                        ({i.pricing_period_display})
                      </span>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-medium text-[#5F666C]">Category / Type</td>
                  {items.map((i) => (
                    <td key={i.id} className="p-4">
                      {i.category_name} — {i.asset_type_name}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-medium text-[#5F666C]">Location</td>
                  {items.map((i) => (
                    <td key={i.id} className="p-4">
                      {[i.shehia_name, i.district_name, i.island_name].filter(Boolean).join(", ")}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-medium text-[#5F666C]">Security Deposit</td>
                  {items.map((i) => (
                    <td key={i.id} className="p-4">
                      {formatMoney(i.security_deposit, i.currency)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-medium text-[#5F666C]">Delivery</td>
                  {items.map((i) => (
                    <td key={i.id} className="p-4">
                      {i.delivery_available
                        ? `Available (${formatMoney(i.delivery_fee, i.currency)})`
                        : "Pickup Only"}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-medium text-[#5F666C]">Available Quantity</td>
                  {items.map((i) => (
                    <td key={i.id} className="p-4">
                      {i.available_quantity} / {i.total_quantity}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-medium text-[#5F666C]">Provider</td>
                  {items.map((i) => (
                    <td key={i.id} className="p-4">{i.provider_name}</td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        ) : (
          <div className="bg-white border border-[#E5DFD3] rounded-lg p-12 text-center">
            <Scale className="w-10 h-10 text-[#D8B990] mx-auto mb-3" />
            <p className="font-display text-lg text-[#183B3A] mb-2">
              Select at least 2 listings to compare
            </p>
            <p className="text-sm text-[#5F666C] mb-5">
              Click the scale icon on any rental card in Explore Rentals to add it here.
            </p>
            <Link
              to="/explore"
              className="inline-flex px-4 py-2 rounded-md bg-[#183B3A] text-white text-sm font-semibold"
            >
              Browse Rentals
            </Link>
          </div>
        )}
      </div>
    </PageTransition>
  );
}
