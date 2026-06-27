"use client";
import React, { useState, useEffect, FormEvent } from "react";
import axios from "axios";
import SecurityQuestionVerification from "@/app/components/questionVerifier";
import { useAuth } from "@/app/context/authContext";
import { useRouter } from "next/navigation";

interface TotpSecurityEitherOneVerificationProps {
    userId: number;
    username?: string;
    onError?: (error: string) => void;
    onVerified: (isVerified: boolean) => void;
}

const TotpSecurityEitherOneVerification: React.FC<TotpSecurityEitherOneVerificationProps> = ({
    userId,
    username,
    onVerified,
    onError,
}) => {
    const [isTotpEnabled, setIsTotpEnabled] = useState(false);
    const { user } = useAuth();
    const router = useRouter();
    const [useTotp, setUseTotp] = useState<boolean | null>(null);
    const [isVerified, setIsVerified] = useState(false);
    const [totpCode, setTotpCode] = useState<string>("");
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [noTotpMessage, setNoTotpMessage] = useState<string | null>(null);

    useEffect(() => {
        onVerified(isVerified);
    }, [isVerified, onVerified]);

    useEffect(() => {
        const checkTotpStatus = async () => {
            try {
                if (user === null && username === undefined) {
                    setErrorMessage("Username required for unauthenticated access");
                    setLoading(false);
                    return;
                }

                const headers = username !== undefined ? { "X-Username": username } : {};
                const response = await axios.get("/api/auth/totp/status", { headers });
                setIsTotpEnabled(response.data.totpEnabled);

                if (!response.data.totpEnabled && user === null) {
                    setNoTotpMessage("No TOTP setup!");
                    setTimeout(() => router.push("/"), 3000); // Redirect after 3 seconds
                } else if (!response.data.totpEnabled) {
                    setUseTotp(false); // Default to security questions for authenticated users
                }
            } catch (error: any) {
                setErrorMessage(error.response?.data?.error || "Failed to load TOTP status");
            } finally {
                setLoading(false);
            }
        };

        checkTotpStatus();
    }, [user, username, router])

    const handleVerifyTotp = async (e: FormEvent) => {
        e.preventDefault();
        setErrorMessage(null);
        setSuccessMessage(null);

        if (!totpCode.match(/^\d{6}$/)) {
            setErrorMessage("Please enter a valid 6-digit TOTP code");
            onError?.("Please enter a valid 6-digit TOTP code");
            return;
        }

        try {
            const headers = username !== undefined ? { "X-Username": username,"Content-Type": "application/json" } : {"Content-Type": "application/json"};
            const resp = await axios.post(
                "/api/auth/totp/verify",
                { code: totpCode, clientTimestamp: Date.now() },
                { headers }
            );
            setIsVerified(resp.data.valid);
            setSuccessMessage(resp.data.valid ? "TOTP code verified" : "wrong code");
            setTotpCode("");
        } catch (error: any) {
            setErrorMessage(error.response?.data?.error || "Invalid TOTP code");
            onError?.(error.response?.data?.error || "Invalid TOTP code");
        }
    };

    const handleResetVerification = () => {
        setIsVerified(false);
        setTotpCode("");
        setUseTotp(isTotpEnabled ? null : false);
        setSuccessMessage(null);
        setErrorMessage(null);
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
                width: "100%",
                display: "flex",
                flexDirection: "column",
                gap: "1.5rem",
            }}
        >
            {noTotpMessage ? (
                <div
                    style={{
                        textAlign: "center",
                        padding: "1rem",
                        // border: "1px solid #dc3545",
                        borderRadius: "4px",
                        backgroundColor: "#f8d7da",
                        color: "#721c24",
                    }}
                >
                    <p style={{ fontSize: "1rem", marginBottom: "0.5rem" }}>{noTotpMessage}</p>
                    <p style={{ fontSize: "0.9rem" }}>Redirecting to home...</p>
                </div>
            ) : !isVerified && isTotpEnabled && useTotp === null ? (
                <div
                    style={{
                        width: "100%",
                        display: "flex",
                        flexDirection: "column",
                        gap: "1rem",
                    }}
                >
                    <button
                        onClick={() => setUseTotp(true)}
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
                        Verify with TOTP
                    </button>
                    {user?.loggedIn && (
                        <button
                            onClick={() => setUseTotp(false)}
                            style={{
                                padding: "0.75rem",
                                fontSize: "1rem",
                                backgroundColor: "#28a745",
                                color: "white",
                                border: "none",
                                borderRadius: "4px",
                                cursor: "pointer",
                                transition: "background-color 0.2s",
                            }}
                            onMouseOver={(e) => (e.currentTarget.style.backgroundColor = "#218838")}
                            onMouseOut={(e) => (e.currentTarget.style.backgroundColor = "#28a745")}
                        >
                            Verify with Security Questions
                        </button>
                    )}
                </div>
            ) : !isVerified && useTotp ? (
                <form
                    onSubmit={handleVerifyTotp}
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
                        <label style={{ fontSize: "1rem", color: "#333" }}>TOTP Code</label>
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
                            Verify TOTP
                        </button>
                        <button
                            type="button"
                            onClick={handleResetVerification}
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
            ) : !isVerified && !useTotp && user?.loggedIn ? (
                <SecurityQuestionVerification
                    userId={userId}
                    onSuccess={() => {
                        setIsVerified(true);
                        setSuccessMessage("Security questions verified successfully");
                    }}
                    onError={(error) => {
                        setErrorMessage(error);
                        onError?.(error);
                    }}
                />
            ) : null}
            {errorMessage && (
                <p style={{ color: "red", fontSize: "0.9rem", marginTop: "1rem", textAlign: "center" }}>
                    {errorMessage}
                </p>
            )}
            {successMessage && (
                <p style={{ color: "green", fontSize: "0.9rem", marginTop: "1rem", textAlign: "center" }}>
                    {successMessage}
                </p>
            )}
            {isVerified && (
                <p style={{ color: "green", fontSize: "1rem", marginTop: "1rem", textAlign: "center" }}>
                    Verification successful
                </p>
            )}
            {/* Expose isVerified for parent component */}
            {isVerified && <input type="hidden" value={isVerified.toString()} />}
        </div>
    );
};

export default TotpSecurityEitherOneVerification;