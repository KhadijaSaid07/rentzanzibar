import { Link } from "react-router-dom";
import PageTransition from "../components/PageTransition";

export default function HowItWorksPage() {
  const steps = [
    {
      num: "01",
      title: "Browse Without Logging In",
      desc: "Explore approved properties, vehicles, construction tools, event gear, and more across Unguja and Pemba with full pricing and specifications.",
    },
    {
      num: "02",
      title: "Compare & Check Availability",
      desc: "Compare up to four listings side by side, choose your rental dates and required quantity, and review security deposit terms.",
    },
    {
      num: "03",
      title: "Submit Request & Verify Payment",
      desc: "Log in when ready to book. Once the provider accepts and payment is verified, your dates and quantities are reserved.",
    },
    {
      num: "04",
      title: "Handover, Return & Deposit Refund",
      desc: "Complete handover inspection, enjoy the rental, and receive refundable security deposits back cleanly after return inspection.",
    },
  ];

  return (
    <PageTransition>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#183B3A] mb-3">
          How RentZanzibar Works
        </h1>
        <p className="text-sm text-[#5F666C] mb-10 max-w-2xl">
          A clear, accountable workflow protecting both customers and verified Zanzibar providers.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {steps.map((s) => (
            <div key={s.num} className="bg-white border border-[#E5DFD3] rounded-lg p-6">
              <span className="font-display text-2xl font-semibold text-[#C96D4B]">
                {s.num}
              </span>
              <h2 className="font-display text-xl font-semibold text-[#183B3A] mt-2 mb-2">
                {s.title}
              </h2>
              <p className="text-sm text-[#5F666C] leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 flex gap-3">
          <Link
            to="/explore"
            className="px-5 py-2.5 rounded-md bg-[#183B3A] text-white text-sm font-semibold"
          >
            Explore Rentals
          </Link>
          <Link
            to="/become-a-provider"
            className="px-5 py-2.5 rounded-md border border-[#183B3A] text-[#183B3A] text-sm font-semibold"
          >
            Become a Provider
          </Link>
        </div>
      </div>
    </PageTransition>
  );
}
