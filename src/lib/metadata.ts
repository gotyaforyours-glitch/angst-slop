import type { Metadata } from "next";

const SITE_NAME = "sorecandy";
const DEFAULT_DESCRIPTION =
  "pen against paper. words on the screen. digital footprints of a wandering mind. A home for melancholic light novels, fractured romance, and stories that taste like salt air, old wounds, and sweetness sharp enough to hurt.";
const DEFAULT_SITE_URL = "https://sorecandy.pattysunfish.cc";
const DEFAULT_OG_IMAGE = "/opengraph-image";

type PublicMetadataOptions = {
  title?: string;
  description?: string;
  path: string;
  image?: string;
  imageAlt?: string;
  noIndex?: boolean;
};

export function siteOrigin() {
  const value = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!value || value.includes("your-site-origin")) {
    return DEFAULT_SITE_URL;
  }
  return value.replace(/\/$/, "");
}

export function absoluteUrl(pathOrUrl: string) {
  if (/^https?:\/\//.test(pathOrUrl)) {
    return pathOrUrl;
  }
  const path = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
  return `${siteOrigin()}${path}`;
}

export function publicMetadata({
  title,
  description = DEFAULT_DESCRIPTION,
  path,
  image,
  imageAlt,
  noIndex = false,
}: PublicMetadataOptions): Metadata {
  const imageUrl = absoluteUrl(image ?? DEFAULT_OG_IMAGE);
  const resolvedTitle = title ?? SITE_NAME;
  const pageTitle =
    resolvedTitle === SITE_NAME ? { absolute: SITE_NAME } : resolvedTitle;
  const url = absoluteUrl(path);

  return {
    title: pageTitle,
    description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title: resolvedTitle,
      description,
      url,
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: imageAlt ?? resolvedTitle,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: resolvedTitle,
      description,
      images: [imageUrl],
    },
    robots: noIndex ? { index: false, follow: false } : undefined,
  };
}

export function missingPublicMetadata(title: string): Metadata {
  return publicMetadata({
    title,
    path: "/",
    description: "This archive page is unavailable.",
    noIndex: true,
  });
}

export function metadataExcerpt(text: string, maxLength = 155) {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (normalized.length <= maxLength) {
    return normalized;
  }
  return `${normalized.slice(0, maxLength - 3).trimEnd()}...`;
}
