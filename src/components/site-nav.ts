import { localizePath, t } from "@/utils/site-text";

export interface SiteNavLink {
  label: string;
  href: string;
}

export interface SiteNavItem {
  label: string;
  href: string;
}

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
    label: t("header.navResources"),
    href: "/resources",
  },
  {
    label: t("header.navMazarTraditions"),
    href: localizePath("/mazar-traditions"),
  },
  {
    label: t("header.navExperiences"),
    href: localizePath("/experiences"),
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
    label: t("header.navTopics"),
    href: localizePath("/topics"),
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

  return currentPath === href || currentPath.startsWith(`${href}/`);
}
