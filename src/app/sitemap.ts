import type { MetadataRoute } from "next";
import { businessConfig } from "@/data/business";
import { getCategorySlug, productCategories, products } from "@/data/products";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = businessConfig.siteUrl.replace(/\/$/, "");
  if (!baseUrl) return [];
  const now = new Date();

  const staticRoutes = [
    "",
    "/about",
    "/services",
    "/products",
    "/offers",
    "/contact",
    "/privacy-policy",
    "/terms",
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: now,
    changeFrequency: (route === "" ? "weekly" : "monthly") as "weekly" | "monthly",
    priority: route === "" ? 1 : route === "/products" || route === "/services" ? 0.9 : 0.7,
  }));

  const categoryRoutes = productCategories.map((category) => ({
    url: `${baseUrl}/products/category/${getCategorySlug(category)}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.85,
  }));

  const productRoutes = products.map((product) => ({
    url: `${baseUrl}/products/${product.slug}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  return [...staticRoutes, ...categoryRoutes, ...productRoutes];
}
