import type { Metadata } from "next";
import { Inter, Poppins } from "next/font/google";
import { Provedores } from "@/components/provedores";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const poppins = Poppins({
  subsets: ["latin"],
  weight: ["500", "600"],
  style: ["normal", "italic"],
  variable: "--font-poppins",
});

export const metadata: Metadata = {
  title: "FlowTCC",
  description: "O lugar onde o seu TCC flui.",
  // Sistema academico: nao aparece em buscadores
  robots: { index: false, follow: false },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" className={`${inter.variable} ${poppins.variable}`}>
      <body className="antialiased">
        <Provedores>{children}</Provedores>
      </body>
    </html>
  );
}
