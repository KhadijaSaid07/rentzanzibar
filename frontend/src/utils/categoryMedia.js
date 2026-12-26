export const CATEGORY_MEDIA = {
  "properties-and-spaces": {
    image: "/images/cat-properties.jpg",
    ctaLabel: {
      en: "View all Properties",
      sw: "Tazama Nyumba Zote",
      ar: "عرض جميع العقارات",
    },
    tagline: {
      en: "Houses, Villas, Apartments, Rooms, Offices & Shops",
      sw: "Nyumba, Vila, Vyumba, Ofisi na Maduka",
      ar: "منازل، فلل، شقق، غرف، مكاتب ومتاجر",
    },
  },
  vehicles: {
    image: "/images/cat-vehicles.jpg",
    ctaLabel: {
      en: "View all Vehicles",
      sw: "Tazama Magari Yote",
      ar: "عرض جميع المركبات",
    },
    tagline: {
      en: "Cars, SUVs, Motorcycles, Vans & Pickups",
      sw: "Magari, Pikipiki, Mabasi na Pickups",
      ar: "سيارات، دراجات، حافلات وشاحنات صغيرة",
    },
  },
  "construction-equipment-and-tools": {
    image: "/images/cat-construction.jpg",
    ctaLabel: {
      en: "View all Equipment",
      sw: "Tazama Vifaa Vyote",
      ar: "عرض جميع المعدات",
    },
    tagline: {
      en: "Generators, Mixers, Excavators & Tools",
      sw: "Jenereta, Mashine za Zege na Vifaa",
      ar: "مولدات، خلاطات خرسانة ومعدات بناء",
    },
  },
  "events-and-entertainment": {
    image: "/images/cat-events.jpg",
    ctaLabel: {
      en: "View all Event Gear",
      sw: "Tazama Vifaa vya Sherehe",
      ar: "عرض تجهيزات المناسبات",
    },
    tagline: {
      en: "Tents, Chairs, Tables, Sound & Lighting",
      sw: "Mahema, Viti, Meza, Sauti na Taa",
      ar: "خيام، كراسي، طاولات، صوتيات وإضاءة",
    },
  },
  "bridal-attire-wedding-decor": {
    image: "/images/cat-bridal.jpg",
    ctaLabel: {
      en: "View all Bridal & Decor",
      sw: "Tazama Mavazi ya Harusi",
      ar: "عرض أزياء وتجهيزات الزفاف",
    },
    tagline: {
      en: "Wedding Dresses, Bridal Styling (Wapambaji) & Wedding Decor (Kupamba)",
      sw: "Gauni za Harusi, Wapambaji, Kupamba Ukumbi, Kanzu na Suti",
      ar: "فساتين الزفاف، تنسيق العرائس وتزيين حفلات الزفاف والبدل",
    },
  },
  "other-rentable-assets": {
    image: "/images/cat-other.jpg",
    ctaLabel: {
      en: "View all Other Assets",
      sw: "Tazama Mali Nyingine",
      ar: "عرض الأصول الأخرى",
    },
    tagline: {
      en: "Cameras, Laptops, Projectors & Office Gear",
      sw: "Kamera, Kompyuta, Projekta na Samani",
      ar: "كاميرات، حواسيب، بروجكتر وأثاث مكتبي",
    },
  },
};

// Dynamic asset-type specific backgrounds when exploring specific sub-types
export const ASSET_TYPE_MEDIA = {
  house: "/images/cat-properties.jpg",
  villa: "/images/hero-zanzibar.jpg",
  apartment: "/images/cat-properties.jpg",
  room: "/images/cat-properties.jpg",
  "guest-house": "/images/hero-zanzibar.jpg",
  office: "/images/type-office.jpg",
  shop: "/images/type-office.jpg",
  warehouse: "/images/cat-construction.jpg",
  car: "/images/cat-vehicles.jpg",
  motorcycle: "/images/cat-vehicles.jpg",
  van: "/images/cat-vehicles.jpg",
  bus: "/images/cat-vehicles.jpg",
  pickup: "/images/cat-vehicles.jpg",
  generator: "/images/cat-construction.jpg",
  excavator: "/images/cat-construction.jpg",
  "concrete-mixer": "/images/cat-construction.jpg",
  tent: "/images/cat-events.jpg",
  chairs: "/images/cat-events.jpg",
  tables: "/images/cat-events.jpg",
  "sound-system": "/images/cat-events.jpg",
  "wedding-dress": "/images/cat-bridal.jpg",
  "bridal-gown": "/images/cat-bridal.jpg",
  "bridal-makeup-styling-wapambaji": "/images/cat-bridal.jpg",
  "wedding-decoration-kupamba": "/images/cat-bridal.jpg",
  "traditional-wedding-attire": "/images/cat-bridal.jpg",
  "groom-suit": "/images/cat-bridal.jpg",
  "wedding-stage-decoration": "/images/cat-bridal.jpg",
  "bridal-accessories": "/images/cat-bridal.jpg",
  camera: "/images/cat-other.jpg",
  laptop: "/images/cat-other.jpg",
  projector: "/images/cat-other.jpg",
  "office-furniture": "/images/type-office.jpg",
};

export function getCategoryMedia(slug, lang = "en") {
  const entry = CATEGORY_MEDIA[slug];
  if (!entry) {
    return {
      image: "/images/hero-zanzibar.jpg",
      ctaLabel: lang === "sw" ? "Tazama Zote" : lang === "ar" ? "عرض الكل" : "View all Listings",
      tagline: "RentZanzibar",
    };
  }
  return {
    image: entry.image,
    ctaLabel: entry.ctaLabel[lang] || entry.ctaLabel.en,
    tagline: entry.tagline[lang] || entry.tagline.en,
  };
}

export function getDynamicBannerImage(categorySlug, assetTypeSlug) {
  if (assetTypeSlug && ASSET_TYPE_MEDIA[assetTypeSlug]) {
    return ASSET_TYPE_MEDIA[assetTypeSlug];
  }
  if (categorySlug && CATEGORY_MEDIA[categorySlug]) {
    return CATEGORY_MEDIA[categorySlug].image;
  }
  return "/images/hero-zanzibar.jpg";
}
