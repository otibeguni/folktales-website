import { localizePath, t } from "@/utils/site-text";

export interface SiteNavLink {
  label: string;
  href: string;
}

export interface SiteNavItem {
  label: string;
  href: string;
}

export const FOLKLORE_ENCYCLOPEDIA_PATH = "/folklore-encyclopedia";

export const LIBRARY_PATH = "/library";
export const LIBRARY_DESCRIPTION = "Books, source texts, and vintage illustrations";

export const librarySections = [
  {
    href: "/books",
    title: "Book Catalogue",
    description: "Browse folklore books, including digitised editions and collections.",
    art: "books",
    color: "blue",
  },
  {
    href: "/source-texts",
    title: "Source Texts",
    description: "Read original texts and translations behind the folklore.",
    art: "source-texts",
    color: "yellow",
  },
  {
    href: "/vintage-illustrations",
    title: "Vintage Illustrations",
    description: "Explore historic artwork from the archive.",
    art: "illustrations",
    color: "purple",
  },
] as const;

export const siteNav: SiteNavItem[] = [
  {
    label: t("header.navHome"),
    href: localizePath("/"),
  },
  {
    label: t("header.navStories"),
    href: localizePath("/stories"),
  },
  {
    label: "Mythical Creatures",
    href: "/mythical-creatures",
  },
  {
    label: t("pages.topics.pageTitle"),
    href: localizePath(FOLKLORE_ENCYCLOPEDIA_PATH),
  },
  {
    label: t("header.navResources"),
    href: "/resources",
  },
  {
    label: t("header.navLibrary"),
    href: localizePath(LIBRARY_PATH),
  },
  {
    label: t("header.navPublish"),
    href: localizePath("/publications"),
  },
  {
    label: t("header.navAbout"),
    href: localizePath("/about"),
  },
];

export function isCurrentNavPath(currentPath: string, href?: string | null) {
  if (!href || !href.startsWith("/")) {
    return false;
  }

  if (href === "/") {
    return currentPath === "/";
  }

  return currentPath === href || currentPath.startsWith(`${href}/`) ||
    (href === FOLKLORE_ENCYCLOPEDIA_PATH && currentPath.startsWith("/topics/")) ||
    (href === "/resources" && (currentPath === "/experiences" || currentPath.startsWith("/experiences/"))) ||
    (href === LIBRARY_PATH && librarySections.some((section) => isCurrentNavPath(currentPath, section.href)));
}
