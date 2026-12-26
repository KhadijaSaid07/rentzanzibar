import { useState } from "react";
import { motion } from "motion/react";
import { CheckCircle2, MapPin, MessageCircle, Phone, Send } from "lucide-react";
import PageTransition from "../components/PageTransition";
import { marketplaceApi } from "../services/marketplace";

export default function ContactPage() {
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone_number: "",
    subject: "",
    message: "",
  });
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await marketplaceApi.submitContactMessage(form);
      setSent(true);
      setForm({ full_name: "", email: "", phone_number: "", subject: "", message: "" });
    } catch {
      setError("Could not send your message. Please verify your details and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageTransition>
      {/* Photographic Header */}
      <section className="relative overflow-hidden bg-[#0E4D4A] text-white py-20">
        <img
          src="/images/type-office.jpg"
          alt="RentZanzibar Support Office"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#093634]/95 via-[#0E4D4A]/80 to-[#0E4D4A]/50" />
        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.span
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/12 border border-[#E2C290]/45 text-xs font-semibold text-[#E2C290] mb-4"
          >
            <MessageCircle className="w-3.5 h-3.5" /> RentZanzibar Team
          </motion.span>
          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.06 }}
            className="font-display text-4xl sm:text-5xl font-semibold leading-tight"
          >
            Get in Touch With Us
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12 }}
            className="text-base text-[#D1E3E1] mt-4 max-w-xl leading-relaxed"
          >
            Questions about provider verification, bookings, deposits, or listings across
            Unguja and Pemba? Call us, chat on WhatsApp, or send a direct message to the
            RentZanzibar team.
          </motion.p>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-4">
          <motion.div
            initial={{ opacity: 0, x: -16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            whileHover={{ x: 4 }}
            className="bg-white border border-[#E6DFD3] hover:border-[#0E4D4A] rounded-2xl p-5 flex items-start gap-4 transition-colors"
          >
            <div className="w-10 h-10 rounded-xl bg-[#E5F3F1] text-[#0E4D4A] flex items-center justify-center shrink-0">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#5A656C]">
                Service Coverage
              </p>
              <p className="text-sm font-semibold text-[#1C2428] mt-0.5">
                Unguja & Pemba, Zanzibar, Tanzania
              </p>
            </div>
          </motion.div>

          <motion.a
            href="tel:+255675788310"
            initial={{ opacity: 0, x: -16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.06 }}
            whileHover={{ x: 4 }}
            className="bg-white border border-[#E6DFD3] hover:border-[#0E4D4A] rounded-2xl p-5 flex items-start gap-4 transition-colors"
          >
            <div className="w-10 h-10 rounded-xl bg-[#E5F3F1] text-[#0E4D4A] flex items-center justify-center shrink-0">
              <Phone className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#5A656C]">
                Direct Support Phone
              </p>
              <p className="text-sm font-semibold text-[#0E4D4A] mt-0.5">
                +255 675788310
              </p>
            </div>
          </motion.a>

          <motion.a
            href="https://wa.me/255675788310"
            target="_blank"
            rel="noreferrer"
            initial={{ opacity: 0, x: -16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.12 }}
            whileHover={{ y: -3 }}
            className="bg-[#0E4D4A] text-white border border-[#0E4D4A] hover:bg-[#093634] rounded-2xl p-5 flex items-center gap-4 transition-colors"
          >
            <div className="w-11 h-11 rounded-xl bg-[#25D366] text-white flex items-center justify-center shrink-0">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#E2C290]">
                WhatsApp Support
              </p>
              <p className="text-sm font-semibold text-white mt-0.5">
                Chat with us on WhatsApp
              </p>
            </div>
          </motion.a>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="lg:col-span-7 bg-white border border-[#E6DFD3] rounded-2xl p-7 sm:p-8"
        >
          {sent ? (
            <div className="py-12 text-center space-y-3">
              <div className="w-14 h-14 rounded-full bg-[#E5F3F1] text-[#0E4D4A] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h2 className="font-display text-2xl font-semibold text-[#0E4D4A]">
                Message Sent to RentZanzibar Team
              </h2>
              <p className="text-sm text-[#5A656C] max-w-md mx-auto">
                Thank you. Your message has been delivered directly to the RentZanzibar team.
              </p>
              <button
                type="button"
                onClick={() => setSent(false)}
                className="mt-4 px-5 py-2 rounded-full border border-[#0E4D4A] text-[#0E4D4A] text-xs font-semibold cursor-pointer"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#0E4D4A] mb-1">
                Message the RentZanzibar Team
              </h2>
              <p className="text-xs text-[#5A656C] mb-4">
                Your message goes directly to the RentZanzibar team inbox and notifications.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Full Name</label>
                  <input
                    name="full_name"
                    required
                    value={form.full_name}
                    onChange={handleChange}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E6DFD3] rounded-xl bg-[#F9F7F2] focus:bg-white focus:border-[#0E4D4A] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Email Address</label>
                  <input
                    type="email"
                    name="email"
                    required
                    value={form.email}
                    onChange={handleChange}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E6DFD3] rounded-xl bg-[#F9F7F2] focus:bg-white focus:border-[#0E4D4A] outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Phone Number</label>
                  <input
                    name="phone_number"
                    value={form.phone_number}
                    onChange={handleChange}
                    placeholder="+255 675788310"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E6DFD3] rounded-xl bg-[#F9F7F2] focus:bg-white focus:border-[#0E4D4A] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Subject</label>
                  <input
                    name="subject"
                    required
                    value={form.subject}
                    onChange={handleChange}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E6DFD3] rounded-xl bg-[#F9F7F2] focus:bg-white focus:border-[#0E4D4A] outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Message</label>
                <textarea
                  name="message"
                  required
                  rows="4"
                  value={form.message}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E6DFD3] rounded-xl bg-[#F9F7F2] focus:bg-white focus:border-[#0E4D4A] outline-none"
                />
              </div>
              {error && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
                  {error}
                </p>
              )}
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#D95D39] hover:bg-[#BF4B2A] text-white text-sm font-semibold disabled:opacity-60 cursor-pointer transition-colors"
              >
                <Send className="w-4 h-4" />
                {submitting ? "Sending..." : "Send to RentZanzibar Team"}
              </motion.button>
            </form>
          )}
        </motion.div>
      </section>
    </PageTransition>
  );
}
