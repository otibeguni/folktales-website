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
    label: t("header.navVintageIllustrations"),
    href: localizePath("/vintage-illustrations"),
  },
  {
    label: t("header.navBooks"),
    href: localizePath("/books"),
  },
  {
    label: t("header.navSourceTexts"),
    href: localizePath("/source-texts"),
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
    (href === "/resources" && (currentPath === "/experiences" || currentPath.startsWith("/experiences/")));
}
