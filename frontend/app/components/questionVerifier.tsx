"use client";
import React, { useState, useEffect, FormEvent } from "react";
import axios from "axios";

interface Question {
    id: number;
    question: string;
}

interface SecurityQA {
    questionId: number;
    answer: string;
}

interface SecurityQuestionVerificationProps {
    userId: number; // Required to fetch user's security questions
    onSuccess?: () => void; // Optional callback for successful verification
    onError?: (error: string) => void; // Optional callback for errors
}

const SecurityQuestionVerification: React.FC<SecurityQuestionVerificationProps> = ({
    userId,
    onSuccess,
    onError,
}) => {
    const [questions, setQuestions] = useState<Question[]>([]);
    const [securityQA, setSecurityQA] = useState<SecurityQA[]>([
        { questionId: 0, answer: "" },
        { questionId: 0, answer: "" },
        { questionId: 0, answer: "" },
    ]);
    const [error, setError] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    // Fetch user's security questions on mount
    useEffect(() => {
        const fetchUserQuestions = async () => {
            try {
                // Fetch all available questions
                const questionsResp = await axios.get("/api/auth/questions/fetch");
                const allQuestions: Question[] = questionsResp.data;

                // Fetch user's chosen questions
                const userQuestionsResp = await axios.get(`/api/auth/questions/recall/${userId}`);
                if (userQuestionsResp.data.length !== 5) {
                    throw new Error("User must have exactly 5 security questions");
                }

                // Map user's questionIds to full question objects
                const userQuestionIds = userQuestionsResp.data.map((record: any) => record.questionId);
                const userQuestions = allQuestions.filter(q => userQuestionIds.includes(q.id));

                setQuestions(userQuestions);
                setLoading(false);
            } catch (err: any) {
                setError(err.message || "Failed to load security questions");
                setLoading(false);
                onError?.(err.message || "Failed to load security questions");
            }
        };

        fetchUserQuestions();
    }, [userId, onError]);

    // Handle question selection
    const handleQuestionChange = (index: number, questionId: number) => {
        const newSecurityQA = [...securityQA];
        newSecurityQA[index].questionId = questionId;
        setSecurityQA(newSecurityQA);
    };

    // Handle answer input
    const handleAnswerChange = (index: number, answer: string) => {
        const newSecurityQA = [...securityQA];
        newSecurityQA[index].answer = answer;
        setSecurityQA(newSecurityQA);
    };

    // Validate form before submission
    const validateForm = (): boolean => {
        // Check for 3 different questions
        const selectedQuestionIds = securityQA.map(qa => qa.questionId);
        const uniqueQuestionIds = new Set(selectedQuestionIds);
        if (uniqueQuestionIds.size !== 3 || selectedQuestionIds.includes(0)) {
            setError("Please select 3 different questions");
            return false;
        }

        // Check for non-empty answers
        const answers = securityQA.map(qa => qa.answer.trim());
        if (answers.some(a => a === "")) {
            setError("Please provide answers for all selected questions");
            return false;
        }

        return true;
    };

    // Handle form submission
    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError(null);
        setSuccessMessage(null);

        if (!validateForm()) {
            return;
        }

        try {
            const response = await axios.post("/api/auth/questions/verify/", {
                securityQA: securityQA.map(qa => ({
                    questionId: qa.questionId,
                    answer: qa.answer.trim(),
                })),
            },{ headers: { "Content-Type": "application/json" } });
            setSuccessMessage(response.data.message || "Security questions verified successfully");
            onSuccess?.();
        } catch (err: any) {
            const errorMessage = err.response?.data?.error || "Failed to verify security questions";
            setError(errorMessage);
            onError?.(errorMessage);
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
            maxWidth: "600px",
            margin: "0 auto",
            padding: "1.5rem",
            borderRadius: "8px",
            backgroundColor: "#fff",
            boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
        }}>
            <header style={{ marginBottom: "1.5rem", textAlign: "center" }}>
                <h2 style={{ fontSize: "1.5rem", color: "#333", marginBottom: "0.5rem" }}>
                    Verify Security Questions
                </h2>
                <p style={{ fontSize: "0.9rem", color: "#666" }}>
                    Select 3 security questions and provide the correct answers to verify your identity.
                </p>
            </header>
            <form onSubmit={handleSubmit} style={{
                display: "flex",
                flexDirection: "column",
                gap: "1.5rem",
            }}>
                {securityQA.map((qa, index) => (
                    <div key={index} style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "0.5rem",
                        textAlign: "left",
                    }}>
                        <label style={{
                            fontSize: "1rem",
                            color: "#333",
                            fontWeight: "500",
                        }}>
                            Question {index + 1}
                        </label>
                        <select
                            value={qa.questionId}
                            onChange={(e) => handleQuestionChange(index, parseInt(e.target.value))}
                            required
                            style={{
                                padding: "0.75rem",
                                fontSize: "1rem",
                                border: "1px solid #ccc",
                                borderRadius: "4px",
                                width: "100%",
                                boxSizing: "border-box",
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
                            value={qa.answer}
                            onChange={(e) => handleAnswerChange(index, e.target.value)}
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
                ))}
                <div style={{
                    display: "flex",
                    gap: "0.5rem",
                    justifyContent: "center",
                }}>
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
                            width: "50%",
                        }}
                        onMouseOver={(e) => (e.currentTarget.style.backgroundColor = "#005bb5")}
                        onMouseOut={(e) => (e.currentTarget.style.backgroundColor = "#0070f3")}
                    >
                        Verify Answers
                    </button>
                    <button
                        type="button"
                        onClick={() => setSecurityQA([
                            { questionId: 0, answer: "" },
                            { questionId: 0, answer: "" },
                            { questionId: 0, answer: "" },
                        ])}
                        style={{
                            padding: "0.75rem",
                            fontSize: "1rem",
                            backgroundColor: "#dc3545",
                            color: "white",
                            border: "none",
                            borderRadius: "4px",
                            cursor: "pointer",
                            transition: "background-color 0.2s",
                            width: "50%",
                        }}
                        onMouseOver={(e) => (e.currentTarget.style.backgroundColor = "#c82333")}
                        onMouseOut={(e) => (e.currentTarget.style.backgroundColor = "#dc3545")}
                    >
                        Cancel
                    </button>
                </div>
            </form>
            {error && (
                <p style={{
                    color: "red",
                    fontSize: "0.9rem",
                    marginTop: "1rem",
                    textAlign: "center",
                }}>
                    {error}
                </p>
            )}
            {successMessage && (
                <p style={{
                    color: "green",
                    fontSize: "0.9rem",
                    marginTop: "1rem",
                    textAlign: "center",
                }}>
                    {successMessage}
                </p>
            )}
        </div>
    );
};

export default SecurityQuestionVerification;