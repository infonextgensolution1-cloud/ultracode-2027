import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./tw.css";
import "./admin-theme.css";
// Approved design direction (Option A, "Workshop Depth"); see DESIGN.md.
import "./workshop-depth.css";
import localFont from "next/font/local";
import { site } from "@/lib/office-site";
const bodyFont=localFont({src:"../../public/fonts/inter-latin-variable.woff2",weight:"100 900",variable:"--font-body",display:"swap"});
const displayFont=localFont({src:[{path:"../../public/fonts/barlow-condensed-700-normal.woff2",weight:"700"},{path:"../../public/fonts/barlow-condensed-800-normal.woff2",weight:"800"},{path:"../../public/fonts/barlow-condensed-900-normal.woff2",weight:"900"}],variable:"--ngx-display",display:"swap"});
export const metadata:Metadata = {title:{default:"NextGen Solar | One Call. All Solutions.",template:"%s | NextGen Solar"},description:"Solar panel cleaning and property maintenance across Strand, Gordon's Bay, Somerset West and surrounding Western Cape areas.",metadataBase:new URL(site.url),robots:{index:site.indexable,follow:site.indexable}};
export const viewport:Viewport = {width:"device-width",initialScale:1,themeColor:"#0A0A0A"};
export default function RootLayout({children}:{children:React.ReactNode}) {return <html lang="en-ZA" className={`${bodyFont.variable} ${displayFont.variable}`}><body>{children}</body></html>;}
