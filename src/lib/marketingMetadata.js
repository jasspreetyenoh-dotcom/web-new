export const SITE_URL = "https://www.yenoh.in";

export function pageMetadata(path, title, description) {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: "YENOH", title, description, url: path },
    twitter: { card: "summary", title, description },
  };
}
