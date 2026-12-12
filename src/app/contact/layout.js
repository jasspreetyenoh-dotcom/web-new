import { pageMetadata } from "@/lib/marketingMetadata";

export const metadata = pageMetadata(
  "/contact",
  "Contact YENOH | Start a Project",
  "Tell YENOH about your website, brand or campaign. Contact our creative studio at grow@yenoh.in or send a project enquiry.",
);

export default function ContactLayout({ children }) {
  return children;
}
