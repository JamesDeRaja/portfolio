/** Search and link-preview copy shared by every page. */
export const siteUrl = "https://jamesderaja.com";
export const personId = `${siteUrl}/#person`;
export const defaultShareImage = "/og-image.png?v=5";

/** Search result titles for the collection pages, by category slug. */
export const categoryTitles: Record<string, string> = {
  zoho: "Zoho & Enterprise Systems Engineering | James De Raja",
  games: "Browser & Mobile Games | James De Raja",
  "game-labs": "Unity & XR Performance Experiments | James De Raja",
  projects: "Browser Tools, Apps & Experiments | James De Raja",
  college: "College Projects & Early Games | James De Raja",
};

/** Social networks can't show SVG previews, so those pages use the site card. */
export function shareImage(src?: string): string {
  return src && !src.endsWith(".svg") ? src : defaultShareImage;
}

export function breadcrumbs(trail: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [{ name: "Home", path: "/" }, ...trail].map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: new URL(item.path, siteUrl).href,
    })),
  };
}
