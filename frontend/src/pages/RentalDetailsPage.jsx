import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BadgeCheck,
  Calendar,
  Check,
  Heart,
  MapPin,
  Shield,
  Truck,
} from "lucide-react";
import PageTransition from "../components/PageTransition";
import RentalCard from "../components/RentalCard";
import { useAuth } from "../context/AuthContext";
import { marketplaceApi } from "../services/marketplace";
import { formatMoney } from "../utils/translations";

export default function RentalDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const [listing, setListing] = useState(null);
  const [related, setRelated] = useState([]);
  const [activeImg, setActiveImg] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Rent Now form state (preserved across login redirect!)
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [availabilityQuote, setAvailabilityQuote] = useState(null);
  const [submittingBooking, setSubmittingBooking] = useState(false);
  const [bookingFeedback, setBookingFeedback] = useState("");
  const [bookingError, setBookingError] = useState("");
  const [savedFav, setSavedFav] = useState(false);

  useEffect(() => {
    setLoading(true);
    setError("");
    Promise.all([
      marketplaceApi.getListingDetail(id),
      marketplaceApi.getRelatedListings(id).catch(() => ({ data: [] })),
    ])
      .then(([detailRes, relRes]) => {
        setListing(detailRes.data);
        setRelated(relRes.data || []);
        setActiveImg(0);

        // Restore preserved Rent Now selection after authentication
        const savedDraft = sessionStorage.getItem("rz_pending_booking");
        if (savedDraft) {
          const parsed = JSON.parse(savedDraft);
          if (String(parsed.listingId) === String(id)) {
            setStartDate(parsed.startDate || "");
            setEndDate(parsed.endDate || "");
            setQuantity(parsed.quantity || 1);
            if (isAuthenticated) {
              setBookingFeedback(
                "Your selected dates and quantity have been restored. Review and confirm your request below."
              );
              sessionStorage.removeItem("rz_pending_booking");
            }
          }
        }
      })
      .catch(() => setError("This rental listing could not be found."))
      .finally(() => setLoading(false));
  }, [id, isAuthenticated]);

  const handleToggleFavourite = async () => {
    if (!isAuthenticated) {
      navigate(`/login?next=/rentals/${id}`);
      return;
    }
    try {
      await marketplaceApi.addFavourite(listing.id);
      setSavedFav(true);
    } catch {
      // Ignore duplicate error
    }
  };

  // Live availability & price quote whenever dates or quantity change
  useEffect(() => {
    if (!listing || !startDate || !endDate || new Date(endDate) < new Date(startDate)) {
      setAvailabilityQuote(null);
      return;
    }
    marketplaceApi
      .checkAvailability({
        asset: listing.id,
        start_date: startDate,
        end_date: endDate,
        quantity,
      })
      .then((res) => setAvailabilityQuote(res.data))
      .catch(() => setAvailabilityQuote(null));
  }, [listing, startDate, endDate, quantity]);

  const handleRentNow = async (e) => {
    e.preventDefault();
    setBookingError("");
    setBookingFeedback("");

    if (!startDate || !endDate) {
      setBookingError("Please select both a start date and an end date.");
      return;
    }
    if (new Date(endDate) < new Date(startDate)) {
      setBookingError("End date must be on or after the start date.");
      return;
    }
    if (availabilityQuote && !availabilityQuote.available) {
      setBookingError(
        `Only ${availabilityQuote.available_quantity} unit(s) available for these dates.`
      );
      return;
    }

    if (!isAuthenticated) {
      sessionStorage.setItem(
        "rz_pending_booking",
        JSON.stringify({ listingId: id, startDate, endDate, quantity })
      );
      navigate(`/login?next=/rentals/${id}`);
      return;
    }

    setSubmittingBooking(true);
    try {
      const res = await marketplaceApi.createBooking({
        asset: listing.id,
        start_date: startDate,
        end_date: endDate,
        quantity,
      });
      setBookingFeedback(
        `Booking request ${res.data.booking_reference} submitted! Status: ${res.data.status_display}.`
      );
    } catch (err) {
      const data = err.response?.data;
      const msg =
        data && typeof data === "object"
          ? Object.values(data).flat()[0]
          : "Could not submit booking request.";
      setBookingError(String(msg));
    } finally {
      setSubmittingBooking(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="h-96 bg-white border border-[#E5DFD3] rounded-lg animate-pulse" />
      </div>
    );
  }

  if (error || !listing) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-2xl text-[#183B3A] mb-3">{error}</h1>
        <Link
          to="/explore"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#183B3A] text-white text-sm font-semibold"
        >
          Back to Explore Rentals
        </Link>
      </div>
    );
  }

  const images = listing.images || [];
  const specs = Object.entries(listing.specifications || {});
  const generalLocation = [
    listing.shehia_name,
    listing.district_name,
    listing.region_name,
    listing.island_name,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <PageTransition>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <Link
          to="/explore"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5F666C] hover:text-[#183B3A] mb-6"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Explore Rentals
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left: Gallery & Details */}
          <div className="lg:col-span-8 space-y-6">
            {/* Gallery */}
            <div className="bg-white border border-[#E5DFD3] rounded-lg overflow-hidden">
              <div className="aspect-[16/10] bg-[#E8F0EF] relative">
                {images.length > 0 ? (
                  <img
                    src={images[activeImg]?.image}
                    alt={images[activeImg]?.caption || listing.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-[#183B3A]">
                    <img src="/rentzanzibar-icon.svg" alt="" className="w-14 h-14 mb-2" />
                    <span className="text-sm font-medium">{listing.asset_type_name}</span>
                  </div>
                )}
              </div>

              {images.length > 1 && (
                <div className="p-3 flex gap-2 overflow-x-auto border-t border-[#EFECE4]">
                  {images.map((img, idx) => (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => setActiveImg(idx)}
                      className={`w-20 h-14 rounded overflow-hidden border-2 shrink-0 cursor-pointer ${
                        idx === activeImg ? "border-[#183B3A]" : "border-transparent"
                      }`}
                    >
                      <img src={img.image} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Title & Description */}
            <div className="bg-white border border-[#E5DFD3] rounded-lg p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <span className="px-2.5 py-1 text-xs font-semibold rounded bg-[#E8F0EF] text-[#183B3A]">
                  {listing.category_name} · {listing.asset_type_name}
                </span>
                <button
                  type="button"
                  onClick={handleToggleFavourite}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border cursor-pointer ${
                    savedFav
                      ? "bg-[#C96D4B] text-white border-[#C96D4B]"
                      : "border-[#E5DFD3] text-[#303438] hover:border-[#C96D4B]"
                  }`}
                >
                  <Heart className="w-3.5 h-3.5" />
                  {savedFav ? "Saved" : "Save Favourite"}
                </button>
              </div>

              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#183B3A] mb-2">
                {listing.title}
              </h1>
              <p className="inline-flex items-center gap-1.5 text-sm text-[#5F666C] mb-5">
                <MapPin className="w-4 h-4 text-[#C96D4B]" />
                {generalLocation}
              </p>

              <p className="text-sm text-[#303438] leading-relaxed whitespace-pre-line">
                {listing.description}
              </p>
            </div>

            {/* Specifications & Features */}
            {(specs.length > 0 || listing.features?.length > 0) && (
              <div className="bg-white border border-[#E5DFD3] rounded-lg p-6 space-y-5">
                {specs.length > 0 && (
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[#183B3A] mb-3">
                      Specifications
                    </h2>
                    <dl className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {specs.map(([key, value]) => (
                        <div
                          key={key}
                          className="p-3 rounded-md bg-[#F8F6F1] border border-[#EFECE4]"
                        >
                          <dt className="text-[11px] uppercase tracking-wider text-[#5F666C]">
                            {key.replaceAll("_", " ")}
                          </dt>
                          <dd className="text-sm font-semibold text-[#303438] mt-0.5">
                            {String(value)}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}

                {listing.features?.length > 0 && (
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[#183B3A] mb-3">
                      Included Features
                    </h2>
                    <div className="flex flex-wrap gap-2">
                      {listing.features.map((feat) => (
                        <span
                          key={feat.id}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F3EAD9] text-[#183B3A] text-xs font-medium"
                        >
                          <Check className="w-3.5 h-3.5" /> {feat.name}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Conditions & Verified Provider Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white border border-[#E5DFD3] rounded-lg p-6">
                <h2 className="font-display text-lg font-semibold text-[#183B3A] mb-3">
                  Rental Conditions
                </h2>
                <p className="text-sm text-[#5F666C] leading-relaxed">
                  {listing.rental_conditions ||
                    "Standard RentZanzibar rental agreement, valid ID on handover, and timely return apply."}
                </p>
              </div>

              <div className="bg-white border border-[#E5DFD3] rounded-lg p-6">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#183B3A] mb-2">
                  <BadgeCheck className="w-4 h-4 text-[#C96D4B]" /> Verified Local Provider
                </div>
                <h2 className="font-display text-lg font-semibold text-[#303438]">
                  {listing.provider_info?.display_name || listing.provider_name}
                </h2>
                <p className="text-xs text-[#5F666C] mt-1">
                  {listing.provider_info?.provider_type_display} -{" "}
                  {listing.provider_info?.district_name},{" "}
                  {listing.provider_info?.island_name}
                </p>
                <p className="text-xs text-[#183B3A] font-medium mt-2 px-2.5 py-1.5 rounded-lg bg-[#F8F6F1] border border-[#EFECE4]">
                  Responsible / Managed by:{" "}
                  <strong>{listing.responsible_person || listing.provider_name}</strong>
                </p>
                {listing.provider_info?.description && (
                  <p className="text-sm text-[#5F666C] mt-3 leading-relaxed">
                    {listing.provider_info.description}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Right: Sticky Rent Now Booking Panel */}
          <aside className="lg:col-span-4">
            <div className="sticky top-24 bg-white border border-[#E5DFD3] rounded-lg p-6 space-y-5">
              <div>
                <p className="font-display text-3xl font-semibold text-[#183B3A]">
                  {formatMoney(listing.price_amount, listing.currency)}
                </p>
                <p className="text-xs text-[#5F666C]">
                  {listing.pricing_period_display} · Min duration:{" "}
                  {listing.minimum_rental_duration}
                </p>
              </div>

              <div className="space-y-2 py-3 border-y border-[#EFECE4] text-xs text-[#303438]">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[#5F666C]">
                    <Shield className="w-3.5 h-3.5 text-[#183B3A]" /> Refundable Deposit
                  </span>
                  <span className="font-semibold">
                    {formatMoney(listing.security_deposit, listing.currency)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[#5F666C]">
                    <Truck className="w-3.5 h-3.5 text-[#183B3A]" /> Delivery
                  </span>
                  <span className="font-semibold">
                    {listing.delivery_available
                      ? formatMoney(listing.delivery_fee, listing.currency)
                      : "Pickup Only"}
                  </span>
                </div>
              </div>

              <form onSubmit={handleRentNow} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[#303438] mb-1">
                    Start Date
                  </label>
                  <div className="relative">
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#E5DFD3] rounded-md"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#303438] mb-1">
                    End Date
                  </label>
                  <input
                    type="date"
                    value={endDate}
                    min={startDate || undefined}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#E5DFD3] rounded-md"
                  />
                </div>

                {listing.tracking_mode === "quantity" && (
                  <div>
                    <label className="block text-xs font-semibold text-[#303438] mb-1">
                      Quantity (max {listing.available_quantity})
                    </label>
                    <input
                      type="number"
                      min="1"
                      max={listing.available_quantity}
                      value={quantity}
                      onChange={(e) => setQuantity(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm border border-[#E5DFD3] rounded-md"
                    />
                  </div>
                )}

                {availabilityQuote && (
                  <div className="p-3 rounded-lg bg-[#F9F7F2] border border-[#E6DFD3] text-xs space-y-1">
                    <div className="flex justify-between">
                      <span className="text-[#5A656C]">Availability</span>
                      <span
                        className={`font-semibold ${
                          availabilityQuote.available ? "text-[#0E4D4A]" : "text-red-700"
                        }`}
                      >
                        {availabilityQuote.available
                          ? `${availabilityQuote.available_quantity} available`
                          : "Unavailable for dates"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#5A656C]">
                        Rental ({availabilityQuote.rental_days} day(s))
                      </span>
                      <span className="font-semibold">
                        {formatMoney(availabilityQuote.rental_subtotal, availabilityQuote.currency)}
                      </span>
                    </div>
                    <div className="flex justify-between font-bold text-[#0E4D4A] pt-1 border-t border-[#E6DFD3]">
                      <span>Estimated Total</span>
                      <span>
                        {formatMoney(availabilityQuote.total_amount, availabilityQuote.currency)}
                      </span>
                    </div>
                  </div>
                )}

                {bookingError && (
                  <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded p-2.5">
                    {bookingError}
                  </p>
                )}
                {bookingFeedback && (
                  <p className="text-xs text-[#0E4D4A] bg-[#E5F3F1] border border-[#0E4D4A]/20 rounded p-2.5">
                    {bookingFeedback}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submittingBooking}
                  className="w-full py-3 rounded-full bg-[#D95D39] hover:bg-[#BF4B2A] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
                >
                  <Calendar className="w-4 h-4" />
                  {submittingBooking
                    ? "Submitting..."
                    : isAuthenticated
                    ? "Submit Rental Request"
                    : "Continue to Rent Now"}
                </button>
              </form>
            </div>
          </aside>
        </div>

        {/* Related Rentals */}
        {related.length > 0 && (
          <section className="mt-16">
            <h2 className="font-display text-2xl font-semibold text-[#183B3A] mb-6">
              Related Rentals
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {related.map((item) => (
                <RentalCard key={item.id} listing={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </PageTransition>
  );
}
