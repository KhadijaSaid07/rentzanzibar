import { motion } from "motion/react";
import { FileText, Scale } from "lucide-react";
import PageTransition from "../components/PageTransition";

const TERMS = [
  {
    num: "1",
    title: "Provider Verification & Listing Moderation",
    body: "Only providers approved by RentZanzibar administrators may submit rental assets. Every new listing and major update requires administrator review before appearing in the public marketplace.",
  },
  {
    num: "2",
    title: "Bookings, Availability & Confirmations",
    body: "Pending rental requests do not permanently reserve dates. Dates and quantities are reserved only after provider approval and verified payment confirmation.",
  },
  {
    num: "3",
    title: "Refundable Security Deposits",
    body: "Security deposits are accounted for separately from rental income and are refunded to the customer following timely asset return and handover inspection, less any verified damage or late-return charges.",
  },
  {
    num: "4",
    title: "Cancellations, Returns & Disputes",
    body: "Customers and providers must honor agreed handover and return dates. Disputes or complaints may be submitted through the platform for administrator review and resolution.",
  },
];

export default function TermsPage() {
  return (
    <PageTransition>
      <section className="bg-[#0E4D4A] text-white py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/12 border border-[#E2C290]/40 text-xs font-semibold text-[#E2C290] mb-4">
            <Scale className="w-3.5 h-3.5" /> Platform Agreement
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold">
            Terms and Conditions
          </h1>
          <p className="text-sm text-[#D1E3E1] mt-2">
            Effective Date: December 2026 - RentZanzibar Platform (Unguja & Pemba)
          </p>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-5">
        {TERMS.map((item, idx) => (
          <motion.section
            key={item.num}
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: idx * 0.06 }}
            className="bg-white border border-[#E6DFD3] rounded-2xl p-6 sm:p-7"
          >
            <div className="flex items-center gap-3 mb-2">
              <span className="w-8 h-8 rounded-lg bg-[#F6EFE2] text-[#0E4D4A] text-sm font-bold flex items-center justify-center">
                {item.num}
              </span>
              <h2 className="font-display text-xl font-semibold text-[#0E4D4A]">
                {item.title}
              </h2>
            </div>
            <p className="text-sm text-[#5A656C] leading-relaxed pl-11">{item.body}</p>
          </motion.section>
        ))}

        <div className="bg-[#E5F3F1] border border-[#0E4D4A]/20 rounded-2xl p-6 flex items-start gap-3">
          <FileText className="w-5 h-5 text-[#0E4D4A] shrink-0 mt-0.5" />
          <p className="text-xs text-[#1C2428] leading-relaxed">
            By registering or booking on RentZanzibar, you agree to comply with these
            terms and applicable laws of Zanzibar and the United Republic of Tanzania.
          </p>
        </div>
      </div>
    </PageTransition>
  );
}
