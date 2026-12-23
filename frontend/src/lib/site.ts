export const site = {
  name: "Supremo Nutrition",
  shortName: "Supremo",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3200",
  description:
    "Clean, research-backed supplements from Supremo Nutrition — creatine, BCAAs, pre-workout, men's and women's health, vitamins and daily wellness. HACCP-certified, non-GMO. Free UK delivery over £40.",
  freeShippingThreshold: 4000, // pence — mirrors the Standard UK method; the API is the source of truth
};

export const nav = [
  { label: "Shop all", href: "/shop" },
  { label: "Performance", href: "/shop?category=sports-performance" },
  { label: "Men", href: "/shop?category=mens-health" },
  { label: "Women", href: "/shop?category=womens-health" },
  { label: "Essentials", href: "/shop?category=vitamins-essentials" },
  { label: "Wellness", href: "/shop?category=daily-wellness" },
  { label: "Journal", href: "/blog" },
  { label: "Offers", href: "/offers" },
];

export const policyLinks = [
  { label: "Shipping", href: "/pages/shipping-policy" },
  { label: "Returns & refunds", href: "/pages/returns-policy" },
  { label: "Privacy", href: "/pages/privacy-policy" },
  { label: "Terms", href: "/pages/terms" },
];

/** International offices (from the previous site's contact page). The UK head office comes from store settings. */
export const offices = [
  { key: "usa", country: "United States", city: "Florida", address: "12386 State Road 535 #302, FL 32836, USA", phone: "1-800-699-4917", image: "/pages/office-usa.webp" },
  { key: "uae", country: "United Arab Emirates", city: "Dubai", address: "8W Building, 5th Floor, DAFZ, Dubai", phone: "+971 4519 1600", image: "/pages/office-uae.webp" },
  { key: "india", country: "India", city: "Mumbai", address: "G Block, Plot C59, 11th Floor, Platina, BKC, Mumbai 400051", phone: "0177 263 3155", image: "/pages/office-india.webp" },
];

export const company = {
  legalName: "Zoiko Healthcare Inc.",
  tradingNote: "Supremo Nutrition is a trading name of Zoiko Healthcare Inc.",
};
