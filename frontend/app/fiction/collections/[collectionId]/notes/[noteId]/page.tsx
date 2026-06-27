"use client";

import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { useRouter, useParams } from "next/navigation";
import ReactMarkdown from "react-markdown";
import rehypeSanitize from "rehype-sanitize";
import remarkGfm from "remark-gfm";
import remarkBreaks from "remark-breaks";
import { useAuth } from "@/app/context/authContext";
import { Usetheme } from "@/app/context/themeContext";

// Extend WebSocket interface to include noteId
declare global {
    interface WebSocket {
        noteId?: number;
    }
}

interface Note {
    id: number;
    title: string;
    text: string;
    createdAt: string;
    updatedAt: string;
    wordCount: number;
    live: boolean;
    story: {
        id: number;
        title: string;
        userId: number;
        author: { display: string };
    } | null;
    likeCount: number;
    viewCount: number;
    watchingCount?: number;
    labels: { name: string }[]
}

export default function NoteDetail() {
    const { user, isAuthLoading } = useAuth();
    const [note, setNote] = useState<Note | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isFullScreen, setIsFullScreen] = useState(false);
    const [watchingCount, setWatchingCount] = useState(0);
    const [viewCount, setViewCount] = useState(0);
    const router = useRouter();
    const params = useParams();
    const noteId = params.noteId as string;
    const collectionId = params.collectionId as string;
    const wsRef = useRef<WebSocket | null>(null);
    const retryTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const isMountedRef = useRef(true);
    const wsCleanupRef = useRef(false);
    const [isFree, setIsFree] = useState<boolean | null>(null);

    const { theme } = Usetheme();

    const API_URL = process.env.NODE_ENV === "production"
        ? process.env.NEXT_PUBLIC_FAST_API_DOMAIN
        : "http://localhost:3050";
    const WS_URL = process.env.NODE_ENV === "production"
        ? process.env.NEXT_PUBLIC_FAST_WSS_DOMAIN || "wss://nocative.com/ink/ws"
        : "ws://localhost:3050/ws";

    const [isShareSupported, setIsShareSupported] = useState(false);
    const [showOptions, setShowOptions] = useState(false);

    const APP_URL = process.env.NODE_ENV === "production"
        ? process.env.NEXT_PUBLIC_APP_DOMAIN
        : "http://localhost:3000";

    const fetchFree = async () => {
        try {
            const resp = await axios.get(`${APP_URL}/api/fiction/collection/${collectionId}/isFree/${noteId}`)
            setIsFree(resp.data.ftr);
            if (process.env.NODE_ENV !== "production") {
                console.log(resp.data)
            }
        } catch (err) {
            if (process.env.NODE_ENV !== "production") {
                console.log("unable to fetch isFree")
            }
        }
    }

    const recordLastViewFiction = async () => {
        if (!user) return;
        try {
            const { data: tokenData } = await axios.get("/api/fiction/short");
            const token = tokenData.shortLivedToken;
            if (!token) {
                return;
            }
            await axios.post(`${API_URL}/api/notes/one/${noteId}/lastViewArray`, {
                userId: user.userId,
            }, { headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` } });
        } catch (error) {
            console.error("Error recording last view fiction:", error);
        }
    };

    const fetchNote = async () => {
        try {
            if (isFree===true) {
                const response = await axios.get(`${API_URL}/api/notes/one/${noteId}`);
                if (!response.data) {
                    throw new Error("Invalid response format");
                } setNote(response.data);
            } else {
                const { data: tokenData } = await axios.get("/api/fiction/short");
                const token = tokenData.shortLivedToken;
                if (!token) {
                    return;
                }
                const response = await axios.get(`${API_URL}/api/notes/one/${noteId}`, { headers: { Authorization: `Bearer ${token}` } });
                if (!response.data) {
                    throw new Error("Invalid response format");
                } setNote(response.data);
            }
        } catch (error: unknown) {
            if (axios.isAxiosError(error) && error.response?.status === 404) {
                setError("Note not found. It may have been deleted or never existed.");
            } else {
                setError(error instanceof Error ? error.message : "Failed to fetch note");
            }
            console.error("Fetch error:", error);
        } finally {
            setLoading(false);
        }
    };

    const fetchWatchingCount = async () => {
        if (!user) return;
        try {
            const response = await axios.post(`${API_URL}/api/notes/one/${noteId}/watch`, { headers: { "Content-Type": "application/json" } });
            setWatchingCount(response.data.watchingCount);
        } catch (error) {
            console.error("Error fetching watching count:", error);
        }
    };

    const recordView = async () => {
        if (!user) return;
        try {
            const { data: tokenData } = await axios.get("/api/fiction/short");
            const token = tokenData.shortLivedToken;
            if (!token) {
                return;
            }
            const response = await axios.post(`${API_URL}/api/notes/one/${noteId}/view`,
                { userId: user.userId }, { headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` } });
            setViewCount(response.data.viewCount)
        } catch (error) {
            console.error("Error recording view:", error);
        }
    };

    const isAuthor = user && note?.story?.userId === user.userId;

    const deleteNote = async () => {
        if (!user || !isAuthor) {
            setError("You are not authorized to delete this note");
            return;
        }
        if (!window.confirm("Are you sure about this? Nothing can be returned should you made this.")) {
            return;
        }
        try {
            const { data: tokenData } = await axios.get("/api/fiction/short");
            const token = tokenData.shortLivedToken;
            if (!token) {
                return;
            }
            await axios.delete(`${API_URL}/api/notes/${collectionId}/${noteId}`, {
                data: { userId: Number(user.userId) }, headers: { Authorization: `Bearer ${token}`, }
            });
            router.push(`/fiction/collections/${collectionId}/notes`);
        } catch (error: unknown) {
            setError(error instanceof Error ? error.message : "Failed to delete note");
            console.error("Delete error:", error);
        }
    };

    useEffect(() => {
        let retryCount = 0;
        const maxRetries = 5;
        wsCleanupRef.current = false;

        const connectWebSocket = () => {
            if (!isMountedRef.current || wsCleanupRef.current) return;
            if (retryCount >= maxRetries) {
                console.error("Max WebSocket retries reached, stopping attempts");
                setError("Failed to connect to real-time updates");
                return;
            }
            if (wsRef.current && (wsRef.current.readyState === WebSocket.OPEN || wsRef.current.readyState === WebSocket.CONNECTING)) {
                return; // Prevent creating new connection if one exists or is connecting
            }
            wsRef.current = new WebSocket(WS_URL);
            wsRef.current.onopen = () => {
                if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN && isMountedRef.current && !wsCleanupRef.current) {
                    retryCount = 0;
                    wsRef.current.noteId = Number(noteId);
                    wsRef.current.send(JSON.stringify({ type: "register", noteId: Number(noteId) }));
                }
            };
            wsRef.current.onmessage = (event) => {
                if (!isMountedRef.current) return;
                try {
                    const message = JSON.parse(event.data);
                    if (message.type === "noteUpdated" && message.noteId === Number(noteId)) {
                        fetchNote();
                    } else if (message.type === "watchingCountUpdated" && message.noteId === Number(noteId)) {
                        setWatchingCount(message.watchingCount);
                    }
                } catch (e) {
                    console.error("Error parsing WebSocket message:", e);
                }
            };
            wsRef.current.onclose = () => {
                if (!isMountedRef.current || wsCleanupRef.current) return;
                retryCount++;
                if (retryTimeoutRef.current) clearTimeout(retryTimeoutRef.current);
                retryTimeoutRef.current = setTimeout(connectWebSocket, 3000);
            };
            wsRef.current.onerror = (error) => {
                if (process.env.NODE_ENV !== "production") {
                    console.error("WebSocket error:", error);
                }
                if (wsRef.current && isMountedRef.current && !wsCleanupRef.current) {
                    wsRef.current.close();
                }
            };
        };

        const handleFullscreenChange = () => {
            const isCurrentlyFullScreen = !!document.fullscreenElement;
            setIsFullScreen(isCurrentlyFullScreen);
        };

        fetchFree();
        if (!isAuthLoading && (user || isFree===true)) {
            setTimeout(() => {
                fetchNote();
                recordView();
                // fetchWatchingCount();
                connectWebSocket();
                recordLastViewFiction();
            }, 100);
        }

        document.addEventListener("fullscreenchange", handleFullscreenChange);

        return () => {
            wsCleanupRef.current = true;
            if (retryTimeoutRef.current) {
                clearTimeout(retryTimeoutRef.current);
                retryTimeoutRef.current = null;
            }
            if (wsRef.current) {
                if (wsRef.current.readyState === WebSocket.OPEN) {
                    wsRef.current.send(JSON.stringify({ type: "unregister", noteId: Number(noteId) }));
                }
                wsRef.current.close();
                wsRef.current = null;
            }
            document.removeEventListener("fullscreenchange", handleFullscreenChange);
        };
    }, [noteId, isAuthLoading, user, isFree]);

    useEffect(() => {
        if (!isAuthLoading && isFree===false) {
            router.push('/fiction');
        }
    }, [isAuthLoading, router,isFree]);

    const toggleFullScreen = async () => {
        const elem = document.getElementById("fullscreen-note");
        if (!isFullScreen && elem) {
            try {
                await elem.requestFullscreen();
                setIsFullScreen(true);
            } catch (err) {
                console.error("Failed to enter fullscreen:", err);
            }
        } else if (document.fullscreenElement) {
            try {
                await document.exitFullscreen();
                setIsFullScreen(false);
            } catch (err) {
                console.error("Failed to exit fullscreen:", err);
            }
        }
    };

    useEffect(() => {
        setIsShareSupported(!!navigator.share);
    }, []);

    const productUrl = typeof window !== 'undefined' ? window.location.href : '';
    const productTitle = note ? `the best fiction/non-fiction text: ${note.title}` : 'Trendy Story on Nocative';

    const handleShare = async () => {
        if (isShareSupported) {
            try {
                await navigator.share({
                    title: productTitle,
                    text: 'Check out this product!',
                    url: productUrl,
                });
            } catch (error) {
                // console.error('Share failed:', error);
            }
        } else {
            setShowOptions(!showOptions);
        }
    };

    const shareToWhatsApp = () => {
        const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(`${productTitle} ${productUrl}`)}`;
        window.open(url, '_blank');
        setShowOptions(false); // Close dropdown after sharing
    };

    const shareToTelegram = () => {
        const url = `https://t.me/share/url?url=${encodeURIComponent(productUrl)}&text=${encodeURIComponent(productTitle)}`;
        window.open(url, '_blank');
        setShowOptions(false); // Close dropdown after sharing
    };

    const shareToTwitter = () => {
        const url = `https://x.com/intent/post?url=${encodeURIComponent(productUrl)}&text=${encodeURIComponent(productTitle)}`;
        window.open(url, '_blank');
        setShowOptions(false); // Close dropdown after sharing
    };

    const handleCollectionClick = () => {
        if (note?.story) {
            router.push(`/fiction/collections/${note.story.id}/notes`);
        }
    };

    const handleAuthorClick = () => {
        if (note?.story?.author?.display) {
            router.push(`/fiction/authors/${note.story.author.display}/notes`);
        }
    };

    const preventCopy = (e: React.MouseEvent) => {
        e.preventDefault();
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
                    Loading Note
                </div>
            </div>
        );
    }

    if (error || !note) {
        return (
            <div
                style={{
                    height: "95vh",
                    backgroundColor: "#262626",
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    textAlign: "center",
                }}
            >
                <p
                    style={{
                        padding: "20rem 0 0 0",
                        color: "white",
                        fontSize: "44px",
                        textAlign: "center",
                    }}
                >
                    {error || "Note not found"}
                </p>
            </div>
        );
    }

    return (
        <>
            <style>
                {`
                    @media print {
                        body { visibility: hidden; }
                    }
                    .no-select {
                        user-select: none;
                        -webkit-user-select: none;
                        -moz-user-select: none;
                        -ms-user-select: none;
                    }
                    #fullscreen-note {
                        display: ${isFullScreen ? 'block' : 'none'};
                        position: fixed;
                        top: 0;
                        left: 0;
                        right: 0;
                        bottom: 0;
                        background-color: #fff;
                        padding: 20px;
                        z-index: 1000;
                        overflow-y: auto;
                    }
                `}
            </style>
            <div
                style={{
                    padding: "8% 20px",
                    maxWidth: "800px",
                    color: theme === "light" ? "black" : "black",
                    margin: "0 auto",
                    minHeight: "100vh",
                    display: isFullScreen ? "none" : "block",
                }}
                className="no-select"
                onContextMenu={preventCopy}
            >
                <div style={{ display: "flex", gap: "10px", marginBottom: "20px" }}>
                    <button
                        onClick={() => router.push(`/fiction/collections/${collectionId}/notes`)}
                        style={{
                            padding: "8px 12px",
                            cursor: "pointer",
                            backgroundColor: "#6c757d",
                            color: "white",
                            border: "none",
                            borderRadius: "4px",
                        }}
                    >
                        Back to {note.story?.title || "Collection"}'s List
                    </button>
                    <button
                        onClick={toggleFullScreen}
                        style={{
                            padding: "8px 12px",
                            cursor: "pointer",
                            backgroundColor: "#007bff",
                            color: "white",
                            border: "none",
                            borderRadius: "4px",
                        }}
                    >
                        Enter Full Screen
                    </button>
                    <button style={{
                        padding: "8px 12px",
                        cursor: "pointer",
                        backgroundColor: "#000ccd",
                        color: "white",
                        border: "none",
                        borderRadius: "4px",
                    }} onClick={handleShare}>
                        Share Note
                    </button>
                    {!isShareSupported && showOptions && (
                        <div style={{
                            position: "absolute",
                            left: "15rem",
                            top: "8rem",
                            border: "1px solid #ccc",
                            backgroundColor: "floralwhite",
                            borderRadius: "6px",
                            padding: "8px",
                            marginTop: "3.5px",
                            zIndex: "20"
                        }}>
                            <a style={{
                                display: "block",
                                padding: "4px",
                                textDecoration: "none",
                                color: "#333"
                            }} onClick={shareToWhatsApp}>
                                WhatsApp
                            </a>
                            <a style={{
                                display: "block",
                                padding: "4px",
                                textDecoration: "none",
                                color: "#333"
                            }} onClick={shareToTelegram}>
                                Telegram
                            </a>
                            <a style={{
                                display: "block",
                                padding: "4px",
                                textDecoration: "none",
                                color: "#333"
                            }} onClick={shareToTwitter}>
                                X.com
                            </a>
                        </div>
                    )}
                    {user && isAuthor && (
                        <>
                            <button
                                onClick={() => router.push(`/fiction/collections/${collectionId}/notes/${noteId}/write`)}
                                style={{
                                    padding: "8px 12px",
                                    cursor: "pointer",
                                    backgroundColor: "#ffc107",
                                    color: "black",
                                    border: "none",
                                    borderRadius: "4px",
                                }}
                            >
                                Edit Note
                            </button>
                            <button
                                onClick={deleteNote}
                                style={{
                                    padding: "8px 12px",
                                    cursor: "pointer",
                                    backgroundColor: "#dc3545",
                                    color: "white",
                                    border: "none",
                                    borderRadius: "4px",
                                }}
                            >
                                Delete Note
                            </button>
                        </>
                    )}
                </div>
                <div
                    style={{
                        padding: "20px",
                        border: "1px solid #ccc",
                        borderRadius: "4px",
                        backgroundColor: "#fff",
                    }}
                >
                    <h1 style={{ margin: "0 0 10px 0", fontSize: "32px" }}>{note.title}</h1>
                    <p
                        style={{
                            margin: "5px 0",
                            fontSize: "18px",
                            cursor: note.story ? "pointer" : "default",
                        }}
                        onClick={handleCollectionClick}
                    >
                        Collection: {note.story?.title || "No Collection"}
                    </p>
                    <p
                        style={{
                            margin: "5px 0",
                            fontSize: "18px",
                            cursor: note.story?.author?.display ? "pointer" : "default",
                        }}
                        onClick={handleAuthorClick}
                    >
                        Author: {note.story?.author?.display || "Unknown"}
                    </p>
                    <div style={{ margin: "5px 0", fontSize: "18px" }}>
                        {note.labels && note.labels.length > 0 ? (
                            <div style={{ display: "flex", flexWrap: "wrap", gap: "5px" }}>
                                labels: {note.labels.map((label, index) => (
                                    <span
                                        key={index}
                                        style={{
                                            padding: "0px 8px",
                                            border: theme === "dark" ? "1px #e0e0e0 solid" : "1px rgb(44, 43, 43) solid",
                                            color: theme === "dark" ? "rgb(255, 255, 255)" : "",
                                            borderRadius: "12px",
                                        }}
                                    >
                                        {label.name}
                                    </span>
                                ))}
                            </div>
                        ) : (
                            <div></div>
                        )}
                    </div>
                    <p style={{ margin: "5px 0", fontSize: "18px" }}>Words: {note.wordCount ?? 0}</p>
                    <p style={{ margin: "5px 0", fontSize: "18px" }}>Views: {viewCount ?? 0}</p>
                    {/* <p style={{ margin: "5px 0", fontSize: "18px" }}>Watching: {watchingCount ?? 0}</p> */}
                    <p style={{ margin: "5px 0", fontSize: "18px" }}>
                        Created: {note.createdAt ? new Date(note.createdAt).toLocaleString() : "N/A"}
                    </p>
                    <p style={{ margin: "5px 0", fontSize: "18px" }}>
                        Updated: {note.updatedAt ? new Date(note.updatedAt).toLocaleString() : "N/A"}
                    </p>
                    <div
                        style={{
                            marginTop: "20px",
                            padding: "10px",
                            border: "1px solid #ccc",
                            borderRadius: "4px",
                            backgroundColor: "#f9f9f9",
                            maxHeight: "80vh",
                            overflowY: "auto",
                            position: "relative",
                        }}
                    >
                        <ReactMarkdown
                            remarkPlugins={[remarkGfm, remarkBreaks]}
                            rehypePlugins={[rehypeSanitize]}
                            components={{
                                h1: ({ node, ...props }) => <h1 style={{ fontSize: "28px", margin: "10px 0" }} {...props} />,
                                h2: ({ node, ...props }) => <h2 style={{ fontSize: "24px", margin: "8px 0" }} {...props} />,
                                h3: ({ node, ...props }) => <h3 style={{ fontSize: "20px", margin: "6px 0" }} {...props} />,
                                p: ({ node, ...props }) => <p style={{ fontSize: "16px", margin: "5px 0" }} {...props} />,
                                code: ({ node, className, ...props }) => {
                                    const isInline = !className;
                                    return isInline ? (
                                        <code style={{ backgroundColor: "#f0f0f0", padding: "2px 4px", borderRadius: "3px" }} {...props} />
                                    ) : (
                                        <pre style={{ backgroundColor: "#f0f0f0", padding: "10px", borderRadius: "4px", overflowX: "auto" }}>
                                            <code className={className} {...props} />
                                        </pre>
                                    );
                                },
                                ul: ({ node, ...props }) => <ul style={{ margin: "5px 0", paddingLeft: "20px" }} {...props} />,
                                ol: ({ node, ...props }) => <ol style={{ margin: "5px 0", paddingLeft: "20px" }} {...props} />,
                                li: ({ node, ...props }) => <li style={{ margin: "2px 0" }} {...props} />,
                                strong: ({ node, ...props }) => <strong style={{ fontWeight: "bold" }} {...props} />,
                                em: ({ node, ...props }) => <em style={{ fontStyle: "italic" }} {...props} />,
                                del: ({ node, ...props }) => <del style={{ textDecoration: "line-through" }} {...props} />,
                            }}
                        >
                            {note.text || "No content available"}
                        </ReactMarkdown>
                    </div>
                </div>
            </div>
            <div
                id="fullscreen-note"
                className="no-select"
                onContextMenu={preventCopy}
            >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <h1 style={{ fontSize: "32px", margin: "0 0 20px 0" }}>{note.title}</h1>
                    <button
                        onClick={toggleFullScreen}
                        style={{
                            padding: "8px 12px",
                            cursor: "pointer",
                            backgroundColor: "#6c757d",
                            color: "white",
                            border: "none",
                            borderRadius: "4px",
                        }}
                    >
                        Exit Full Screen
                    </button>
                </div>
                <div style={{ position: "relative" }}>
                    <ReactMarkdown
                        remarkPlugins={[remarkGfm, remarkBreaks]}
                        rehypePlugins={[rehypeSanitize]}
                        components={{
                            h1: ({ node, ...props }) => <h1 style={{ fontSize: "28px", margin: "10px 0" }} {...props} />,
                            h2: ({ node, ...props }) => <h2 style={{ fontSize: "24px", margin: "8px 0" }} {...props} />,
                            h3: ({ node, ...props }) => <h3 style={{ fontSize: "20px", margin: "6px 0" }} {...props} />,
                            p: ({ node, ...props }) => <p style={{ fontSize: "16px", margin: "5px 0" }} {...props} />,
                            code: ({ node, className, ...props }) => {
                                const isInline = !className;
                                return isInline ? (
                                    <code style={{ backgroundColor: "#f0f0f0", padding: "2px 4px", borderRadius: "3px" }} {...props} />
                                ) : (
                                    <pre style={{ backgroundColor: "#f0f0f0", padding: "10px", borderRadius: "4px", overflowX: "auto" }}>
                                        <code className={className} {...props} />
                                    </pre>
                                );
                            },
                            ul: ({ node, ...props }) => <ul style={{ margin: "5px 0", paddingLeft: "20px" }} {...props} />,
                            ol: ({ node, ...props }) => <ol style={{ margin: "5px 0", paddingLeft: "20px" }} {...props} />,
                            li: ({ node, ...props }) => <li style={{ margin: "2px 0" }} {...props} />,
                            strong: ({ node, ...props }) => <strong style={{ fontWeight: "bold" }} {...props} />,
                            em: ({ node, ...props }) => <em style={{ fontStyle: "italic" }} {...props} />,
                            del: ({ node, ...props }) => <del style={{ textDecoration: "line-through" }} {...props} />,
                        }}
                    >
                        {note.text || "No content available"}
                    </ReactMarkdown>
                </div>
            </div>
        </>
    );
}
