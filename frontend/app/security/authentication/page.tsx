"use client";
import React, { useState, useEffect, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/app/context/authContext";
import axios from "axios";

const AuthenticationEditPage: React.FC = () => {
    const { user, isAuthLoading } = useAuth();
    const router = useRouter();
    const [display, setDisplay] = useState<string>("");
    const [username, setUsername] = useState<string>("");
    const [password, setPassword] = useState<string>("");
    const [totpCode, setTotpCode] = useState<string>("");
    const [isOldPasswordVerified, setIsOldPasswordVerified] = useState(false);
    const [oldPassword, setOldPassword] = useState<string>("");
    const [isTotpEnabled, setIsTotpEnabled] = useState(false);
    const [isTotpVerified, setIsTotpVerified] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [isVerifyingPassword, setIsVerifyingPassword] = useState(false);
    const [noDisplay, setNoDisplay] = useState<boolean | null>(null);

    useEffect(() => {
        const checkTotpStatus = async () => {
            try {
                const response = await axios.get("/api/auth/totp/status");
                setIsTotpEnabled(response.data.totpEnabled);
                if (!response.data.totpEnabled) {
                    setIsTotpVerified(true); // No TOTP verification needed
                }
            } catch (error: any) {
                setErrorMessage(error.response?.data?.error || "Failed to load TOTP status");
            }
        };
        if (!user && !isAuthLoading) {
            setTimeout(() => { router.push("/auth"); }, 1000)
            return;
        } else if (!isAuthLoading && user) {
            checkTotpStatus();
            setDisplay(user.publicName || "");
            setUsername(user.username || "");
            setLoading(false);
        }


    }, [user, router, isAuthLoading]);

    const handleUsernameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        // Allow only alphanumeric characters
        if (/^[a-zA-Z0-9]*$/.test(value)) {
            setUsername(value);
        }
    };

    const checkDisplay = async (forfor: string) => {
        try {
            const resp = await axios.get(`/api/auth/check/display`, {
                params: { display: forfor }
            });
            setNoDisplay(resp.data.existed)
        } catch (error) {
            setNoDisplay(false);
        }
    };

    const handleDisplayChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value.replace(/[^a-zA-Z0-9_]/g, ""); // Sanitize input (alphanumeric + underscore)
        setDisplay(value);
        if (value.length > 0) {
            checkDisplay(value); // Trigger real-time check
        } else {
            setNoDisplay(null); // Reset if empty
        }
    };

    const handleVerifyOldPassword = async (e: FormEvent) => {
        e.preventDefault();
        setErrorMessage(null);
        setSuccessMessage(null);
        setIsVerifyingPassword(true);

        if (!oldPassword) {
            setErrorMessage("Please enter your current password");
            setIsVerifyingPassword(false);
            return;
        }

        try {
            const response = await axios.post("/api/auth/passwordVerify", { password: oldPassword },{ headers: { "Content-Type": "application/json" } });
            if (response.data.isValid) {
                setIsOldPasswordVerified(true);
                setSuccessMessage(response.data.message);
                setOldPassword("");
            } else {
                setErrorMessage(response.data.error || "Failed to verify current password");
            }
        } catch (error: any) {
            setErrorMessage(error.response?.data?.error || "Failed to verify current password");
        } finally {
            setIsVerifyingPassword(false);
        }
    };

    const handleResetPasswordVerification = () => {
        setIsOldPasswordVerified(false);
        setOldPassword("");
        setSuccessMessage(null);
        setErrorMessage(null);
    };

    const handleVerifyTotp = async (e: FormEvent) => {
        e.preventDefault();
        setErrorMessage(null);
        setSuccessMessage(null);

        if (!totpCode.match(/^\d{6}$/)) {
            setErrorMessage("Please enter a valid 6-digit TOTP code");
            return;
        }

        try {
            await axios.post("/api/auth/totp/verify", { code: totpCode, clientTimestamp: Date.now() },{ headers: { "Content-Type": "application/json" } });
            setIsTotpVerified(true);
            setSuccessMessage("TOTP code verified");
            setTotpCode("");
        } catch (error: any) {
            setErrorMessage(error.response?.data?.error || "Invalid TOTP code");
        }
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setErrorMessage(null);
        setSuccessMessage(null);

        if (!display.trim() || display.length > 110) {
            setErrorMessage("Display name is required and must be 110 characters or less");
            return;
        }
        if (!username.trim() || username.length > 88) {
            setErrorMessage("Username is required and must be 88 characters or less");
            return;
        }
        if (password && password.length > 99) {
            setErrorMessage("Password must be 99 characters or less");
            return;
        }
        if (password && !isOldPasswordVerified) {
            setErrorMessage("Please verify your current password before setting a new one");
            return;
        }

        // const isValidPassword = (pwd: string) => pwd.length >= 7 && /[A-Z]/.test(pwd) && /[a-z]/.test(pwd);
        // if (password && !isValidPassword(password)) {
        //     setErrorMessage("New password must have at least 7 characters, one uppercase, one lowercase letter");
        //     return;
        // }

        if (noDisplay === true) {
            setErrorMessage("Display name is already taken");
            return;
        }

        try {
            const response = await axios.post("/api/profile/edit/auth", {
                display,
                username,
                password: password || undefined,
            },{ headers: { "Content-Type": "application/json" } });
            setSuccessMessage(response.data.message);
            if (user) {
                user.display = display;
                user.username = username;
            }
            router.push("/profile")
        } catch (error: any) {
            setErrorMessage(error.response?.data?.error || "Failed to update profile");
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
                    Loading, please wait...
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
                    Update Authentication Key
                </h1>
                <p style={{
                    fontSize: "1rem",
                    color: "#666"
                }}>
                    Modify your display name or password. {isTotpEnabled && !isTotpVerified ? "Verify your TOTP code to enable updates." : ""}
                </p>
            </header>
            <section style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "1.5rem"
            }}>
                {isTotpEnabled && !isTotpVerified ? (
                    <form onSubmit={handleVerifyTotp} style={{
                        width: "100%",
                        display: "flex",
                        flexDirection: "column",
                        gap: "1rem"
                    }}>
                        <input
                            type="text"
                            placeholder="Enter current 6-digit TOTP code"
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
                            Verify TOTP
                        </button>
                    </form>
                ) : (
                    <form onSubmit={handleSubmit} style={{
                        width: "100%",
                        display: "flex",
                        flexDirection: "column",
                        gap: "1rem"
                    }}>
                        <div style={{
                            position: "relative",
                            display: "flex",
                            flexDirection: "column",
                            gap: "0.5rem",
                            textAlign: "left"
                        }}>
                            <label style={{
                                fontSize: "1rem",
                                color: "#333"
                            }}>
                                Display Name
                            </label>
                            <input
                                type="text"
                                value={display}
                                onChange={handleDisplayChange}
                                required
                                placeholder="cannot be same as username"
                                style={{
                                    padding: "0.75rem",
                                    fontSize: "1rem",
                                    border: "1px solid #ccc",
                                    borderRadius: "4px",
                                    width: "100%",
                                    boxSizing: "border-box"
                                }}
                            />
                            <span style={{
                                position: 'absolute',
                                right: '10px',
                                top: '70%',
                                transform: 'translateY(-50%)',
                                fontSize: '1rem',
                                color: '#333',
                                pointerEvents: 'none'
                            }}>
                                {noDisplay === null ? "" : noDisplay ? "❌" : "✅"}
                            </span>
                        </div>
                        {/* <div style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "0.5rem",
                            textAlign: "left"
                        }}>
                            <label style={{
                                fontSize: "1rem",
                                color: "#333"
                            }}>
                                Username
                            </label>
                            <input
                                type="text"
                                value={username}
                                onChange={handleUsernameChange}
                                required
                                placeholder="cannot be same as username"
                                style={{
                                    padding: "0.75rem",
                                    fontSize: "1rem",
                                    border: "1px solid #ccc",
                                    borderRadius: "4px",
                                    width: "100%",
                                    boxSizing: "border-box"
                                }}
                            />
                        </div> */}
                        <div style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "0.5rem",
                            textAlign: "left",
                        }}>
                            <label style={{
                                fontSize: "1rem",
                                color: "#333",
                            }}>
                                Current Password (required for new password)
                            </label>
                            <div style={{
                                display: "flex",
                                gap: "0.5rem",
                                alignItems: "center",
                            }}>
                                <input
                                    type="password"
                                    value={oldPassword}
                                    onChange={(e) => setOldPassword(e.target.value)}
                                    placeholder="Enter current password"
                                    disabled={isOldPasswordVerified || isVerifyingPassword}
                                    style={{
                                        padding: "0.75rem",
                                        fontSize: "1rem",
                                        border: "1px solid #ccc",
                                        borderRadius: "4px",
                                        width: "60%",
                                        boxSizing: "border-box",
                                        backgroundColor: (isOldPasswordVerified || isVerifyingPassword) ? "#f0f0f0" : "white",
                                    }}
                                />
                                <button
                                    type="button"
                                    onClick={handleVerifyOldPassword}
                                    disabled={isOldPasswordVerified || isVerifyingPassword}
                                    style={{
                                        padding: "0.75rem",
                                        fontSize: "1rem",
                                        marginBottom: "",
                                        backgroundColor: (isOldPasswordVerified || isVerifyingPassword) ? "#ccc" : "#28a745",
                                        color: "white",
                                        border: "none",
                                        borderRadius: "4px",
                                        cursor: (isOldPasswordVerified || isVerifyingPassword) ? "not-allowed" : "pointer",
                                        width: "40%",
                                        transition: "background-color 0.2s",
                                    }}
                                    onMouseOver={(e) => !(isOldPasswordVerified || isVerifyingPassword) && (e.currentTarget.style.backgroundColor = "#218838")}
                                    onMouseOut={(e) => !(isOldPasswordVerified || isVerifyingPassword) && (e.currentTarget.style.backgroundColor = "#28a745")}
                                >
                                    {isVerifyingPassword ? "Verifying..." : isOldPasswordVerified ? "Verified" : "Verify"}
                                </button>
                            </div>
                            {isOldPasswordVerified && (
                                <button
                                    type="button"
                                    onClick={handleResetPasswordVerification}
                                    style={{
                                        marginTop: "0.5rem",
                                        padding: "0.5rem",
                                        fontSize: "0.9rem",
                                        backgroundColor: "#dc3545",
                                        color: "white",
                                        border: "none",
                                        borderRadius: "4px",
                                        cursor: "pointer",
                                        transition: "background-color 0.2s",
                                    }}
                                    onMouseOver={(e) => (e.currentTarget.style.backgroundColor = "#c82333")}
                                    onMouseOut={(e) => (e.currentTarget.style.backgroundColor = "#dc3545")}
                                >
                                    Reset Password Verification
                                </button>
                            )}
                        </div>
                        {isOldPasswordVerified && (
                            <div style={{
                                display: "flex",
                                flexDirection: "column",
                                gap: "0.5rem",
                                textAlign: "left"
                            }}>
                                <label style={{
                                    fontSize: "1rem",
                                    color: "#333"
                                }}>
                                    New Password (optional)
                                </label>
                                <input
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="new password (7 letters, at least one, and upper one lower)"
                                    style={{
                                        padding: "0.75rem",
                                        fontSize: "1rem",
                                        border: "1px solid #ccc",
                                        borderRadius: "4px",
                                        width: "100%",
                                        boxSizing: "border-box"
                                    }}
                                />
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={!isTotpVerified || noDisplay === true}
                            style={{
                                padding: "0.75rem",
                                fontSize: "1rem",
                                backgroundColor: (isTotpVerified && noDisplay !== true) ? "#0070f3" : "#ccc",
                                color: (isTotpVerified && noDisplay !== true) ? "white" : "#666",
                                border: "none",
                                borderRadius: "4px",
                                cursor: isTotpVerified ? "pointer" : "not-allowed",
                                transition: "background-color 0.2s"
                            }}
                            onMouseOver={(e) => (isTotpVerified && noDisplay !== true) && (e.currentTarget.style.backgroundColor = "#005bb5")}
                            onMouseOut={(e) => (isTotpVerified && noDisplay !== true) && (e.currentTarget.style.backgroundColor = "#0070f3")}
                        >
                            Update Security
                        </button>
                    </form>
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

export default AuthenticationEditPage;