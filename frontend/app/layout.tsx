import type { Metadata } from "next";
import "./globals.css";
import NavBar from "./components/navbar";
import ThemeProviderWrapper from "./context/themeWrapper";
import { AuthProvider } from "./context/authContext";
import Footer from "./components/footer";
import FaviconSwitcher from "./components/FaviconSwitcher";

export const metadata: Metadata = {
  title: "Nocative",
  description: "An Analog Of Your Deviation",
  icons: {
    icon: "/images/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <AuthProvider>
          <ThemeProviderWrapper>
            <FaviconSwitcher />
            <NavBar />
            {children}
            <Footer />
          </ThemeProviderWrapper>
        </AuthProvider>
      </body>
    </html>
  );
}
