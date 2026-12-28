import type { Metadata } from "next";
import { CartProvider } from "@/lib/cart-store";
import { AppProviders } from "@/components/auth/auth-provider-shell";
import "./globals.css";
export const metadata: Metadata = {
  title: { default: "Northstar Store", template: "%s | Northstar Store" },
  description: "A modern shopping experience powered by our ecommerce platform.",
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><AppProviders><CartProvider>{children}</CartProvider></AppProviders></body></html>;
}
