import { Baloo_2, Nunito } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { SiteProvider } from "@/components/SiteProvider";
import { getSiteContent } from "@/lib/siteContent.server";

const display = Baloo_2({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--font-display" });
const body = Nunito({ subsets: ["latin"], variable: "--font-body" });

export async function generateMetadata() {
  const { site } = await getSiteContent();
  return {
    title: { default: `${site.name} | Nursery & Pre-School in Johannesburg`, template: `%s | ${site.name}` },
    description: `${site.welcome} Registered ECD centre in Johannesburg CBD for babies, toddlers and pre-schoolers.`,
    icons: { icon: "/logo.jpeg" },
  };
}

export const viewport = { themeColor: "#1f3f99" };

export default async function RootLayout({ children }) {
  const content = await getSiteContent();
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <SiteProvider value={content}>
          <Header />
          <main>{children}</main>
          <Footer />
        </SiteProvider>
      </body>
    </html>
  );
}
