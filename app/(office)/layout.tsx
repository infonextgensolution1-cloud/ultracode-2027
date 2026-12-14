import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./tw.css";
import "./admin-theme.css";
// Approved design direction (Option A, "Workshop Depth"); see DESIGN.md.
import "./workshop-depth.css";
import { Barlow_Condensed, Inter } from "next/font/google";
import { site } from "@/lib/office-site";
const bodyFont=Inter({subsets:["latin"],variable:"--font-body",display:"swap"});
const displayFont=Barlow_Condensed({subsets:["latin"],weight:["700","800","900"],variable:"--ngx-display",display:"swap"});
export const metadata:Metadata = {title:{default:"NextGen Solar | One Call. All Solutions.",template:"%s | NextGen Solar"},description:"Solar panel cleaning and property maintenance across Strand, Gordon's Bay, Somerset West and surrounding Western Cape areas.",metadataBase:new URL(site.url),robots:{index:site.indexable,follow:site.indexable}};
export const viewport:Viewport = {width:"device-width",initialScale:1,themeColor:"#0A0A0A"};
export default function RootLayout({children}:{children:React.ReactNode}) {return <html lang="en-ZA" className={`${bodyFont.variable} ${displayFont.variable}`}><body>{children}</body></html>;}
