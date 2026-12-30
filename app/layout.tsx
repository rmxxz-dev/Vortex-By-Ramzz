import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VORTEX By ramzz",
  description: "Play. Trade. Create. Explore.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body>
        {children}
        <div className="site-watermark" aria-hidden="true">Website dibuat oleh ramzz</div>
      </body>
    </html>
  );
}