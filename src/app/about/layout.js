import { pageMetadata } from "@/lib/marketingMetadata";

export const metadata = pageMetadata(
  "/about",
  "About YENOH | Independent Creative Studio in Amritsar",
  "Meet the YENOH team and see how our Amritsar creative studio approaches brand strategy, campaigns and digital products.",
);

export default function AboutLayout({ children }) {
  return children;
}
