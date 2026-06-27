"use client";
import React from "react"
import { useState, ChangeEvent, FormEvent, useEffect, useRef } from 'react';
import "./auth.css";
import { useRouter } from "next/navigation";
import { useAuth } from "../context/authContext";
import { validatePassword } from '@/utils/validationPassword';
import ReactMarkdown from "react-markdown";
import axios from "axios";

interface AuthFormData {
  username: string;
  display?: string;
  crypto?: string;
  password: string;
  password_confirmation?: string;
}

const AuthPage: React.FC = () => {
  const [view, setView] = useState<"login" | "signup">("login");
  const [formData, setFormData] = useState<AuthFormData>({
    username: '',
    display: '',
    crypto:"",
    password: '',
    password_confirmation: '',
  });
  const { user, login, register } = useAuth();
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [privacyAgreed, setPrivacyAgreed] = useState(false);
  const [termsAgreed, setTermsAgreed] = useState(false);
  const [privacyRead, setPrivacyRead] = useState(false);
  const [termsRead, setTermsRead] = useState(false);
  const privacyRef = useRef<HTMLDivElement>(null);
  const termsRef = useRef<HTMLDivElement>(null);
  const [privacyContent, setPrivacyContent] = useState("");
  const [termsContent, setTermsContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [noUsername,setNoUsername] = useState<boolean|null>(null);
  const [noDisplay,setNoDisplay] = useState<boolean|null>(null);

  useEffect(() => {
    const fetchContent = async () => {
      try {
        const privacyResponse = await fetch("/privacy.md");
        if (privacyResponse.ok) {
          const privacyText = await privacyResponse.text();
          setPrivacyContent(privacyText);
        } else {
          setPrivacyContent("Failed to load Privacy Policy. Please try again later.");
        }

        const termsResponse = await fetch("/terms.md");
        if (termsResponse.ok) {
          const termsText = await termsResponse.text();
          setTermsContent(termsText);
        } else {
          setTermsContent("Failed to load Terms of Service. Please try again later.");
        }
      } catch (error) {
        if (process.env.NODE_ENV !== "production") {
          console.error("Error fetching content:", error);
        }
        setPrivacyContent("Error loading Privacy Policy.");
        setTermsContent("Error loading Terms of Service.");
      }
    };
    if (isModalOpen) {
      fetchContent();
    }
  }, [isModalOpen]);

  // const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
  //   const { name, value } = e.target;
  //   if (name === "username") {
  //     const va = e.target.value;
  //     if (/^[a-zA-Z0-9]*$/.test(va)) {
  //       setFormData((prevData) => ({ ...prevData, [name]: va }))
  //     }
  //   } else {
  //     if (/^[a-zA-Z0-9_]*$/.test(value)) {
  //       setFormData((prevData) => ({ ...prevData, [name]: value }))
  //     }
  //   }
  // };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    if (name === "username") {
      const va = value.replace(/[^a-zA-Z0-9]/g, "");
      setFormData((prevData) => ({ ...prevData, [name]: va }));
      if (view === "signup" && va.length > 0) {
        checkUsername(va);
      } else {
        setNoUsername(null);
      }
    } else if (name === "display") {
      const va = value.replace(/[^a-zA-Z0-9_]/g, "");
      setFormData((prevData) => ({ ...prevData, [name]: va }));
      if (view === "signup" && va.length > 0) {
        checkDisplay(va);
      } else {
        setNoDisplay(null);
      }
    } else {
      if (/^[a-zA-Z0-9_]*$/.test(value)) {
        setFormData((prevData) => ({ ...prevData, [name]: value }));
      }
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (view === "signup") {
      if (noUsername === true && noDisplay===false) {
        setErrorMessage("Username is already taken.");
        return;
      }
      if (noDisplay === true && noUsername===false) {
        setErrorMessage("Display name is already taken.");
        return;
      }

      if (noDisplay === true && noUsername===true) {
        setErrorMessage("Display and username are already taken.");
        return;
      }
      if (!formData.username || !formData.display) {
        setErrorMessage("Username and Display name are required.");
        return;
      }
      if (formData.password !== formData.password_confirmation) {
        setErrorMessage("Passwords do not match");
        return;
      }
      if (!validatePassword(formData.password)) {
        setErrorMessage(
          'Password: at least 7 char, >1 upper- and >1 lower-case letter.');
        return;
      }
      setIsModalOpen(true);
    } else {
      try {
        await login(formData.username, formData.password);
        setLoading(true)
        router.push('/profile'); // Redirect to profile on success
      } catch (error) {
        setErrorMessage("Login failed. Check your credentials.");
      }
    }
  };

  const handleModalSubmit = async () => {
    if (!privacyRead || !termsRead) {
      setErrorMessage("You must read both Privacy Policy and Terms of Service.");
      return;
    }
    if (!privacyAgreed || !termsAgreed) {
      setErrorMessage("You must agree to both Privacy Policy and Terms of Service.");
      return;
    }
    try {
      if (formData.crypto!==""&&formData.crypto!.length>35) {
        await register(formData.username, formData.display!, formData.password, formData.crypto);
      } else {
        await register(formData.username, formData.display!, formData.password);
      }
      setIsModalOpen(false);
      setLoading(true)
      router.push("/security/question");
    } catch (error) {
      setErrorMessage("Registration failed. Try again.");
    }
  };

  const checkDisplay = async (forfor: string) => {
    try {
      const resp = await axios.get(`/api/auth/check/display`, {
        params: { display: forfor },
      });
      setNoDisplay(resp.data.existed)
    } catch (error) {
      setNoDisplay(false);
    }
  };

  const checkUsername = async (forfor: string) => {
    try {
      const resp = await axios.get(`/api/auth/check/username`, {
        params: { username: forfor }
      });
      setNoUsername(resp.data.existed)
    } catch (error) {
      setNoUsername(false);
    }
  };

  const handleNextSlide = () => {
    if (currentSlide < 1 && privacyRead && privacyAgreed) {
      setCurrentSlide(currentSlide + 1);
    } else {
      setErrorMessage("Please read and agree to the Privacy Policy before proceeding.");
    }
  };

  const handlePrevSlide = () => {
    if (currentSlide > 0) {
      setCurrentSlide(currentSlide - 1);
    }
  };

  useEffect(() => {
    if (!user || !user.loggedIn) return;

    if (view === "login") {
      router.push("/profile");
    } else if (view === "signup") {
      router.push("/security/question"); // align here
    }
  }, [user, view, router]);

  const handleScroll = (ref: React.RefObject<HTMLDivElement>, setRead: (value: boolean) => void) => {
    if (ref.current) {
      const { scrollTop, scrollHeight, clientHeight } = ref.current;
      if (scrollTop + clientHeight >= scrollHeight - 10) {
        setRead(true);
      }
    }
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
          ...
        </div>
      </div>
    );
  }

  return (
    <div className="creator-page">
      <header className="creator-header">
        <h1>Nocative</h1>
        <p>Come on and dive into a new experience</p>
      </header>

      <section className="creator-card">
        <div className="role-toggle">
          <p className={`rbtn ${view === "login" ? "active" : "inactive"}`}
            onClick={() => {
              setView("login");
              setNoUsername(null);
              setNoDisplay(null);
            }}>
            Login
          </p>
          <p className="ororor">/</p>
          <p
            className={`rbtn ${view === "signup" ? "active" : "inactive"}`}
            onClick={() => {
              setView("signup");
              setNoUsername(null);
              setNoDisplay(null);
            }}
          >
            Register
          </p>
        </div>
        {view==="signup"&&(
          <>
            <small>password require one capital, <br/>one lower, one digit, and more than 7 letters</small>
          </>
        )}
        <form className="checkin" onSubmit={handleSubmit}>
          {view === 'signup' && (
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                name="display"
                placeholder="Public Username"
                value={formData.display}
                onChange={handleChange}
                required
              />
              <span className="validity-check" style={{ position: 'absolute', right: '10px', top: '35%', transform: 'translateY(-50%)' }}>
                {noDisplay === null ? "" : noDisplay ? "❌" : "✅"}
              </span>
            </div>
          )}
          <div style={{ position: 'relative' }}>
            <input
              type="text"
              name="username"
              placeholder="Auth-Use Username"
              value={formData.username}
              onChange={handleChange}
              required={view === 'signup'}
            />
            {view === 'signup' && (
              <span className="validity-check" style={{ position: 'absolute', right: '10px', top: '35%', transform: 'translateY(-50%)' }}>
                {noUsername === null ? "" : noUsername ? "❌" : "✅"}
              </span>
            )}
          </div>
          <div>
            <input
              type="password"
              name="password"
              placeholder="Password"
              value={formData.password}
              onChange={handleChange}
              required
            />
          </div>
          {view === 'signup' && (
            <div>
              <input
                type="password"
                name="password_confirmation"
                placeholder="Confirm Password"
                value={formData.password_confirmation}
                onChange={handleChange}
                required={view === 'signup'}
              />
            </div>
          )}
          {/* {view === 'signup' && (
            <div>
              <input
                type="text"
                name="crypto"
                placeholder="An optional EVM Address"
                value={formData.crypto}
                onChange={handleChange}
              />
            </div>
          )} */}
          <button type="submit" disabled={view === 'signup' && (noUsername === true || noDisplay === true)}>{view === 'signup' ? 'Signup' : 'Login'}</button>
        </form>
        {view === "login" && <a href="/security/forgot-password" style={{ marginTop: "2rem", fontWeight: "bold", color: "purple" }}>forgot password?</a>}
        {errorMessage && (<p>{errorMessage}</p>)}
      </section>
      {isModalOpen && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            backgroundColor: "rgba(0, 0, 0, 0.5)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 1000,
          }}
        >
          <div
            style={{
              backgroundColor: "white",
              padding: "2rem",
              borderRadius: "8px",
              width: "90%",
              maxWidth: "600px",
              maxHeight: "80vh",
              overflowY: "auto",
              boxShadow: "0 4px 8px rgba(0, 0, 0, 0.2)",
              position: "relative",
            }}
          >
            <button
              onClick={() => setIsModalOpen(false)}
              style={{
                position: "absolute",
                top: "1rem",
                right: "1rem",
                background: "none",
                border: "none",
                fontSize: "1.5rem",
                cursor: "pointer",
                color: "#333",
              }}
            >
              &times;
            </button>

            {currentSlide === 0 && (
              <div>
                <h2 style={{ marginBottom: "1rem" }}>Privacy Policy</h2>
                <div
                  ref={privacyRef}
                  onScroll={() => handleScroll(privacyRef, setPrivacyRead)}
                  style={{
                    maxHeight: "500px",
                    overflowY: "auto",
                    border: "1px solid #ccc",
                    padding: "1rem",
                    marginBottom: "1rem",
                    lineHeight: "1.5",
                    textAlign: "start",
                    listStyleType: "none"
                  }}
                >
                  <ReactMarkdown>
                    {privacyContent || "Loading Privacy Policy..."}
                  </ReactMarkdown>
                </div>
                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    marginBottom: "1rem",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={privacyAgreed}
                    onChange={(e) => setPrivacyAgreed(e.target.checked)}
                    disabled={!privacyRead}
                    style={{ marginRight: "0.5rem" }}
                  />
                  I agree to the Privacy Policy
                </label>
              </div>
            )}

            {currentSlide === 1 && (
              <div>
                <h2 style={{ marginBottom: "1rem" }}>Terms of Service</h2>
                <div
                  ref={termsRef}
                  onScroll={() => handleScroll(termsRef, setTermsRead)}
                  style={{
                    maxHeight: "500px",
                    overflowY: "auto",
                    border: "1px solid #ccc",
                    padding: "1rem",
                    marginBottom: "1rem",
                    lineHeight: "1.5",
                    textAlign: "start",
                  }}
                >
                  <ReactMarkdown>
                    {termsContent || "Loading Privacy Policy..."}
                  </ReactMarkdown>
                </div>
                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    marginBottom: "1rem",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={termsAgreed}
                    onChange={(e) => setTermsAgreed(e.target.checked)}
                    disabled={!termsRead}
                    style={{ marginRight: "0.5rem" }}
                  />
                  I agree to the Terms of Service
                </label>
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "space-between", marginTop: "1rem" }}>
              <button
                onClick={handlePrevSlide}
                disabled={currentSlide === 0}
                style={{
                  padding: "0.5rem 1rem",
                  backgroundColor: currentSlide === 0 ? "#ccc" : "purple",
                  color: "white",
                  border: "none",
                  borderRadius: "4px",
                  cursor: currentSlide === 0 ? "not-allowed" : "pointer",
                }}
              >
                Previous
              </button>
              {currentSlide < 1 ? (
                <button
                  onClick={handleNextSlide}
                  style={{
                    padding: "0.5rem 1rem",
                    backgroundColor: "purple",
                    color: "white",
                    border: "none",
                    borderRadius: "4px",
                    cursor: "pointer",
                  }}
                >
                  Next
                </button>
              ) : (
                <button
                  onClick={handleModalSubmit}
                  disabled={!privacyAgreed || !termsAgreed}
                  style={{
                    padding: "0.5rem 1rem",
                    backgroundColor: privacyAgreed && termsAgreed ? "purple" : "#ccc",
                    color: "white",
                    border: "none",
                    borderRadius: "4px",
                    cursor: privacyAgreed && termsAgreed ? "pointer" : "not-allowed",
                  }}
                >
                  Agree and Register
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AuthPage;
