import type { Metadata } from "next";
import { Inter, Outfit } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
  weight: ['300', '400', '500', '600', '700', '800'],
})

const outfit = Outfit({
  subsets: ['latin'],
  variable: '--font-outfit',
  display: 'swap',
  weight: ['400', '500', '600', '700', '800', '900'],
})

export const metadata: Metadata = {
  title: "Chemistry World | +2 Chemistry Education in Nepal",
  description: "Dedicated Chemistry teacher providing comprehensive Class 11 and Class 12 Chemistry notes, study materials, and resources for +2 students in Nepal.",
  keywords: "chemistry, +2, class 11, class 12, Nepal, NEB, notes, study materials",
  openGraph: {
    title: "Chemistry World | +2 Chemistry Education",
    description: "Your gateway to mastering Chemistry - Class 11 & 12 study materials and notes.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${outfit.variable}`}>
      <body>
        {children}
      </body>
    </html>
  );
}
