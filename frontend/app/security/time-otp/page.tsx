"use client";
import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/app/context/authContext";
import "./totp.css";
import axios from "axios";

const TOTPChoicePage: React.FC = () => {
  const { user, isAuthLoading } = useAuth();
  const router = useRouter();
  const [error, setErrorMessage] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user && !isAuthLoading) {
      router.push("/auth");
    }
  }, [router, user, isAuthLoading]);

  useEffect(() => {
    const checkTotpStatus = async () => {
      setLoading(true);
      try {
        const response = await axios.get("/api/auth/totp/status");

        if (response.data.totpEnabled) {
          setMsg(`Totp is already enabled`)
          setTimeout(() => router.push("/profile"), 2000);
        }
      } catch (error: any) {
        setErrorMessage(error.response?.data?.error || "Failed to load TOTP status");
      } finally {
        setLoading(false);
      }
    };
    checkTotpStatus();
  }, [user]);

  const handleNo = async () => {
    const confirmed = window.confirm(
      "Sure you want skip TOTP setup? Without totp, no way to reset password when logged out."
    );
    if (confirmed) {
      const resp = await axios.post(`/api/auth/madeMember/free`, { headers: { "Content-Type": "application/json" } });
      if (resp.status===200) {
        if (resp.data.subId) {
          router.push("/profile");
        }
      }
    }
  };

  const handleYes = () => {
    router.push("/security/time-otp/setup");
  };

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
    );
  }

  if (msg !== "") {
    return (
      <div style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        padding: "1rem",
        fontSize: "1.2rem",
        color: "#333",
        height: "90vh"
      }}>
        {msg}
      </div>
    );
  }

  if (error) {
    return (
      <div style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        padding: "1rem",
        fontSize: "1.2rem",
        color: "#333",
        height: "90vh"
      }}>
        {error}
      </div>
    );
  }

  return (
    <div className="totp-choice-page">
      <header className="totp-choice-header">
        <h1>TOTP Setup</h1>
        <p>Would you like to set up Time-based One-Time Password (TOTP) for added security?</p>
      </header>
      <section className="totp-choice-buttons">
        <button onClick={handleYes}>Yes, set up TOTP</button>
        <button onClick={handleNo}>No, to Profile</button>
      </section>
    </div>
  );
};

export default TOTPChoicePage;