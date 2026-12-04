import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./tw.css";
import { site } from "@/lib/office-site";
export const metadata:Metadata = {title:{default:"NextGen Solar | One Call. All Solutions.",template:"%s | NextGen Solar"},description:"Solar panel cleaning and property maintenance across Strand, Gordon's Bay, Somerset West and surrounding Western Cape areas.",metadataBase:new URL(site.url),robots:{index:site.indexable,follow:site.indexable}};
export const viewport:Viewport = {width:"device-width",initialScale:1,themeColor:"#0A0A0A"};
export default function RootLayout({children}:{children:React.ReactNode}) {return <html lang="en-ZA"><body>{children}</body></html>;}
