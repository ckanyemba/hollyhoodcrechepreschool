import { Baloo_2, Nunito } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { site } from "@/lib/site";

const display = Baloo_2({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--font-display" });
const body = Nunito({ subsets: ["latin"], variable: "--font-body" });

export const metadata = {
  title: { default: `${site.name} | Nursery & Pre-School in Johannesburg`, template: `%s | ${site.name}` },
  description: `${site.welcome} Registered ECD centre in Johannesburg CBD for babies, toddlers and pre-schoolers.`,
  icons: { icon: "/logo.jpeg" },
};

export const viewport = { themeColor: "#1f3f99" };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <Header />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
