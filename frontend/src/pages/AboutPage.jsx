import PageTransition from "../components/PageTransition";

export default function AboutPage() {
  return (
    <PageTransition>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#183B3A]">
          About RentZanzibar
        </h1>
        <p className="text-base text-[#5F666C] leading-relaxed">
          RentZanzibar is a multi-category rental marketplace and business management
          platform designed specifically for Unguja and Pemba. Our goal is to make
          finding, booking, and managing rental assets transparent, safe, and
          accessible for residents, visitors, and local businesses.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
          <div className="bg-white border border-[#E5DFD3] rounded-lg p-6">
            <h2 className="font-display text-xl font-semibold text-[#183B3A] mb-2">
              Verified Trust First
            </h2>
            <p className="text-sm text-[#5F666C] leading-relaxed">
              Every rental provider submits identity or business registration details
              for administrator review, and every new listing is approved separately
              before appearing in the public marketplace.
            </p>
          </div>
          <div className="bg-white border border-[#E5DFD3] rounded-lg p-6">
            <h2 className="font-display text-xl font-semibold text-[#183B3A] mb-2">
              Built for Five Categories
            </h2>
            <p className="text-sm text-[#5F666C] leading-relaxed">
              From villas and vehicles to concrete mixers, event chairs, and cameras,
              RentZanzibar handles both individually tracked assets and quantity-based
              inventories inside one unified system.
            </p>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
