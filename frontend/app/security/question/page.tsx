"use client";
import React, { useState, useEffect, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/app/context/authContext";
import axios from "axios";
import "./question.css";

interface Question {
    id: number;
    question: string;
}

interface SecurityResp {
    id: number;
    ans: string;
}

const SecuritySetupPage: React.FC = () => {
    const { user, isAuthLoading } = useAuth();
    const router = useRouter();
    const [questions, setQuestions] = useState<Question[]>([]);
    const [ans, setAns] = useState<SecurityResp[]>([
        { id: 0, ans: "" },
        { id: 0, ans: "" },
        { id: 0, ans: "" },
        { id: 0, ans: "" },
        { id: 0, ans: "" },
    ]);
    const [isTotpEnabled, setIsTotpEnabled] = useState(false);
    const [isTotpVerified, setIsTotpVerified] = useState(false);
    const [totpCode, setTotpCode] = useState<string>("");
    const [error, setError] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [loadingAuth, setLoadingAuth] = useState(true);
    const [logged, setLogged] = useState(false);
    const [isCreating, setIsCreating] = useState(false);
    const [hasPreviousAnswers, setHasPreviousAnswers] = useState(false);

    useEffect(() => {
        const checkAuth = async () => {
            try {
                const response = await axios.get("/api/auth/verify-state");
                if (!response.data.loggedIn) {
                    throw new Error("No user ID");
                }
                setLogged(true)
                if (response.data.securityQuestionSet) {
                    setHasPreviousAnswers(true);
                }
                setLoadingAuth(false);
            } catch (err) {
                setTimeout(() => { router.push("/auth"); }, 1000);
                setLoadingAuth(false);
            }
        };
        checkAuth();
    }, [router]);

    useEffect(() => {
        const checkTotpStatus = async () => {
            try {
                const response = await axios.get("/api/auth/totp/status");
                setIsTotpEnabled(response.data.totpEnabled);
                if (!response.data.totpEnabled) {
                    setIsTotpVerified(true); // No TOTP verification needed
                }
            } catch (error: any) {
                setError(error.response?.data?.error || "Failed to load TOTP status");
            }
        };

        const fetchQuestions = async () => {
            try {
                const resp = await axios.get("/api/auth/questions/fetch");
                return Array.isArray(resp.data) ? resp.data as Question[] : [];
            } catch (error: any) {
                setError(error.response?.data?.error || "Failed to load security questions");
                return [];
            }
        };

        const recallAns = async () => {
            try {
                setError(null); // Clear previous errors
                const [allQuestions, recallResp] = await Promise.all([
                    fetchQuestions(),
                    axios.get(`/api/auth/questions/recall/${user?.userId}`),
                ]);
                if (recallResp.data.length === 5) {
                    const newAns = recallResp.data.map((item: { questionId: number; answer: string }) => ({
                        id: item.questionId,
                        ans: item.answer,
                    }));
                    setAns(newAns);
                    // Filter questions to match recalled questionIds
                    const questionIds = new Set(recallResp.data.map((item: { questionId: number }) => item.questionId));
                    const filteredQuestions = allQuestions.filter(q => questionIds.has(q.id));
                    if (filteredQuestions.length !== 5) {
                        setError("Some security questions could not be loaded");
                        return;
                    }
                    setQuestions(filteredQuestions);
                } else {
                    setError("Invalid number of security questions retrieved");
                }
            } catch (error: any) {
                setError(error.response?.data?.error || "Failed to load previous questions and answers");
            }
        };

        const initialize = async () => {
            if (!logged || !user) {
                router.push("/auth")
            }
            try {
                setError(null); // Clear errors before starting
                await checkTotpStatus();
                if (hasPreviousAnswers) {
                    await recallAns();
                } else {
                    const fetchedQuestions = await fetchQuestions();
                    setQuestions(fetchedQuestions);
                }
            } catch (error: any) {
                setError(error.response?.data?.error || "Failed to initialize security setup");
            } finally {
                setLoading(false);
            }
        };

        if (!loadingAuth && !isAuthLoading) {
            initialize();
        }
    }, [user, router, loadingAuth, hasPreviousAnswers, logged, isAuthLoading]);

    const handleQuestionChange = (index: number, id: number) => {
        const newAns = [...ans];
        newAns[index].id = id;
        setAns(newAns);
    };

    const handleAnswerChange = (index: number, answer: string) => {
        const newAns = [...ans];
        newAns[index].ans = answer;
        setAns(newAns);
    };

    const handleVerifyTotp = async (e: FormEvent) => {
        e.preventDefault();
        setError(null);
        setSuccessMessage(null);

        if (!totpCode.match(/^\d{6}$/)) {
            setError("Please enter a valid 6-digit TOTP code");
            return;
        }

        try {
            await axios.post("/api/auth/totp/verify", { code: totpCode, clientTimestamp: Date.now() }, { headers: { "Content-Type": "application/json" } });
            setIsTotpVerified(true);
            setSuccessMessage("TOTP code verified");
            setTotpCode("");
        } catch (error: any) {
            const errorMessage = error.response?.data?.error || "Invalid TOTP code";
            setError(errorMessage);
            if (errorMessage === "invalid_totp" || errorMessage === "Invalid TOTP code") {
                setTimeout(() => {
                    window.location.reload();
                }, 500); // Delay 1 second to show error message
            }
        }
    };

    const validateForm = (): boolean => {
        // Check for 5 different questions
        const selectedQuestionIds = ans.map(qa => qa.id);
        const uniqueQuestionIds = new Set(selectedQuestionIds);
        if (uniqueQuestionIds.size !== 5 || selectedQuestionIds.includes(0)) {
            setError("Please select 5 different questions");
            return false;
        }

        // Check for unique answers
        const answers = ans.map(qa => qa.ans.trim());
        const uniqueAnswers = new Set(answers);
        if (uniqueAnswers.size !== 5 || answers.some(a => a === "")) {
            setError("Please provide 5 unique, non-empty answers");
            return false;
        }

        return true;
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError(null);
        setSuccessMessage(null)
        setIsCreating(true)

        if (!validateForm()) {
            return;
        }

        try {
            await axios.post("/api/auth/questions/create", {
                securityQA: ans.map(qa => ({
                    questionId: qa.id,
                    answer: qa.ans.trim(),
                })),
            }, { headers: { "Content-Type": "application/json" } });
            setSuccessMessage("Security questions saved successfully");
            if (isTotpEnabled) {
                router.push("/profile");
            } else {
                router.push("/security/time-otp");
            }
            setIsCreating(false)
        } catch (error: any) {
            setError(error.response?.data?.message || "Failed to save security questions");
        }
    };

    const handleUpdate = async (e: FormEvent) => {
        e.preventDefault();
        setError(null);
        setSuccessMessage(null);

        if (!validateForm()) {
            return;
        }

        try {
            await axios.put(`/api/auth/questions/update/${user.userId}`, {
                securityQA: ans.map(qa => ({
                    questionId: qa.id,
                    answer: qa.ans.trim(),
                })),
            }, { headers: { "Content-Type": "application/json" } });
            setSuccessMessage("Security questions updated successfully");
            router.push("/profile");
        } catch (error: any) {
            setError(error.response?.data?.message || "Failed to update security questions");
        }
    };

    if (loadingAuth) {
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
                    Loading, Auth Status
                </div>
            </div>
        );
    }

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
        <div className="security-qa-page">
            <header className="security-qa-header">
                <h1>Set Up Security Questions</h1>
                <p className="description">
                    Choose 5 unique security questions and provide unique answers. {isTotpEnabled && !isTotpVerified ? "Verify your TOTP code to enable updates." : "You'll need to answer 3 of these 5 correctly for future security checks."}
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
                            className="ggbutton"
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
                    <form onSubmit={hasPreviousAnswers ? handleUpdate : handleSubmit} style={{
                        width: "100%",
                        display: "flex",
                        flexDirection: "column",
                        gap: "1.5rem"
                    }}>
                        {ans.map((qa, index) => (
                            <div key={index} style={{
                                display: "flex",
                                flexDirection: "column",
                                gap: "0.5rem",
                                textAlign: "left"
                            }}>
                                <label style={{
                                    fontSize: "1rem",
                                    color: "#333"
                                }}>
                                    Question {index + 1}
                                </label>
                                <select
                                    value={qa.id}
                                    onChange={(e) => handleQuestionChange(index, parseInt(e.target.value))}
                                    required
                                    style={{
                                        padding: "0.75rem",
                                        fontSize: "1rem",
                                        border: "1px solid #ccc",
                                        borderRadius: "4px",
                                        width: "100%",
                                        boxSizing: "border-box"
                                    }}
                                >
                                    <option value={0}>Select a question</option>
                                    {questions.map((q) => (
                                        <option key={q.id} value={q.id}>
                                            {q.question}
                                        </option>
                                    ))}
                                </select>
                                <input
                                    type="text"
                                    placeholder="Your answer"
                                    value={qa.ans}
                                    onChange={(e) => handleAnswerChange(index, e.target.value)}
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
                            </div>
                        ))}
                        <button
                            type="submit"
                            disabled={!isTotpVerified||isCreating===true}
                            style={{
                                padding: "0.75rem",
                                fontSize: "1rem",
                                backgroundColor: isTotpVerified ? "#0070f3" : "#ccc",
                                color: isTotpVerified ? "white" : "#666",
                                border: "none",
                                borderRadius: "4px",
                                cursor: isTotpVerified ? "pointer" : "not-allowed",
                                transition: "background-color 0.2s"
                            }}
                            onMouseOver={(e) => isTotpVerified && (e.currentTarget.style.backgroundColor = "#005bb5")}
                            onMouseOut={(e) => isTotpVerified && (e.currentTarget.style.backgroundColor = "#0070f3")}
                        >
                            {hasPreviousAnswers ? "Update" : "Submit"}
                        </button>
                    </form>
                )}
                {error && (
                    <p style={{
                        color: "red",
                        fontSize: "0.9rem",
                        marginTop: "1rem"
                    }}>
                        {error}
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
            {isCreating && (
                <div style={{
                    position: "fixed",
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: "rgba(0, 0, 0, 0.7)",
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    zIndex: 1001, // Above modal (z-1000)
                }}>
                    <div style={{ textAlign: "center" }}>
                        <div style={{
                            width: "64px",
                            height: "64px",
                            border: "8px solid orange",
                            borderTop: "8px solid transparent",
                            borderRadius: "50%",
                            animation: "spin 1s linear infinite",
                            margin: "0 auto",
                        }}></div>
                        <p style={{ color: "white", fontSize: "24px", fontWeight: "bold", marginTop: "16px" }}>
                            Processing Security Questions, please do not leave yet
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
};

export default SecuritySetupPage;