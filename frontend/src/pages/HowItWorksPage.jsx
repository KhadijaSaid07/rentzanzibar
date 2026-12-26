import { Link } from "react-router-dom";
import { motion } from "motion/react";
import {
  ArrowRight,
  BadgeCheck,
  CalendarCheck2,
  CreditCard,
  KeyRound,
  Search,
  ShieldCheck,
} from "lucide-react";
import PageTransition from "../components/PageTransition";

const STEPS = [
  {
    num: "01",
    icon: Search,
    title: "Browse & Compare Without Logging In",
    desc: "Explore verified properties, vehicles, construction tools, event gear, and everyday assets across Unguja and Pemba with transparent pricing and specifications.",
    tag: "Open Marketplace",
  },
  {
    num: "02",
    icon: CalendarCheck2,
    title: "Check Availability & Request Dates",
    desc: "Choose your start date, end date, and required quantity. Live availability checks prevent double-booking and overbooking on quantity-based items.",
    tag: "Real-Time Availability",
  },
  {
    num: "03",
    icon: CreditCard,
    title: "Owner Approval & Verified Payment",
    desc: "Once the rental provider approves your request, submit payment cleanly. Every manual or online transaction is verified before booking confirmation.",
    tag: "Verified Payments",
  },
  {
    num: "04",
    icon: KeyRound,
    title: "Handover, Active Rental & Deposit Return",
    desc: "Inspect the asset at handover, track your active rental, and receive your refundable security deposit back after return inspection.",
    tag: "Protected Deposits",
  },
];

export default function HowItWorksPage() {
  return (
    <PageTransition>
      {/* Photographic Hero */}
      <section className="relative overflow-hidden bg-[#0E4D4A] text-white py-20">
        <img
          src="/images/hero-zanzibar.jpg"
          alt="Zanzibar rental journey"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#093634]/95 via-[#0E4D4A]/80 to-[#0E4D4A]/55" />
        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.span
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/12 border border-[#E2C290]/45 text-xs font-semibold text-[#E2C290] mb-4"
          >
            <ShieldCheck className="w-3.5 h-3.5" /> Clear Step-by-Step Process
          </motion.span>
          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.06 }}
            className="font-display text-4xl sm:text-5xl font-semibold max-w-2xl leading-tight"
          >
            How RentZanzibar Works
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12 }}
            className="text-base text-[#D1E3E1] mt-4 max-w-2xl leading-relaxed"
          >
            From browsing verified listings to safe handover and deposit return, every
            step is designed to protect both customers and Zanzibar rental providers.
          </motion.p>
        </div>
      </section>

      {/* Interactive 4-Step Cards */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {STEPS.map((s, idx) => (
            <motion.div
              key={s.num}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, delay: idx * 0.07 }}
              whileHover={{ y: -6 }}
              className="group bg-white border border-[#E6DFD3] hover:border-[#0E4D4A] rounded-2xl p-7 transition-colors"
            >
              <div className="flex items-center justify-between mb-5">
                <div className="w-12 h-12 rounded-xl bg-[#E5F3F1] text-[#0E4D4A] group-hover:bg-[#0E4D4A] group-hover:text-white flex items-center justify-center transition-colors">
                  <s.icon className="w-5 h-5" />
                </div>
                <span className="px-3 py-1 rounded-full bg-[#F6EFE2] text-[#0E4D4A] text-xs font-semibold">
                  {s.tag}
                </span>
              </div>
              <div className="flex items-baseline gap-3 mb-2">
                <span className="font-display text-3xl font-semibold text-[#D95D39]">
                  {s.num}
                </span>
                <h2 className="font-display text-xl font-semibold text-[#0E4D4A]">
                  {s.title}
                </h2>
              </div>
              <p className="text-sm text-[#5A656C] leading-relaxed">{s.desc}</p>
            </motion.div>
          ))}
        </div>

        {/* Bottom CTA Strip */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mt-12 bg-[#0E4D4A] text-white rounded-2xl p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6"
        >
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#E2C290] mb-2">
              <BadgeCheck className="w-4 h-4" /> Ready to begin?
            </span>
            <h3 className="font-display text-2xl sm:text-3xl font-semibold">
              Start exploring verified Zanzibar rentals today.
            </h3>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
              <Link
                to="/explore"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#D95D39] hover:bg-[#BF4B2A] text-white text-sm font-semibold transition-colors"
              >
                Explore Rentals <ArrowRight className="w-4 h-4" />
              </Link>
            </motion.div>
            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
              <Link
                to="/register?role=provider"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white/12 hover:bg-white/20 border border-white/25 text-white text-sm font-semibold transition-colors"
              >
                Register as Provider
              </Link>
            </motion.div>
          </div>
        </motion.div>
      </section>
    </PageTransition>
  );
}
