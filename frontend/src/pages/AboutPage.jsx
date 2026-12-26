import { Link } from "react-router-dom";
import { motion } from "motion/react";
import {
  ArrowRight,
  BadgeCheck,
  Compass,
  Globe2,
  Layers,
  ShieldCheck,
} from "lucide-react";
import PageTransition from "../components/PageTransition";

const PILLARS = [
  {
    icon: ShieldCheck,
    title: "Two-Stage Verification",
    desc: "Every individual and business provider is reviewed by administrators, and every new listing is approved separately before going public.",
  },
  {
    icon: Layers,
    title: "Five Unified Categories",
    desc: "Properties, vehicles, construction tools, event equipment, and other rentable assets share one clean booking and availability engine.",
  },
  {
    icon: Compass,
    title: "Built for Unguja & Pemba",
    desc: "Structured around official Zanzibar islands, regions, districts, and shehias so customers always find nearby verified rentals.",
  },
  {
    icon: Globe2,
    title: "Multilingual Experience",
    desc: "Accessible in English, Kiswahili, and Arabic (with right-to-left support) for local residents, businesses, and international visitors.",
  },
];

export default function AboutPage() {
  return (
    <PageTransition>
      {/* Photographic Header */}
      <section className="relative overflow-hidden bg-[#0E4D4A] text-white py-20">
        <img
          src="/images/cat-properties.jpg"
          alt="Zanzibar architecture"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#093634]/95 via-[#0E4D4A]/80 to-[#0E4D4A]/50" />
        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.span
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/12 border border-[#E2C290]/45 text-xs font-semibold text-[#E2C290] mb-4"
          >
            <BadgeCheck className="w-3.5 h-3.5" /> About RentZanzibar
          </motion.span>
          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.06 }}
            className="font-display text-4xl sm:text-5xl font-semibold max-w-2xl leading-tight"
          >
            Connecting Zanzibar with trusted local rentals.
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12 }}
            className="text-base text-[#D1E3E1] mt-4 max-w-2xl leading-relaxed"
          >
            RentZanzibar brings properties, vehicles, construction machinery, event
            equipment, and everyday tools into one transparent, verified marketplace
            serving Unguja and Pemba.
          </motion.p>
        </div>
      </section>

      {/* Four Pillars Grid */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {PILLARS.map((item, idx) => (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, delay: idx * 0.07 }}
              whileHover={{ y: -6 }}
              className="group bg-white border border-[#E6DFD3] hover:border-[#0E4D4A] rounded-2xl p-7 transition-colors"
            >
              <div className="w-12 h-12 rounded-xl bg-[#F6EFE2] text-[#0E4D4A] group-hover:bg-[#D95D39] group-hover:text-white flex items-center justify-center transition-colors mb-5">
                <item.icon className="w-5 h-5" />
              </div>
              <h2 className="font-display text-xl font-semibold text-[#0E4D4A] mb-2">
                {item.title}
              </h2>
              <p className="text-sm text-[#5A656C] leading-relaxed">{item.desc}</p>
            </motion.div>
          ))}
        </div>

        <div className="mt-12 text-center">
          <motion.div
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            className="inline-block"
          >
            <Link
              to="/explore"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#0E4D4A] hover:bg-[#093634] text-white text-sm font-semibold transition-colors"
            >
              Explore Approved Rentals <ArrowRight className="w-4 h-4" />
            </Link>
          </motion.div>
        </div>
      </section>
    </PageTransition>
  );
}
