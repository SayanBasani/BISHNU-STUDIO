import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/context/ThemeContext";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import { ShopSettingsProvider } from "@/context/ShopSettingsContext";
import { getPublicShopSettingsSSR } from "@/lib/business";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getPublicShopSettingsSSR();
  const brand = settings.shopName || "Bishnu Studio";
  return {
    title: `${brand} - Shopping, Printing & Document Services`,
    description: `Professional PVC card printing (Aadhaar, PAN, DL), document printing, certificate lamination, photo studio printing, and stationery store in ${settings.state || "West Bengal"}.`,
    keywords: [
      "PVC card printing",
      "Aadhaar card print",
      "Document printing",
      "Photo printing",
      "Lamination",
      brand,
      "Stationery store",
    ],
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { settings: initialShopSettings, fromDatabase } = await getPublicShopSettingsSSR();

  return (
    <html lang="en" className="h-full" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var stored = localStorage.getItem('bishnu_theme');
                  var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                  if (stored === 'dark' || (!stored && prefersDark)) {
                    document.documentElement.classList.add('dark');
                    document.documentElement.style.colorScheme = 'dark';
                  } else {
                    document.documentElement.classList.remove('dark');
                    document.documentElement.style.colorScheme = 'light';
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body className="flex flex-col min-h-screen bg-gray-50 dark:bg-slate-950 text-gray-900 dark:text-gray-100 transition-colors">
        <ThemeProvider>
          <ShopSettingsProvider
            initialSettings={initialShopSettings}
            initialFromDatabase={fromDatabase}
          >
            <AuthProvider>
              <CartProvider>
                <Navbar />
                <main className="flex-1">{children}</main>
                <Footer />
              </CartProvider>
            </AuthProvider>
          </ShopSettingsProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
