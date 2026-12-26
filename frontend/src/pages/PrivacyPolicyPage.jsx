import { motion } from "motion/react";
import { Lock, ShieldCheck } from "lucide-react";
import PageTransition from "../components/PageTransition";

const SECTIONS = [
  {
    num: "1",
    title: "Information We Collect",
    body: "We collect only the information required to operate RentZanzibar safely: account identity details (name, email, phone number, language preference), provider verification records, booking history, and payment verification references.",
  },
  {
    num: "2",
    title: "Protection of Private Documents & Exact Addresses",
    body: "Identity cards, business licenses, tax certificates, and exact street addresses submitted by providers are stored in restricted access areas. They are visible only to the submitting provider and authorized platform administrators - never displayed publicly on marketplace pages.",
  },
  {
    num: "3",
    title: "Payment & Financial Data Security",
    body: "RentZanzibar never stores payment card numbers, CVV security codes, or mobile money PINs. Manual payment proofs are verified by authorized administrators before any booking is marked paid.",
  },
  {
    num: "4",
    title: "Authentication, Tokens & Account Rights",
    body: "All passwords are stored using secure cryptographic hashing. Logging out invalidates your active refresh token via server-side blacklisting. You may update your profile or request account deactivation at any time.",
  },
];

export default function PrivacyPolicyPage() {
  return (
    <PageTransition>
      <section className="bg-[#0E4D4A] text-white py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/12 border border-[#E2C290]/40 text-xs font-semibold text-[#E2C290] mb-4">
            <Lock className="w-3.5 h-3.5" /> Legal & Data Protection
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold">
            Privacy Policy
          </h1>
          <p className="text-sm text-[#D1E3E1] mt-2">
            Effective Date: December 2026 - RentZanzibar Platform (Unguja & Pemba)
          </p>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-5">
        {SECTIONS.map((sec, idx) => (
          <motion.section
            key={sec.num}
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: idx * 0.06 }}
            className="bg-white border border-[#E6DFD3] rounded-2xl p-6 sm:p-7"
          >
            <div className="flex items-center gap-3 mb-2">
              <span className="w-8 h-8 rounded-lg bg-[#E5F3F1] text-[#0E4D4A] text-sm font-bold flex items-center justify-center">
                {sec.num}
              </span>
              <h2 className="font-display text-xl font-semibold text-[#0E4D4A]">
                {sec.title}
              </h2>
            </div>
            <p className="text-sm text-[#5A656C] leading-relaxed pl-11">{sec.body}</p>
          </motion.section>
        ))}

        <div className="bg-[#F6EFE2] border border-[#E2C290]/60 rounded-2xl p-6 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#0E4D4A] shrink-0 mt-0.5" />
          <p className="text-xs text-[#1C2428] leading-relaxed">
            For data access or privacy inquiries, contact the RentZanzibar team via{" "}
            <strong className="text-[#0E4D4A]">+255 675788310</strong> or WhatsApp.
          </p>
        </div>
      </div>
    </PageTransition>
  );
}
