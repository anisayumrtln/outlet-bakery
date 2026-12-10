import type { Metadata } from "next";
import { Cormorant_Garamond, Poppins } from "next/font/google";
import { Toast } from "@/components/shared/Toast";
import { BakeryProvider } from "@/context/BakeryContext";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-cormorant",
});

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-poppins",
});

export const metadata: Metadata = {
  title: "Outlet Bakery",
  description:
    "Roti hangat, pesan tanpa antre. Layanan pemesanan online, kasir digital, dan pantauan stok Outlet Bakery.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${cormorant.variable} ${poppins.variable}`}
    >
      <body suppressHydrationWarning className="min-h-screen flex flex-col">
        <BakeryProvider>
          {children}
          <Toast />
        </BakeryProvider>
      </body>
    </html>
  );
}
