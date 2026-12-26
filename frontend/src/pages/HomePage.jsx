import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useScroll, useTransform } from "motion/react";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  CalendarCheck2,
  Compass,
  MapPin,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import CategoryIcon from "../components/CategoryIcon";
import PageTransition from "../components/PageTransition";
import RentalCard from "../components/RentalCard";
import { useLanguage } from "../context/LanguageContext";
import { marketplaceApi } from "../services/marketplace";
import { getCategoryMedia } from "../utils/categoryMedia";

const FALLBACK_CATEGORIES = [
  {
    id: "fallback-1",
    slug: "properties-and-spaces",
    name: "Properties and Spaces",
    icon_name: "Building2",
    asset_types: [
      { id: "", slug: "house", name: "House" },
      { id: "", slug: "office", name: "Office" },
      { id: "", slug: "villa", name: "Villa" },
      { id: "", slug: "room", name: "Room" },
    ],
  },
  {
    id: "fallback-2",
    slug: "vehicles",
    name: "Vehicles",
    icon_name: "Car",
    asset_types: [
      { id: "", slug: "car", name: "Car" },
      { id: "", slug: "motorcycle", name: "Motorcycle" },
      { id: "", slug: "van", name: "Van" },
    ],
  },
  {
    id: "fallback-3",
    slug: "construction-equipment-and-tools",
    name: "Construction Equipment and Tools",
    icon_name: "HardHat",
    asset_types: [
      { id: "", slug: "generator", name: "Generator" },
      { id: "", slug: "concrete-mixer", name: "Concrete Mixer" },
      { id: "", slug: "ladder", name: "Ladder" },
    ],
  },
  {
    id: "fallback-4",
    slug: "events-and-entertainment",
    name: "Events and Entertainment",
    icon_name: "Sparkles",
    asset_types: [
      { id: "", slug: "tent", name: "Tent" },
      { id: "", slug: "chairs", name: "Chairs" },
      { id: "", slug: "sound-system", name: "Sound System" },
    ],
  },
  {
    id: "fallback-5",
    slug: "bridal-attire-wedding-decor",
    name: "Bridal, Attire & Wedding Decor",
    icon_name: "Crown",
    asset_types: [
      { id: "", slug: "wedding-dress", name: "Wedding Dress" },
      { id: "", slug: "bridal-makeup-styling-wapambaji", name: "Bridal Styling (Wapambaji)" },
      { id: "", slug: "wedding-decoration-kupamba", name: "Wedding Decor (Kupamba)" },
      { id: "", slug: "bridal-gown", name: "Bridal Gown" },
    ],
  },
  {
    id: "fallback-6",
    slug: "other-rentable-assets",
    name: "Other Rentable Assets",
    icon_name: "Package",
    asset_types: [
      { id: "", slug: "camera", name: "Camera" },
      { id: "", slug: "laptop", name: "Laptop" },
      { id: "", slug: "projector", name: "Projector" },
    ],
  },
];

const HOW_ICONS = [Search, CalendarCheck2, BadgeCheck];

const CYCLING_WORDS = {
  en: ["Houses & Villas", "Modern Offices", "Cars & SUVs", "Bridal & Wedding Decor", "Event Tents & Chairs", "Generators & Tools"],
  sw: ["Nyumba na Vila", "Ofisi za Kisasa", "Magari na Pikipiki", "Mavazi ya Harusi", "Mahema na Viti", "Jenereta na Vifaa"],
  ar: ["المنازل والفلل", "المكاتب الحديثة", "السيارات والدراجات", "أزياء وتجهيزات الزفاف", "خيام وكراسي المناسبات", "المولدات والمعدات"],
};

export default function HomePage() {
  const { language, t } = useLanguage();
  const navigate = useNavigate();
  const heroRef = useRef(null);
  const [wordIndex, setWordIndex] = useState(0);

  const cyclingList = CYCLING_WORDS[language] || CYCLING_WORDS.en;

  useEffect(() => {
    const timer = setInterval(() => {
      setWordIndex((prev) => (prev + 1) % cyclingList.length);
    }, 2800);
    return () => clearInterval(timer);
  }, [cyclingList.length]);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroImageY = useTransform(scrollYProgress, [0, 1], ["0%", "18%"]);
  const heroImageScale = useTransform(scrollYProgress, [0, 1], [1.02, 1.1]);

  const [categories, setCategories] = useState([]);
  const [islands, setIslands] = useState([]);
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedIsland, setSelectedIsland] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      marketplaceApi.getCategories(),
      marketplaceApi.getIslands(),
      marketplaceApi.getListings({ page_size: 6 }),
    ])
      .then(([catRes, islandRes, listRes]) => {
        if (!active) return;
        setCategories(catRes.data.results || catRes.data || []);
        setIslands(islandRes.data.results || islandRes.data || []);
        setListings(listRes.data.results || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const displayedCategories =
    categories.length > 0
      ? [
          ...categories,
          ...FALLBACK_CATEGORIES.filter(
            (fb) => !categories.some((c) => c.slug === fb.slug)
          ),
        ]
      : FALLBACK_CATEGORIES;

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set("search", searchQuery.trim());
    if (selectedIsland) params.set("island", selectedIsland);
    if (selectedCategory) params.set("category", selectedCategory);
    navigate(`/explore?${params.toString()}`);
  };

  return (
    <PageTransition>
      {/* Full-Bleed Zanzibar Coastal Hero */}
      <section
        ref={heroRef}
        className="relative overflow-hidden bg-[#0E4D4A] text-white min-h-[580px] flex items-center"
      >
        <motion.div
          style={{ y: heroImageY, scale: heroImageScale }}
          className="absolute inset-0 z-0"
        >
          <img
            src="/images/hero-zanzibar.jpg"
            alt="Zanzibar coastal terrace overlooking the Indian Ocean"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#093634]/90 via-[#0E4D4A]/70 to-[#0E4D4A]/35" />
        </motion.div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-26 w-full">
          <div className="max-w-3xl">
            <motion.span
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#093634]/80 backdrop-blur-md border border-[#E2C290]/55 text-xs font-semibold text-[#E2C290] mb-6"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              {t.hero.badge}
            </motion.span>

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.08 }}
              className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight leading-[1.08] text-white mb-4"
            >
              {t.hero.title.split(" ").map((word, idx) => (
                <motion.span
                  key={`${language}-${idx}`}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: 0.04 * idx }}
                  className="inline-block mr-[0.28em]"
                >
                  {word}
                </motion.span>
              ))}
            </motion.h1>

            {/* Animated Cycling Rental Type Word Strip */}
            <div className="mb-6 flex items-center gap-2.5 text-sm sm:text-base font-semibold">
              <span className="text-[#E2C290]">{t.hero.popular}</span>
              <div className="relative h-8 overflow-hidden inline-flex items-center">
                <AnimatePresence mode="wait">
                  <motion.span
                    key={`${language}-${wordIndex}`}
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: -20, opacity: 0 }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    className="inline-block px-3.5 py-1 rounded-full bg-[#D95D39] text-white"
                  >
                    {cyclingList[wordIndex]}
                  </motion.span>
                </AnimatePresence>
              </div>
            </div>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.16 }}
              className="text-base sm:text-lg text-[#EEF2F1] max-w-2xl leading-relaxed mb-8"
            >
              {t.hero.subtitle}
            </motion.p>

            {/* Elevated Search Bar */}
            <motion.form
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.24 }}
              onSubmit={handleSearch}
              className="bg-white/95 backdrop-blur-md p-2.5 rounded-2xl border border-[#E2C290]/50 grid grid-cols-1 sm:grid-cols-12 gap-2.5 text-[#1E2428]"
            >
              <div className="sm:col-span-5 flex items-center gap-2 px-3.5 py-2.5 bg-[#FAF8F4] rounded-xl border border-[#E6DFD3] focus-within:border-[#0E4D4A] transition-colors">
                <Search className="w-4 h-4 text-[#5A646B] shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.hero.searchPlaceholder}
                  className="w-full text-sm bg-transparent outline-none"
                />
              </div>

              <select
                value={selectedIsland}
                onChange={(e) => setSelectedIsland(e.target.value)}
                className="sm:col-span-2 px-3 py-2.5 text-sm bg-[#FAF8F4] rounded-xl border border-[#E6DFD3] outline-none"
                aria-label="Island"
              >
                <option value="">{t.hero.allIslands}</option>
                {islands.map((island) => (
                  <option key={island.id} value={island.id}>
                    {island.name}
                  </option>
                ))}
              </select>

              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="sm:col-span-3 px-3 py-2.5 text-sm bg-[#FAF8F4] rounded-xl border border-[#E6DFD3] outline-none"
                aria-label="Category"
              >
                <option value="">{t.hero.allCategories}</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="submit"
                className="sm:col-span-2 px-4 py-2.5 rounded-xl bg-[#D95D39] hover:bg-[#BF4B2A] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                {t.hero.searchBtn}
              </motion.button>
            </motion.form>

            {/* Quick Category Pills */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.35 }}
              className="mt-5 flex flex-wrap items-center gap-2 text-xs"
            >
              <span className="text-[#E2C290] font-semibold">{t.hero.popular}</span>
              {displayedCategories.slice(0, 4).map((cat) => (
                <Link
                  key={cat.slug}
                  to={`/categories/${cat.slug}`}
                  className="px-3.5 py-1.5 rounded-full bg-white/14 hover:bg-[#D95D39] border border-white/25 text-white transition-colors"
                >
                  {cat.name}
                </Link>
              ))}
            </motion.div>
          </div>
        </div>
      </section>

      {/* Photographic Five Categories Bento Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-18">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-[#D95D39]">
              {t.sections.browseByCategory}
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#0E4D4A] mt-1">
              {t.sections.categoriesTitle}
            </h2>
            <p className="text-sm text-[#5A646B] mt-1.5 max-w-xl">
              {t.sections.categoriesSub}
            </p>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0E4D4A] hover:text-[#D95D39] transition-colors"
          >
            {t.sections.viewAll} <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {displayedCategories.map((category, index) => {
            const media = getCategoryMedia(category.slug, language);
            const colSpan = "";
            const aspect = "h-84";

            return (
              <motion.div
                key={category.id || category.slug}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: index * 0.07 }}
                whileHover={{ y: -5 }}
                className={`${colSpan} group relative ${aspect} rounded-2xl overflow-hidden border border-[#E6DFD3] bg-[#0E4D4A]`}
              >
                <img
                  src={media.image}
                  alt={category.name}
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-108 transition-transform duration-700 ease-out"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#093634]/95 via-[#0E4D4A]/45 to-transparent" />

                <div className="relative z-10 h-full p-6 flex flex-col justify-between text-white">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#093634]/80 backdrop-blur-sm border border-[#E2C290]/45 text-xs font-semibold text-[#E2C290]">
                      <CategoryIcon name={category.icon_name} className="w-3.5 h-3.5" />
                      {category.asset_types?.length || 0} {t.card.typesCount}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-display text-2xl font-semibold text-white mb-1.5">
                      {category.name}
                    </h3>
                    <p className="text-xs text-[#E3ECEB] mb-3">{media.tagline}</p>

                    {/* Clickable Sub-Type Quick Pills */}
                    {category.asset_types?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-4">
                        {category.asset_types.slice(0, 4).map((at) => (
                          <Link
                            key={at.name}
                            to={
                              at.id && typeof category.id === "number"
                                ? `/explore?category=${category.id}&asset_type=${at.id}`
                                : `/categories/${category.slug}`
                            }
                            className="px-2.5 py-1 rounded-full bg-white/16 hover:bg-[#E2C290] hover:text-[#093634] backdrop-blur-sm text-[11px] font-medium text-white transition-colors"
                          >
                            {at.name}
                          </Link>
                        ))}
                      </div>
                    )}

                    <Link
                      to={`/categories/${category.slug}`}
                      className="inline-flex items-center gap-2 text-sm font-semibold text-[#E2C290] group-hover:text-white transition-colors"
                    >
                      {media.ctaLabel}
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </Link>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Explore by Zanzibar Island (Unguja & Pemba) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[
            {
              name: "Unguja",
              regions: "Mjini Magharibi - Kaskazini Unguja - Kusini Unguja",
              desc: "Stone Town, Mbweni, Nungwi, Kendwa, Kiwengwa, Paje, Jambiani.",
            },
            {
              name: "Pemba",
              regions: "Kaskazini Pemba - Kusini Pemba",
              desc: "Wete, Micheweni, Chake Chake, Mkoani & surrounding shehias.",
            },
          ].map((isl, idx) => {
            const matchedIsland = islands.find((i) => i.name === isl.name);
            return (
              <motion.div
                key={isl.name}
                initial={{ opacity: 0, x: idx === 0 ? -18 : 18 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.45 }}
                whileHover={{ y: -3 }}
              >
                <Link
                  to={matchedIsland ? `/explore?island=${matchedIsland.id}` : "/explore"}
                  className="group block bg-white border border-[#E6DFD3] hover:border-[#0E4D4A] rounded-2xl p-6 transition-colors"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#D95D39]">
                      <MapPin className="w-3.5 h-3.5" /> {t.sections.islandLabel}
                    </span>
                    <Compass className="w-5 h-5 text-[#19726D] group-hover:rotate-45 transition-all duration-300" />
                  </div>
                  <h3 className="font-display text-2xl font-semibold text-[#0E4D4A] mb-1">
                    {t.sections.exploreIsland} {isl.name}
                  </h3>
                  <p className="text-xs font-medium text-[#1E2428] mb-2">{isl.regions}</p>
                  <p className="text-sm text-[#5A646B] mb-4">{isl.desc}</p>
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0E4D4A] group-hover:text-[#D95D39]">
                    {isl.name} {t.sections.viewIslandRentals}{" "}
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </span>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Featured & Approved Rentals */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-3xl font-semibold text-[#0E4D4A]">
              {t.sections.featuredTitle}
            </h2>
            <p className="text-sm text-[#5A646B] mt-1">{t.sections.featuredSub}</p>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0E4D4A] hover:text-[#D95D39]"
          >
            {t.sections.viewAll} <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-80 bg-white border border-[#E6DFD3] rounded-2xl animate-pulse"
              />
            ))}
          </div>
        ) : listings.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {listings.map((listing) => (
              <RentalCard key={listing.id} listing={listing} />
            ))}
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="bg-white border border-[#E6DFD3] rounded-2xl p-10 text-center"
          >
            <p className="font-display text-xl text-[#0E4D4A] mb-2">
              {t.sections.emptyFeaturedTitle}
            </p>
            <p className="text-sm text-[#5A646B] max-w-md mx-auto mb-5">
              {t.sections.emptyFeaturedBody}
            </p>
            <Link
              to="/register?role=provider"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0E4D4A] text-white text-sm font-semibold hover:bg-[#093634]"
            >
              {t.sections.ctaBtn}
            </Link>
          </motion.div>
        )}
      </section>

      {/* How RentZanzibar Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <h2 className="font-display text-3xl font-semibold text-[#0E4D4A] mb-8">
          {t.sections.howTitle}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {t.sections.howSteps.map((item, idx) => {
            const StepIcon = HOW_ICONS[idx] || Search;
            return (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.4, delay: idx * 0.08 }}
                whileHover={{ y: -4 }}
                className="bg-white border border-[#E6DFD3] rounded-2xl p-6"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="w-11 h-11 rounded-xl bg-[#E5F3F1] text-[#0E4D4A] flex items-center justify-center">
                    <StepIcon className="w-5 h-5" />
                  </div>
                  <span className="font-display text-3xl text-[#E2C290] font-semibold">
                    {item.step}
                  </span>
                </div>
                <h3 className="font-display text-lg font-semibold text-[#1E2428] mb-2">
                  {item.title}
                </h3>
                <p className="text-sm text-[#5A646B] leading-relaxed">{item.body}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Benefits & Provider CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="bg-white border border-[#E6DFD3] rounded-2xl p-8"
          >
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#D95D39] mb-3">
              <Users className="w-4 h-4" /> {t.sections.forCustomers}
            </div>
            <h3 className="font-display text-2xl font-semibold text-[#0E4D4A] mb-3">
              {t.sections.customersTitle}
            </h3>
            <ul className="space-y-2.5 text-sm text-[#5A646B]">
              {t.sections.customersPoints.map((point) => (
                <li key={point}>- {point}</li>
              ))}
            </ul>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.08 }}
            className="bg-[#0E4D4A] text-white rounded-2xl p-8"
          >
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#E2C290] mb-3">
              <Building2 className="w-4 h-4" /> {t.sections.forProviders}
            </div>
            <h3 className="font-display text-2xl font-semibold text-white mb-3">
              {t.sections.ctaTitle}
            </h3>
            <p className="text-sm text-[#D1E3E1] leading-relaxed mb-6">
              {t.sections.ctaSub}
            </p>
            <Link
              to="/register?role=provider"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#D95D39] text-white text-sm font-semibold hover:bg-[#BF4B2A] transition-colors"
            >
              {t.sections.ctaBtn} <ArrowRight className="w-4 h-4" />
            </Link>
          </motion.div>
        </div>
      </section>
    </PageTransition>
  );
}
