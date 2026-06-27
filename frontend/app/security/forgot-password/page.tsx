"use client";
import React, { useState, useEffect, FormEvent } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import { useAuth } from "@/app/context/authContext";
import TotpSecurityEitherOneVerification from "@/app/components/authedTotpOrQuestionVerification";

const ForgotPasswordPage: React.FC = () => {
    const { user, isAuthLoading } = useAuth();
    const router = useRouter();
    const [isVerified, setIsVerified] = useState(false);
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [username, setUsername] = useState<string | undefined>(undefined);
    const [loading, setLoading] = useState(true);
    const [tempUsername, setTempUsername] = useState("");

    useEffect(() => {
        if (!isAuthLoading) {
            setLoading(false)
        }
    }, [isAuthLoading]);

    const handlePasswordReset = async (e: FormEvent) => {
        e.preventDefault();
        setErrorMessage(null);
        setSuccessMessage(null);

        if (!newPassword || !confirmPassword) {
            setErrorMessage("Please enter and confirm your new password");
            return;
        }
        if (newPassword !== confirmPassword) {
            setErrorMessage("Passwords do not match");
            return;
        }
        const isValidPassword = (pwd: string) => pwd.length >= 7 && /[A-Z]/.test(pwd) && /[a-z]/.test(pwd);
        if (!isValidPassword(newPassword)) {
            setErrorMessage("New password must have at least 7 characters, one uppercase, one lowercase letter");
            return;
        }

        try {
            const headers = username !== undefined ? { "X-Username": username, "Content-Type":"application/json" } : {"Content-Type":"application/json"};
            const response = await axios.post("/api/auth/resetPass", { password: newPassword }, { headers });
            setSuccessMessage(response.data.message);
            setNewPassword("");
            setConfirmPassword("");
            setTimeout(() => router.push("/auth"), 2000); // Redirect to login
        } catch (error: any) {
            setErrorMessage(error.response?.data?.error || "Failed to reset password");
        }
    };

    const handleUsernameSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setErrorMessage(null);

        if (!tempUsername) {
            setErrorMessage("Please enter your username");
            return;
        }

        setUsername(tempUsername);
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
        <div
            style={{
                maxWidth: "500px",
                margin: "0 auto",
                padding: "2rem",
                textAlign: "center",
                minHeight: "100vh",
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                backgroundColor: "#f5f5f5",
            }}
        >
            <header style={{ marginBottom: "2rem" }}>
                <h1 style={{ fontSize: "2rem", marginBottom: "0.5rem", color: "#333" }}>
                    Reset Password
                </h1>
                <p style={{ fontSize: "1rem", color: "#666" }}>
                    Verify your identity to reset your password.
                </p>
                {!isVerified && (user === null) && <small style={{ fontWeight: "lighter", fontSize: "small" }}>Since you have not logged in, please enter username to continue</small>}
            </header>
            <section style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "1.5rem" }}>
                {(!isVerified && (user !== null && user.loggedIn)

                ) || (!isVerified && (user === null) && username !== undefined) ? (
                    <TotpSecurityEitherOneVerification
                        userId={user.userId}
                        username={username}
                        onVerified={setIsVerified}
                        onError={(error) => setErrorMessage(error)}
                    />
                ) : !isVerified && (user === null) && username === undefined ? (
                    <form
                        onSubmit={handleUsernameSubmit}
                        style={{
                            width: "100%",
                            display: "flex",
                            flexDirection: "column",
                            gap: "1rem",
                        }}
                    >
                        <div
                            style={{
                                display: "flex",
                                flexDirection: "column",
                                gap: "0.5rem",
                                textAlign: "left",
                            }}
                        >
                            <label style={{ fontSize: "1rem", color: "#333" }}>Username</label>
                            <input
                                type="text"
                                value={tempUsername}
                                onChange={(e) => setTempUsername(e.target.value)}
                                placeholder="Enter your username"
                                required
                                style={{
                                    padding: "0.75rem",
                                    fontSize: "1rem",
                                    border: "1px solid #ccc",
                                    borderRadius: "4px",
                                    width: "100%",
                                    boxSizing: "border-box",
                                }}
                            />
                        </div>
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
                                transition: "background-color 0.2s",
                            }}
                            onMouseOver={(e) => (e.currentTarget.style.backgroundColor = "#005bb5")}
                            onMouseOut={(e) => (e.currentTarget.style.backgroundColor = "#0070f3")}
                        >
                            Continue
                        </button>
                    </form>) : (
                    <form
                        onSubmit={handlePasswordReset}
                        style={{
                            width: "100%",
                            display: "flex",
                            flexDirection: "column",
                            gap: "1rem",
                        }}
                    >
                        <div
                            style={{
                                display: "flex",
                                flexDirection: "column",
                                gap: "0.5rem",
                                textAlign: "left",
                            }}
                        >
                            <label style={{ fontSize: "1rem", color: "#333" }}>New Password</label>
                            <input
                                type="password"
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                placeholder="New password (7 letters, at least one upper, one lower)"
                                required
                                style={{
                                    padding: "0.75rem",
                                    fontSize: "1rem",
                                    border: "1px solid #ccc",
                                    borderRadius: "4px",
                                    width: "100%",
                                    boxSizing: "border-box",
                                }}
                            />
                        </div>
                        <div
                            style={{
                                display: "flex",
                                flexDirection: "column",
                                gap: "0.5rem",
                                textAlign: "left",
                            }}
                        >
                            <label style={{ fontSize: "1rem", color: "#333" }}>Confirm Password</label>
                            <input
                                type="password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                placeholder="Confirm new password"
                                required
                                style={{
                                    padding: "0.75rem",
                                    fontSize: "1rem",
                                    border: "1px solid #ccc",
                                    borderRadius: "4px",
                                    width: "100%",
                                    boxSizing: "border-box",
                                }}
                            />
                        </div>
                        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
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
                                    width: "60%",
                                    transition: "background-color 0.2s",
                                }}
                                onMouseOver={(e) => (e.currentTarget.style.backgroundColor = "#005bb5")}
                                onMouseOut={(e) => (e.currentTarget.style.backgroundColor = "#0070f3")}
                            >
                                Reset Password
                            </button>
                            <button
                                type="button"
                                onClick={() => setIsVerified(false)}
                                style={{
                                    padding: "0.75rem",
                                    fontSize: "1rem",
                                    backgroundColor: "#dc3545",
                                    color: "white",
                                    border: "none",
                                    borderRadius: "4px",
                                    cursor: "pointer",
                                    width: "40%",
                                    transition: "background-color 0.2s",
                                }}
                                onMouseOver={(e) => (e.currentTarget.style.backgroundColor = "#c82333")}
                                onMouseOut={(e) => (e.currentTarget.style.backgroundColor = "#dc3545")}
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                )}
                {errorMessage && (
                    <p style={{ color: "red", fontSize: "0.9rem", marginTop: "1rem" }}>
                        {errorMessage}
                    </p>
                )}
                {successMessage && (
                    <p style={{ color: "green", fontSize: "0.9rem", marginTop: "1rem" }}>
                        {successMessage}
                    </p>
                )}
            </section>
        </div>
    );
};

export default ForgotPasswordPage;