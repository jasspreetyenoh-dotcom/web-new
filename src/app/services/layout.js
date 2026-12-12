import { pageMetadata } from "@/lib/marketingMetadata";

export const metadata = pageMetadata(
  "/services",
  "Creative, Advertising & Website Services | YENOH",
  "Explore YENOH's content and video production, performance advertising, branding, website development and app design services.",
);

export default function ServicesLayout({ children }) {
  return children;
}
