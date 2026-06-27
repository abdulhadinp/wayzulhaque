import type { Metadata } from "next";
import "./globals.css";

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
    <html lang="en">
      <body>
        {children}
      </body>
    </html>
  );
}
