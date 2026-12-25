import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "Padmaja Aqua | Feeds & Needs", description: "Quality aquaculture feeds, pond care and supplies. Order online from Padmaja Aqua Feeds & Needs.", metadataBase: new URL("https://padmaja-af.vercel.app") };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
