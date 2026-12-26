import { Link } from "react-router-dom";
import { Mail, MapPin, Phone } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";

export default function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="bg-[#183B3A] text-[#F8F6F1] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        <div>
          <div className="flex items-center gap-3 mb-4">
            <img
              src="/rentzanzibar-icon.svg"
              alt="RentZanzibar"
              className="w-10 h-10 rounded-lg border border-[#D8B990]/40"
            />
            <div>
              <p className="font-display text-lg font-semibold tracking-tight text-white">
                Rent<span className="text-[#D8B990]">Zanzibar</span>
              </p>
              <p className="text-xs text-[#D8B990]">{t.brandTagline}</p>
            </div>
          </div>
          <p className="text-sm text-[#D6E0DF] leading-relaxed">
            A multi-category rental marketplace and management platform connecting
            customers with verified local providers across Unguja and Pemba.
          </p>
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-[#D8B990] mb-4">
            Marketplace
          </h3>
          <ul className="space-y-2.5 text-sm text-[#D6E0DF]">
            <li><Link to="/explore" className="hover:text-white transition-colors">{t.nav.explore}</Link></li>
            <li><Link to="/compare" className="hover:text-white transition-colors">{t.nav.compare}</Link></li>
            <li><Link to="/how-it-works" className="hover:text-white transition-colors">{t.nav.howItWorks}</Link></li>
            <li><Link to="/become-a-provider" className="hover:text-white transition-colors">{t.nav.becomeProvider}</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-[#D8B990] mb-4">
            Company & Legal
          </h3>
          <ul className="space-y-2.5 text-sm text-[#D6E0DF]">
            <li><Link to="/about" className="hover:text-white transition-colors">{t.nav.about}</Link></li>
            <li><Link to="/contact" className="hover:text-white transition-colors">{t.nav.contact}</Link></li>
            <li><Link to="/privacy" className="hover:text-white transition-colors">{t.common.privacy}</Link></li>
            <li><Link to="/terms" className="hover:text-white transition-colors">{t.common.terms}</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-[#D8B990] mb-4">
            Zanzibar Support
          </h3>
          <ul className="space-y-3 text-sm text-[#D6E0DF]">
            <li className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#D8B990] shrink-0 mt-0.5" />
              <span>Unguja & Pemba, Zanzibar, Tanzania</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-[#D8B990] shrink-0" />
              <span>support@rentzanzibar.tz</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-[#D8B990] shrink-0" />
              <span>Mon – Sat, 08:00 – 18:00 EAT</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#C2D1D0]">
          <p>© {new Date().getFullYear()} RentZanzibar. All rights reserved.</p>
          <p>Serving Unguja & Pemba with verified rental services.</p>
        </div>
      </div>
    </footer>
  );
}
