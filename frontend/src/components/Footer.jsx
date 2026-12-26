import { Link } from "react-router-dom";
import { MapPin, MessageCircle, Phone } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";

export default function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="bg-[#0E4D4A] text-[#FAF8F4] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        <div>
          <div className="flex items-center gap-3 mb-4">
            <img
              src="/rentzanzibar-icon.svg"
              alt="RentZanzibar"
              className="w-10 h-10 rounded-lg border border-[#E2C290]/40"
            />
            <div>
              <p className="font-display text-lg font-semibold tracking-tight text-white">
                Rent<span className="text-[#E2C290]">Zanzibar</span>
              </p>
              <p className="text-xs text-[#E2C290]">{t.brandTagline}</p>
            </div>
          </div>
          <p className="text-sm text-[#D1E3E1] leading-relaxed">
            {t.footer.aboutText}
          </p>
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-[#E2C290] mb-4">
            {t.footer.marketplace}
          </h3>
          <ul className="space-y-2.5 text-sm text-[#D1E3E1]">
            <li><Link to="/explore" className="hover:text-white transition-colors">{t.nav.explore}</Link></li>
            <li><Link to="/compare" className="hover:text-white transition-colors">{t.nav.compare}</Link></li>
            <li><Link to="/how-it-works" className="hover:text-white transition-colors">{t.nav.howItWorks}</Link></li>
            <li><Link to="/register" className="hover:text-white transition-colors">{t.nav.register}</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-[#E2C290] mb-4">
            {t.footer.company}
          </h3>
          <ul className="space-y-2.5 text-sm text-[#D1E3E1]">
            <li><Link to="/about" className="hover:text-white transition-colors">{t.nav.about}</Link></li>
            <li><Link to="/contact" className="hover:text-white transition-colors">{t.nav.contact}</Link></li>
            <li><Link to="/privacy" className="hover:text-white transition-colors">{t.common.privacy}</Link></li>
            <li><Link to="/terms" className="hover:text-white transition-colors">{t.common.terms}</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-[#E2C290] mb-4">
            {t.footer.support}
          </h3>
          <ul className="space-y-3 text-sm text-[#D1E3E1]">
            <li className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#E2C290] shrink-0 mt-0.5" />
              <span>Unguja & Pemba, Zanzibar, Tanzania</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-[#E2C290] shrink-0" />
              <a href="tel:+255675788310" className="hover:text-white transition-colors">
                +255 675788310
              </a>
            </li>
            <li className="flex items-center gap-2.5">
              <MessageCircle className="w-4 h-4 text-[#E2C290] shrink-0" />
              <a
                href="https://wa.me/255675788310"
                target="_blank"
                rel="noreferrer"
                className="hover:text-white transition-colors"
              >
                Chat with us on WhatsApp
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#BAD4D1]">
          <p>© {new Date().getFullYear()} RentZanzibar. {t.footer.rights}</p>
          <p>{t.footer.serving}</p>
        </div>
      </div>
    </footer>
  );
}
