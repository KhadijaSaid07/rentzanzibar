import { useState } from "react";
import { Mail, MapPin, Phone } from "lucide-react";
import PageTransition from "../components/PageTransition";

export default function ContactPage() {
  const [sent, setSent] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSent(true);
  };

  return (
    <PageTransition>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-12 gap-8">
        <div className="md:col-span-5 space-y-4">
          <h1 className="font-display text-3xl font-semibold text-[#183B3A]">
            Contact RentZanzibar
          </h1>
          <p className="text-sm text-[#5F666C] leading-relaxed">
            Questions about provider verification, listings, or bookings across Unguja
            and Pemba? Reach our support team below.
          </p>
          <div className="space-y-3 pt-2 text-sm text-[#303438]">
            <p className="flex items-center gap-2.5">
              <MapPin className="w-4 h-4 text-[#C96D4B]" /> Zanzibar, Tanzania (Unguja & Pemba)
            </p>
            <p className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-[#C96D4B]" /> support@rentzanzibar.tz
            </p>
            <p className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-[#C96D4B]" /> Mon – Sat, 08:00 – 18:00 EAT
            </p>
          </div>
        </div>

        <div className="md:col-span-7 bg-white border border-[#E5DFD3] rounded-lg p-6">
          {sent ? (
            <div className="py-8 text-center">
              <h2 className="font-display text-xl font-semibold text-[#183B3A] mb-2">
                Message received
              </h2>
              <p className="text-sm text-[#5F666C]">
                Thank you for contacting RentZanzibar. Our team will respond promptly.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Full Name</label>
                <input required className="w-full px-3 py-2 text-sm border border-[#E5DFD3] rounded-md" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Email</label>
                <input type="email" required className="w-full px-3 py-2 text-sm border border-[#E5DFD3] rounded-md" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Message</label>
                <textarea required rows="4" className="w-full px-3 py-2 text-sm border border-[#E5DFD3] rounded-md" />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-md bg-[#183B3A] text-white text-sm font-semibold cursor-pointer"
              >
                Send Message
              </button>
            </form>
          )}
        </div>
      </div>
    </PageTransition>
  );
}
