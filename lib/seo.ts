import type { Metadata } from "next";
import type { RunEvent } from "./events";
import { site, author } from "@/content/site";
import { getPhoto } from "@/content/photos";

type MetaInput = {
  title?: string;
  description?: string;
  path: string;
  /** 写真ID */
  photo?: string;
  noindex?: boolean;
  type?: "website" | "article";
  publishedAt?: string;
  updatedAt?: string;
  /** ページごとの共有画像（opengraph-image.tsx）を使うときは true。既定の画像を指定しない */
  ownImage?: boolean;
};

export const absUrl = (p: string) => `${site.url}${p.startsWith("/") ? p : `/${p}`}`;

export function buildMetadata(m: MetaInput): Metadata {
  const title = m.title ? `${m.title}｜${site.name}` : `${site.name}｜${site.tagline}`;
  const description = m.description ?? site.description;
  const photo = getPhoto(m.photo);
  const images = photo
    ? [{ url: photo.src, width: photo.width, height: photo.height, alt: photo.alt }]
    : [{ url: "/og-default.jpg", width: 1200, height: 630, alt: site.name }];
  const robots = m.noindex || !site.indexable ? { index: false, follow: true } : undefined;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: m.path },
    robots,
    openGraph: {
      type: m.type ?? "website",
      siteName: site.name,
      locale: site.locale,
      url: m.path,
      title: m.title ?? site.name,
      description,
      ...(m.ownImage ? {} : { images }),
      ...(m.type === "article" ? { publishedTime: m.publishedAt, modifiedTime: m.updatedAt } : {}),
    },
    twitter: { card: "summary_large_image", title: m.title ?? site.name, description, ...(m.ownImage ? {} : { images: images.map((i) => i.url) }) },
  };
}

const publisher = {
  "@type": "Organization",
  name: site.name,
  url: site.url,
  logo: { "@type": "ImageObject", url: absUrl("/icon.png") },
};

const personOrOrg = () =>
  author.displayName
    ? { "@type": "Person", name: author.displayName, url: absUrl("/about") }
    : { "@type": "Organization", name: site.name, url: absUrl("/about") };

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: site.name,
    alternateName: site.nameJa,
    url: site.url,
    description: site.description,
    inLanguage: "ja-JP",
    publisher,
  };
}

export function articleJsonLd(a: {
  title: string;
  description: string;
  path: string;
  publishedAt: string;
  updatedAt: string;
  photo?: string;
}) {
  const photo = getPhoto(a.photo);
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: a.title,
    description: a.description,
    mainEntityOfPage: absUrl(a.path),
    datePublished: a.publishedAt,
    dateModified: a.updatedAt,
    inLanguage: "ja-JP",
    author: personOrOrg(),
    publisher,
    ...(photo ? { image: [absUrl(photo.src)] } : {}),
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: absUrl(it.path),
    })),
  };
}

export function placeJsonLd(c: { name: string; description: string; path: string; photo?: string }) {
  const photo = getPhoto(c.photo);
  return {
    "@context": "https://schema.org",
    "@type": "Place",
    name: c.name,
    description: c.description,
    url: absUrl(c.path),
    address: { "@type": "PostalAddress", addressRegion: "広島県", addressCountry: "JP" },
    ...(photo ? { photo: absUrl(photo.src) } : {}),
  };
}

/** 走る暦の大会（公式ページで確かめた項目だけ） */
export function eventJsonLd(e: RunEvent) {
  return {
    "@context": "https://schema.org",
    "@type": "SportsEvent",
    name: e.name,
    startDate: e.start,
    endDate: e.end ?? e.start,
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    eventStatus: "https://schema.org/EventScheduled",
    url: e.url,
    location: {
      "@type": "Place",
      name: e.place,
      address: { "@type": "PostalAddress", addressLocality: e.city, addressRegion: "広島県", addressCountry: "JP" },
    },
  };
}
