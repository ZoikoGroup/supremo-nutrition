import type { NextConfig } from "next";
import legacyBlogSlugs from "./legacy-blog-slugs.json";

const api = new URL(process.env.API_URL ?? "http://127.0.0.1:8010");

const nextConfig: NextConfig = {
  output: "standalone",
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    formats: ["image/avif", "image/webp"],
    // admin-uploaded images are served by the API
    remotePatterns: [
      {
        protocol: api.protocol.replace(":", "") as "http" | "https",
        hostname: api.hostname,
        port: api.port,
        pathname: "/uploads/**",
      },
    ],
    dangerouslyAllowLocalIP: process.env.NODE_ENV !== "production",
  },
  async redirects() {
    // old WooCommerce addresses still indexed by search engines
    return [
      { source: "/product/ultimate-bcaa-powder-watermelon", destination: "/product/ultimate-bcaa-powder", permanent: true },
      { source: "/my-account", destination: "/account", permanent: true },
      { source: "/my-account/:path*", destination: "/account", permanent: true },
      { source: "/refund-policy", destination: "/pages/returns-policy", permanent: true },
      { source: "/shipping-policy", destination: "/pages/shipping-policy", permanent: true },
      { source: "/privacy-policy", destination: "/pages/privacy-policy", permanent: true },
      { source: "/terms-of-service", destination: "/pages/terms", permanent: true },
      { source: "/pages/about", destination: "/about", permanent: true },
      { source: "/product-category/:slug*", destination: "/shop", permanent: true },
      { source: "/contact-us", destination: "/contact", permanent: true },
      { source: "/blogs", destination: "/blog", permanent: true },
      { source: "/blogs/:path*", destination: "/blog", permanent: true },
      // articles lived at the site root on the old WordPress site
      ...legacyBlogSlugs.map((slug) => ({ source: `/${slug}`, destination: `/blog/${slug}`, permanent: true })),
    ];
  },
  experimental: {
    serverActions: { bodySizeLimit: "26mb" }, // admin image uploads and Word/PDF blog imports
    proxyClientMaxBodySize: "26mb", // the admin proxy must let the same uploads through
  },
};

export default nextConfig;
