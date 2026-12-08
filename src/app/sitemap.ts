import type { MetadataRoute } from "next";
import { SITE } from "@/lib/brand";
export default function sitemap(): MetadataRoute.Sitemap { return [{ url: SITE, lastModified: new Date() }]; }
