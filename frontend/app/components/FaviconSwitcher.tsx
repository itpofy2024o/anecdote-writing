// components/FaviconSwitcher.tsx
'use client';
import { useEffect } from "react";
import Head from "next/head";
import { Usetheme } from "../context/themeContext";

export default function FaviconSwitcher() {
  const {theme} = Usetheme();
  useEffect(() => {
    const setFavicon = () => {
      const link =
        document.querySelector("link[rel~='icon']") ||
        document.createElement("link");
      link.setAttribute("rel", "icon");
      link.setAttribute("href", theme==="dark" ? "/images/favicon-b.ico" : "/images/favicon.ico");
      document.head.appendChild(link);
    };

    setFavicon();

    const matcher = window.matchMedia("(prefers-color-scheme: dark)");
    matcher.addEventListener("change", setFavicon);

    return () => matcher.removeEventListener("change", setFavicon);
  }, [theme]);

  return <Head>{null}</Head>;
}
