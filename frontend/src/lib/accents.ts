/** Category accent colours, taken from the packaging. Safe to use on the server and the client. */
export const ACCENTS: Record<string, string> = {
  "sports-performance": "#ff5b1f",
  "mens-health": "#19c6ff",
  "womens-health": "#ff3d8b",
  "vitamins-essentials": "#ffc21a",
  "daily-wellness": "#7ee03a",
};

export function accentFor(slug?: string | null) {
  return (slug && ACCENTS[slug]) || "#ff5b1f";
}
