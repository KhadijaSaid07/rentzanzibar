import PageTransition from "../components/PageTransition";

export default function TermsPage() {
  return (
    <PageTransition>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-5">
        <h1 className="font-display text-3xl font-semibold text-[#183B3A]">
          Terms and Conditions
        </h1>
        <p className="text-sm text-[#5F666C] leading-relaxed">
          By using RentZanzibar, customers and providers agree to honest listings,
          verified bookings, and respectful handling of rented assets.
        </p>
        <ul className="space-y-3 text-sm text-[#303438] list-disc pl-5">
          <li>Only administrator-approved providers may publish approved listings on the marketplace.</li>
          <li>Pending booking requests do not permanently reserve dates until confirmed and payment is verified.</li>
          <li>Refundable security deposits are tracked separately from rental income and returned subject to return inspection.</li>
          <li>Late returns, cancellations, or damages are handled transparently according to each listing's stated rental conditions.</li>
        </ul>
      </div>
    </PageTransition>
  );
}
