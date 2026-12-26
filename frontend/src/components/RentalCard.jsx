import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { BadgeCheck, MapPin, Scale } from "lucide-react";
import { useCompare } from "../context/CompareContext";
import { useLanguage } from "../context/LanguageContext";
import { getCategoryMedia } from "../utils/categoryMedia";
import { formatMoney } from "../utils/translations";

export default function RentalCard({ listing }) {
  const { compareIds, toggleCompare } = useCompare();
  const { t } = useLanguage();
  const isSelected = compareIds.includes(listing.id);

  const locationParts = [
    listing.shehia_name,
    listing.district_name,
    listing.island_name,
  ].filter(Boolean);

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.3 }}
      className="group bg-white border border-[#E5DFD3] rounded-xl overflow-hidden flex flex-col hover:border-[#D8B990] transition-colors"
    >
      {/* Image */}
      <Link
        to={`/rentals/${listing.id}`}
        className="relative block aspect-[4/3] bg-[#EFECE4] overflow-hidden"
      >
        <img
          src={listing.primary_image || getCategoryMedia(listing.category_slug).image}
          alt={listing.title}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />

        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <span className="px-2.5 py-1 text-[11px] font-semibold rounded bg-[#183B3A] text-white">
            {listing.category_name}
          </span>
          {listing.is_demo && (
            <span className="px-2 py-1 text-[11px] font-semibold rounded bg-[#C96D4B] text-white">
              {t.card.demoBadge}
            </span>
          )}
        </div>
      </Link>

      {/* Body */}
      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-2 text-xs text-[#5F666C] mb-1.5">
          <span className="inline-flex items-center gap-1 truncate">
            <MapPin className="w-3.5 h-3.5 text-[#C96D4B] shrink-0" />
            <span className="truncate">{locationParts.join(", ")}</span>
          </span>
          {listing.provider_verified && (
            <span
              className="inline-flex items-center gap-1 text-[#183B3A] font-medium shrink-0"
              title={t.card.verified}
            >
              <BadgeCheck className="w-3.5 h-3.5" />
            </span>
          )}
        </div>

        <Link
          to={`/rentals/${listing.id}`}
          className="font-display text-lg font-semibold text-[#303438] group-hover:text-[#183B3A] line-clamp-1 mb-1"
        >
          {listing.title}
        </Link>

        <p className="text-xs text-[#5F666C] mb-1">
          {listing.asset_type_name}
          {listing.tracking_mode === "quantity" && (
            <span>
              {" "}
              - {listing.available_quantity}/{listing.total_quantity}{" "}
              {t.card.availableUnits}
            </span>
          )}
        </p>

        {(listing.responsible_person || listing.provider_name) && (
          <p className="text-[11px] text-[#5F666C] mb-3 truncate">
            Responsible:{" "}
            <span className="font-semibold text-[#183B3A]">
              {listing.responsible_person || listing.provider_name}
            </span>
          </p>
        )}

        <div className="mt-auto pt-3 border-t border-[#EFECE4] flex items-center justify-between gap-2">
          <div>
            <p className="text-base font-bold text-[#183B3A]">
              {formatMoney(listing.price_amount, listing.currency)}
            </p>
            <p className="text-[11px] text-[#5F666C]">
              {listing.pricing_period_display}
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => toggleCompare(listing.id)}
              className={`p-2 rounded-md border text-xs font-medium transition-colors cursor-pointer ${
                isSelected
                  ? "bg-[#F3EAD9] border-[#D8B990] text-[#183B3A]"
                  : "border-[#E5DFD3] text-[#5F666C] hover:border-[#183B3A] hover:text-[#183B3A]"
              }`}
              title={isSelected ? t.card.comparing : t.card.compare}
              aria-label={t.card.compare}
            >
              <Scale className="w-4 h-4" />
            </button>
            <Link
              to={`/rentals/${listing.id}`}
              className="px-3.5 py-2 text-xs font-semibold rounded-md bg-[#183B3A] text-white hover:bg-[#122E2D] transition-colors"
            >
              {t.card.viewDetails}
            </Link>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
