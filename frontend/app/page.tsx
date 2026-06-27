"use client";
import Link from "next/link";
import "./home.css";
import React, { useState } from "react";
import dynamic from "next/dynamic";
import { useAuth } from "./context/authContext";
import { useEffect } from "react";

const ReactPlayer = dynamic(() => import("react-player"), { ssr: false });

export default function Home() {
  const { user, isAuthLoading } = useAuth();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (
      !isAuthLoading
    ) {
      setLoading(false);
    }
  }, [user, isAuthLoading]);

  if (loading) {
    return (
      <div
        style={{
          height: '100vh',
          width: '100vw',
          background: 'linear-gradient(135deg, #7c7c7cff 0%, #414141ff 100%)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          flexDirection: 'column',
          color: '#fff',
          fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
          userSelect: 'none',
        }}
      >
        <svg
          style={{ marginBottom: 24 }}
          width="80"
          height="80"
          viewBox="0 0 44 44"
          stroke="#fff"
        >
          <g fill="none" fillRule="evenodd" strokeWidth="4">
            <circle cx="22" cy="22" r="18" strokeOpacity="0.2" />
            <path d="M36 22c0-7.732-6.268-14-14-14">
              <animateTransform
                attributeName="transform"
                type="rotate"
                from="0 22 22"
                to="360 22 22"
                dur="1s"
                repeatCount="indefinite"
              />
            </path>
          </g>
        </svg>
        <div
          style={{
            fontSize: 18,
            letterSpacing: 1,
            fontWeight: 600,
            textShadow: '0 0 10px rgba(0,0,0,0.2)',
          }}
        >
          Loading, please wait...
        </div>
      </div>
    )
  }

  return (
    <main className="home-container">
      <p className="on">Nocative</p>
      <section className="hero-section">
        <div className="hero-content">
          <h1 className="hero-title">Feeling drives creation; Arts and Writing fuel the future.</h1>
          <small className="hero-titleunder">Join the platform where your voice becomes tangible over the world web.</small>
          <p className="hero-subtitle">
            Turn your creativity into a lifestyle inside this hub that backs you up.
          </p>
          <div className="hero-buttons">
            <button className="hero-button primary">
              <Link href={user ? "/fiction" : "/auth"}>
                Start Creating
              </Link>
            </button>
            <button className="hero-button secondary">
              <Link href="/why">
                Learn More
              </Link>
            </button>
          </div>
        </div>
      </section>

      {/* <section className="media-player-section">
        <ReactPlayer
          url="https://ipmedia.nocative.com/ddd.mp4"
          width="100%"
          height="100%"
          controls
          className="media-player"
        />
      </section> */}

      <section className="cta-section" style={user ? { display: "none" } : { display: "block" }}>
        <h2>Ready to Join?</h2>
        <button className="cta-button">
          <Link href="/auth">
            Sign Up Now
          </Link>
        </button>
      </section>
    </main>
  );
}
