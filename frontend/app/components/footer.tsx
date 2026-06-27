"use client";
import "./footer.css";
import Link from 'next/link';
import React from 'react';
import Image from "next/image";
import { Usetheme } from "../context/themeContext";

const currentYear = new Date().getFullYear();

const Footer = () => {
  const { theme } = Usetheme();
  return (
    <footer className="footer-container">
      <div className="footer-company">
        <div className="footer-terms">
          <Image src={theme==="dark"?"/images/nblack.png":"/images/logo.png"} alt="Logo" width={28}
              height={28} priority className="footer-logo" />
          <span className="footer-brand">Nocative</span>
          <Link href="/terms" className="footer-nav-link">Terms</Link>
          <Link href="/privacy" className="footer-nav-link">Privacy</Link>
        </div>

        <div className="footer-rights">© {currentYear} Nocative. All rights reserved.</div>
      </div>

      <div className="footer-nav-links">
        <Link href="/" className="footer-nav-link">Home</Link>
        <Link href="/fiction" className="footer-nav-link">Fiction</Link>
        <Link href="/why" className="footer-nav-link">Why</Link>
        <Link href="/about" className="footer-nav-link">About</Link>
      </div>
    </footer>
  );
};

export default Footer;

