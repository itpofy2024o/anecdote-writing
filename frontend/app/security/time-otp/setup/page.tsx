"use client";
import React, { useState, useEffect, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/app/context/authContext";
import axios from "axios";
import "./ts.css";

const AuthenticatorPage: React.FC = () => {
  const { user, isAuthLoading } = useAuth();
  const router = useRouter();
  const [totpSecret, setTotpSecret] = useState<string>("");
  const [totpCode, setTotpCode] = useState<string>("");
  const [qrCodeUrl, setQrCodeUrl] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isTotpEnabled, setIsTotpEnabled] = useState(false);
  const [action, setAction] = useState<"remove" | "replace" | null>(null);
  const [currentCode, setCurrentCode] = useState<string>("");

  useEffect(() => {
    if (!user && !isAuthLoading) {
      router.push("/auth")
    }
    const checkTotpStatus = async () => {
      try {
        const response = await axios.get("/api/auth/totp/status");
        setIsTotpEnabled(response.data.totpEnabled);
        if (!response.data.totpEnabled) {
          const setupResponse = await axios.get("/api/auth/totp/create");
          setTotpSecret(setupResponse.data.secret);
          setQrCodeUrl(setupResponse.data.qrCodeUrl);
        }
        setLoading(false);
      } catch (error: any) {
        setErrorMessage(error.response?.data?.error || "Failed to load TOTP status");
        setLoading(false);
      }
    };
    checkTotpStatus();
  }, [user, router, isAuthLoading]);

  const handleOnEmptySetupSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!totpCode.match(/^\d{6}$/)) {
      setErrorMessage("Please enter a valid 6-digit TOTP code");
      return;
    }

    try {
      await axios.post("/api/auth/totp/create", { secret: totpSecret, code: totpCode, clientTimestamp: Date.now() },{ headers: { "Content-Type": "application/json" } });
      setSuccessMessage("TOTP setup complete");
      setIsTotpEnabled(true);
      const resp = await axios.post(`/api/auth/madeMember/free`, { headers: { "Content-Type": "application/json" } });
      if (resp.status===200) {
        if (resp.data.subId) {
          router.push("/profile")
        }
      }
    } catch (error: any) {
      setErrorMessage(error.response?.data?.message || "Invalid TOTP code");
    }
  };

  const handleVerifyCurrentCode = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!currentCode.match(/^\d{6}$/)) {
      setErrorMessage("Please enter a valid 6-digit TOTP code");
      return;
    }

    try {
      await axios.post("/api/auth/totp/verify", { code: currentCode, clientTimestamp: Date.now() },{ headers: { "Content-Type": "application/json" } });
      if (action === "remove") {
        await axios.delete("/api/auth/totp/delete");
        setSuccessMessage("TOTP authentication removed");
        setIsTotpEnabled(false);
        setTotpSecret("");
        setQrCodeUrl("");
        setAction(null);
        setTimeout(() => {
          window.location.reload();
        }, 500);
      } else if (action === "replace") {
        const response = await axios.get("/api/auth/totp/create");
        setTotpSecret(response.data.secret);
        setQrCodeUrl(response.data.qrCodeUrl);
        setAction(null);
      }
    } catch (error: any) {
      setErrorMessage(error.response?.data?.error || "Invalid TOTP code");
    }
  };

  const handleReplaceSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!totpCode.match(/^\d{6}$/)) {
      setErrorMessage("Please enter a valid 6-digit TOTP code");
      return;
    }

    try {
      await axios.post("/api/auth/totp/update", { secret: totpSecret, code: totpCode, clientTimestamp: Date.now() },{ headers: { "Content-Type": "application/json" } });
      setSuccessMessage("TOTP updated successfully");
      router.push("/profile");
    } catch (error: any) {
      setErrorMessage(error.response?.data?.error || "Invalid TOTP code");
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
    <div style={{
      maxWidth: "500px",
      margin: "0 auto",
      padding: "2rem",
      textAlign: "center",
      minHeight: "100vh",
      display: "flex",
      flexDirection: "column",
      justifyContent: "center",
      backgroundColor: "#f5f5f5"
    }}>
      <header style={{
        marginBottom: "2rem"
      }}>
        <h1 style={{
          fontSize: "2rem",
          marginBottom: "0.5rem",
          color: "#333"
        }}>
          {isTotpEnabled ? "Manage TOTP Authenticator" : "Set Up TOTP Authenticator"}
        </h1>
        <p style={{
          fontSize: "1rem",
          color: "#666"
        }}>
          {isTotpEnabled
            ? "Remove your TOTP authentication setup if desired to replace a new one."
            : "Scan the QR code with your authenticator app (e.g., Google Authenticator), then enter the 6-digit code."}
        </p>
      </header>
      <section style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "1.5rem"
      }}>
        {!isTotpEnabled ? (
          <>
            {qrCodeUrl && (
              <div style={{
                padding: "1rem",
                backgroundColor: "white",
                borderRadius: "8px",
                boxShadow: "0 2px 4px rgba(0,0,0,0.1)"
              }}>
                <img
                  src={qrCodeUrl}
                  alt="TOTP QR Code"
                  style={{
                    width: "200px",
                    height: "200px"
                  }}
                />
              </div>
            )}
            <form onSubmit={handleOnEmptySetupSubmit} style={{
              width: "100%",
              display: "flex",
              flexDirection: "column",
              gap: "1rem"
            }}>
              <input
                type="text"
                placeholder="Enter 6-digit TOTP code"
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
                required
                style={{
                  padding: "0.75rem",
                  fontSize: "1rem",
                  border: "1px solid #ccc",
                  borderRadius: "4px",
                  width: "100%",
                  boxSizing: "border-box"
                }}
              />
              <button
                type="submit"
                style={{
                  padding: "0.75rem",
                  fontSize: "1rem",
                  backgroundColor: "#0070f3",
                  color: "white",
                  border: "none",
                  borderRadius: "4px",
                  cursor: "pointer",
                  transition: "background-color 0.2s"
                }}
                onMouseOver={(e) => (e.currentTarget.style.backgroundColor = "#005bb5")}
                onMouseOut={(e) => (e.currentTarget.style.backgroundColor = "#0070f3")}
              >
                Verify and Save
              </button>
            </form>
          </>
        ) : (
          <>
            {!action ? (
              <div style={{
                display: "flex",
                flexDirection: "column",
                gap: "1rem",
                width: "100%"
              }}>
                <button
                  onClick={() => setAction("remove")}
                  style={{
                    padding: "0.75rem",
                    fontSize: "1rem",
                    backgroundColor: "#ff4d4f",
                    color: "white",
                    border: "none",
                    borderRadius: "4px",
                    cursor: "pointer",
                    transition: "background-color 0.2s"
                  }}
                  onMouseOver={(e) => (e.currentTarget.style.backgroundColor = "#cc0000")}
                  onMouseOut={(e) => (e.currentTarget.style.backgroundColor = "#ff4d4f")}
                >
                  Remove TOTP Authentication
                </button>
                {/* <button
                  onClick={() => setAction("replace")}
                  style={{
                    padding: "0.75rem",
                    fontSize: "1rem",
                    backgroundColor: "#0070f3",
                    color: "white",
                    border: "none",
                    borderRadius: "4px",
                    cursor: "pointer",
                    transition: "background-color 0.2s"
                  }}
                  onMouseOver={(e) => (e.currentTarget.style.backgroundColor = "#005bb5")}
                  onMouseOut={(e) => (e.currentTarget.style.backgroundColor = "#0070f3")}
                >
                  Replace with New TOTP
                </button> */}
              </div>
            ) : action === "remove" ? (
              <form onSubmit={handleVerifyCurrentCode} style={{
                width: "100%",
                display: "flex",
                flexDirection: "column",
                gap: "1rem"
              }}>
                <p style={{
                  fontSize: "1rem",
                  color: "#333"
                }}>
                  Enter your current TOTP code to remove authentication.
                </p>
                <input
                  type="text"
                  placeholder="Enter current 6-digit TOTP code"
                  value={currentCode}
                  onChange={(e) => setCurrentCode(e.target.value)}
                  required
                  style={{
                    padding: "0.75rem",
                    fontSize: "1rem",
                    border: "1px solid #ccc",
                    borderRadius: "4px",
                    width: "100%",
                    boxSizing: "border-box"
                  }}
                />
                <button
                  type="submit"
                  style={{
                    padding: "0.75rem",
                    fontSize: "1rem",
                    backgroundColor: "#ff4d4f",
                    color: "white",
                    border: "none",
                    borderRadius: "4px",
                    cursor: "pointer",
                    transition: "background-color 0.2s"
                  }}
                  onMouseOver={(e) => (e.currentTarget.style.backgroundColor = "#cc0000")}
                  onMouseOut={(e) => (e.currentTarget.style.backgroundColor = "#ff4d4f")}
                >
                  Verify and Remove
                </button>
                <button
                  type="button"
                  onClick={() => setAction(null)}
                  style={{
                    padding: "0.75rem",
                    fontSize: "1rem",
                    backgroundColor: "#ccc",
                    color: "#333",
                    border: "none",
                    borderRadius: "4px",
                    cursor: "pointer"
                  }}
                >
                  Cancel
                </button>
              </form>
            ) : (
              <>
                {qrCodeUrl ? (
                  <>
                    <div style={{
                      padding: "1rem",
                      backgroundColor: "white",
                      borderRadius: "8px",
                      boxShadow: "0 2px 4px rgba(0,0,0,0.1)"
                    }}>
                      <img
                        src={qrCodeUrl}
                        alt="New TOTP QR Code"
                        style={{
                          width: "200px",
                          height: "200px"
                        }}
                      />
                    </div>
                    <form onSubmit={handleReplaceSubmit} style={{
                      width: "100%",
                      display: "flex",
                      flexDirection: "column",
                      gap: "1rem"
                    }}>
                      <p style={{
                        fontSize: "1rem",
                        color: "#333"
                      }}>
                        Scan the new QR code and enter the 6-digit code.
                      </p>
                      <input
                        type="text"
                        placeholder="Enter new 6-digit TOTP code"
                        value={totpCode}
                        onChange={(e) => setTotpCode(e.target.value)}
                        required
                        style={{
                          padding: "0.75rem",
                          fontSize: "1rem",
                          border: "1px solid #ccc",
                          borderRadius: "4px",
                          width: "100%",
                          boxSizing: "border-box"
                        }}
                      />
                      <button
                        type="submit"
                        style={{
                          padding: "0.75rem",
                          fontSize: "1rem",
                          backgroundColor: "#0070f3",
                          color: "white",
                          border: "none",
                          borderRadius: "4px",
                          cursor: "pointer",
                          transition: "background-color 0.2s"
                        }}
                        onMouseOver={(e) => (e.currentTarget.style.backgroundColor = "#005bb5")}
                        onMouseOut={(e) => (e.currentTarget.style.backgroundColor = "#0070f3")}
                      >
                        Verify and Update
                      </button>
                      <button
                        type="button"
                        onClick={() => setAction(null)}
                        style={{
                          padding: "0.75rem",
                          fontSize: "1rem",
                          backgroundColor: "#ccc",
                          color: "#333",
                          border: "none",
                          borderRadius: "4px",
                          cursor: "pointer"
                        }}
                      >
                        Cancel
                      </button>
                    </form>
                  </>
                ) : (
                  <form onSubmit={handleVerifyCurrentCode} style={{
                    width: "100%",
                    display: "flex",
                    flexDirection: "column",
                    gap: "1rem"
                  }}>
                    <p style={{
                      fontSize: "1rem",
                      color: "#333"
                    }}>
                      Enter your current TOTP code to proceed with replacement.
                    </p>
                    <input
                      type="text"
                      placeholder="Enter current 6-digit TOTP code"
                      value={currentCode}
                      onChange={(e) => setCurrentCode(e.target.value)}
                      required
                      style={{
                        padding: "0.75rem",
                        fontSize: "1rem",
                        border: "1px solid #ccc",
                        borderRadius: "4px",
                        width: "100%",
                        boxSizing: "border-box"
                      }}
                    />
                    <button
                      type="submit"
                      style={{
                        padding: "0.75rem",
                        fontSize: "1rem",
                        backgroundColor: "#0070f3",
                        color: "white",
                        border: "none",
                        borderRadius: "4px",
                        cursor: "pointer",
                        transition: "background-color 0.2s"
                      }}
                      onMouseOver={(e) => (e.currentTarget.style.backgroundColor = "#005bb5")}
                      onMouseOut={(e) => (e.currentTarget.style.backgroundColor = "#0070f3")}
                    >
                      Verify and Proceed
                    </button>
                    <button
                      type="button"
                      onClick={() => setAction(null)}
                      style={{
                        padding: "0.75rem",
                        fontSize: "1rem",
                        backgroundColor: "#ccc",
                        color: "#333",
                        border: "none",
                        borderRadius: "4px",
                        cursor: "pointer"
                      }}
                    >
                      Cancel
                    </button>
                  </form>
                )}
              </>
            )}
          </>
        )}
        {errorMessage && (
          <p style={{
            color: "red",
            fontSize: "0.9rem",
            marginTop: "1rem"
          }}>
            {errorMessage}
          </p>
        )}
        {successMessage && (
          <p style={{
            color: "green",
            fontSize: "0.9rem",
            marginTop: "1rem"
          }}>
            {successMessage}
          </p>
        )}
      </section>
    </div>
  );
};

export default AuthenticatorPage;