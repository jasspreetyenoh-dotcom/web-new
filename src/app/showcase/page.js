import ShowcaseContent from "./ShowcaseContent";

const title = "Creative Work Showcase | YENOH";
const description = "Explore YENOH's collection of client websites, video productions, and campaign artwork, with filters by industry and format.";

export const metadata = {
  title,
  description,
  alternates: { canonical: "/showcase" },
  openGraph: { title, description, url: "/showcase" },
};

export default async function ShowcasePage({ searchParams }) {
  // Render the selected category on the server as well as on client navigation.
  await searchParams;
  return <ShowcaseContent />;
}
