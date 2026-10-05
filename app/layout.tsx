import type { Metadata } from "next";
import "./globals.css";
import "./concept-map.css";
export const metadata: Metadata = {title:"Thesis Radar",description:"Evidence map for investment research",icons:{icon:"/favicon.svg"}};
export default function RootLayout({children}:{children:React.ReactNode}) {return <html lang="en"><body>{children}</body></html>}
