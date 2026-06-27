"use client";

import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { useRouter, useParams } from "next/navigation";
import { useAuth } from "@/app/context/authContext";
import debounce from "lodash.debounce";
import { useNotes } from "@/lib/notes";
import { Usetheme } from "@/app/context/themeContext";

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
        author: { username: string };
        story_emotion: { like: string | null }[];
        twLim: number;
    };
    likeCount: number;
    viewCount: number;
    labels: { name: string }[];
}

const calculateWordCount = (text: string) => {
    if (!text) return 0;
    const cleanText = text
        .replace(/#{1,6}\s*/g, '') // Remove headers
        .replace(/[-*+]\s/g, '') // Remove unordered list markers
        .replace(/\d+\.\s/g, '') // Remove ordered list markers
        .replace(/```.*?\n/g, '') // Remove code block opening fence
        .replace(/```/g, '') // Remove closing fence
        .replace(/>/g, '') // Remove quote markers
        .replace(/\/\/\s*/g, ' ') // Remove // comment marker, keep content
        .replace(/`([^`]+)`/g, '$1') // Keep inline code content
        .replace(/[*_~]{1,2}([^*_~]+)[*_~]{1,2}/g, '$1 ') // Keep bold, italic, strikethrough content
        .replace(/#{1,6}/g, '') // Remove standalone headers
        .replace(/[-*+]+/g, '') // Remove standalone list markers
        .replace(/---+/g, '') // Remove horizontal rules
        .replace(/[.,;:!?"'()]+/g, ' ') // Replace punctuation with space
        .replace(/\s+/g, ' ') // Normalize spaces
        .trim();
    const words = cleanText.split(/\s+/).filter(word => word.length > 0);
    return words.length;
};

export default function NoteEditor() {
    const { user, isAuthLoading } = useAuth();
    const [note, setNote] = useState<Note | null>(null);
    const [title, setTitle] = useState("");
    const [text, setText] = useState("");
    const [labels, setLabels] = useState("");
    const [wordCount, setWordCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const router = useRouter();
    const params = useParams();
    const [autoSaveError, setAutoSaveError] = useState<string | null>(null);
    const noteId = params.noteId as string;
    const collectionId = params.collectionId as string;
    const [userId, setUserId] = useState();
    const [isEditingLabels, setIsEditingLabels] = useState(false);
    const [editedLabels, setEditedLabels] = useState("");
    const [checkNewTitle, setCheckNewTitle] = useState<boolean | null>(null);
    const [originalTitle, setOriginalTitle] = useState("");
    // const [userPlan, setUserPlan] = useState<AuthPlanDetailType | null>(null);
    const [isFree, setIsFree] = useState<boolean | null>(null);
    const [freeNoteTC, setFreeNoteTC] = useState<any>(0);

    const API_URL = process.env.NODE_ENV === "production"
        ? process.env.NEXT_PUBLIC_FAST_API_DOMAIN
        : "http://localhost:3050";

    const APP_URL = process.env.NODE_ENV === "production"
        ? process.env.NEXT_PUBLIC_APP_DOMAIN
        : "http://localhost:3000";

    const { theme } = Usetheme()

    const {
        notes,
        setNotes,
    } = useNotes({
        apiEndpoint: `${API_URL}/api/collections/${collectionId}/notes`,
        storyId: Number(collectionId),
    });

    const isAuthor = user && note?.story?.userId === user.userId;
    const totalWordCount = notes.reduce((sum, note) => sum + (note.wordCount || 0), 0);

    const isNewTitleOkInHere = async (newTitle: string) => {
        if (!user || !isAuthor) {
            return;
        }
        const trimmed = newTitle.trim();
        if (!trimmed) {
            setCheckNewTitle(null);
            return;
        }
        try {
            const resp = await axios.get(`${APP_URL}/api/fiction/collection/${collectionId}/${encodeURIComponent(trimmed)}/titleThere`);
            setCheckNewTitle(resp.data.existed);
        } catch (err) {

        }
    }

    const fetchNote = async () => {
        try {
            const { data: tokenData } = await axios.get("/api/fiction/short");
            const token = tokenData.shortLivedToken;
            if (!token) {
                setError("no auth token supplied")
                return;
            }
            const response = await axios.get(`${API_URL}/api/notes/one/${noteId}`, {
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                }
            });
            if (!response.data) {
                throw new Error("Invalid response format");
            }
            if (process.env.NODE_ENV !== "production") {
                console.log(response.data)
            }
            setNote(response.data);
            setLabels(response.data.labels.map((label: { name: any; }) => label.name).join(",") || "")
            setTitle(response.data.title);
            setOriginalTitle(response.data.title);
            setText(response.data.text);
            setUserId(user.userId);
            setWordCount(calculateWordCount(response.data.text));
            if (user && user.userId !== response.data.story?.userId) {
                try {
                    await axios.post(`${API_URL}/api/notes/one/${noteId}/view`, { userId: user.userId },
                        {
                            headers: {
                                "Content-Type": "application/json",
                                Authorization: `Bearer ${token}`,
                            }
                        });
                } catch (viewErr) {
                    console.error("Error recording view:", viewErr);
                }
            }
        } catch (error: unknown) {
            if (axios.isAxiosError(error) && error.response?.status === 404) {
                setError("Note not found. It may have been deleted or never existed.");
            } else {
                setError(error instanceof Error ? error.message : "Failed to fetch note");
            }
            // console.error("Fetch error:", error);
        } finally {
            setLoading(false);
        }
    };

    const autoSaveNote = useCallback(
        debounce(async (data: { title?: string; text?: string, labels?: string }) => {
            if (!data.title && !data.text && !data.labels) return; // Skip empty updates
            if (data.title !== undefined && !data.title.trim()) {
                data = { ...data, title: undefined }; // Don't save empty title
            }
            if (process.env.NODE_ENV !== "production") {
                console.log(data)
            }
            try {
                const { data: tokenData } = await axios.get("/api/fiction/short");
                const token = tokenData.shortLivedToken;
                if (!token) {
                    return;
                }
                if (checkNewTitle === true) {
                    if (note && totalWordCount > note.story.twLim) {
                        const { title, text, ...dataWithoutTT } = data;
                        await axios.patch(`${API_URL}/api/notes/${collectionId}/${noteId}/autosave`, 
                            dataWithoutTT, 
                            { headers: { "Content-Type": "application/json", 
                                Authorization: `Bearer ${token}` } });
                    } else {
                        const { title, ...dataWithoutTitle } = data;
                        await axios.patch(`${API_URL}/api/notes/${collectionId}/${noteId}/autosave`, dataWithoutTitle, { headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` } });
                    }
                } else {
                    if (note && totalWordCount > note.story.twLim) {
                        const { text, ...dataWithoutTTT } = data;
                        await axios.patch(`${API_URL}/api/notes/${collectionId}/${noteId}/autosave`, dataWithoutTTT, { headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` } });
                    } else {
                        await axios.patch(`${API_URL}/api/notes/${collectionId}/${noteId}/autosave`, data, { headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` } });
                    }
                }
                setAutoSaveError(null);
                const newWordCount = calculateWordCount(text);
                setNotes(prevNotes =>
                    prevNotes.map(note =>
                        note.id === Number(noteId) ? { ...note, wordCount: newWordCount } : note
                    )
                );
            } catch (error: unknown) {
                const errorMsg = axios.isAxiosError(error)
                    ? error.response?.data?.error || "Failed to auto-save note"
                    : "Failed to auto-save note";
                console.error("Auto-save error:", error);
                if (axios.isAxiosError(error)) {
                    console.error("Error details:", error.response?.data);
                }
                setAutoSaveError(errorMsg);
            }
        }, 1000),
        [noteId, collectionId, text, setNotes, checkNewTitle]
    );

    const startEditingLabels = () => {
        if (isAuthor) setIsEditingLabels(true);
    };

    const saveNote = async () => {
        try {
            const { data: tokenData } = await axios.get("/api/fiction/short");
            const token = tokenData.shortLivedToken;
            if (!token) {
                return;
            }
            const finalTitle = title.trim() || originalTitle;
            await axios.put(`${API_URL}/api/notes/one/${noteId}`, {
                title: finalTitle,
                text,
                userId
            }, {
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                }
            });
            router.push(`/fiction/collections/${collectionId}/notes/${noteId}`);
        } catch (error: unknown) {
            setError(error instanceof Error ? error.message : "Failed to save note");
            console.error("Save error:", error);
        }
    };

    useEffect(() => {
        const fetchFreCV = async () => {
            try {
                const resp = await axios.get(`${APP_URL}/api/fiction/collection/${collectionId}/freeCount`)
                setFreeNoteTC(resp.data.freeCount);
                if (process.env.NODE_ENV !== "production") {
                    console.log("asd")
                    console.log(resp.data)
                }
            } catch (err) {
                if (process.env.NODE_ENV !== "production") {
                    console.log("unable to fetch free count")
                }
            }
        }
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
        if (!isAuthLoading && user) {
            fetchNote();
            fetchFree();
            fetchFreCV();
        }
    }, [noteId, isAuthLoading, user]);

    useEffect(() => {
        if (!isAuthLoading && !user) {
            router.push('/fiction');
        }
    }, [isAuthLoading, user, router]);

    useEffect(() => {
        if (!isAuthLoading && user && note && note.story?.userId !== user.userId) {
            router.push('/fiction');
        }
    }, [isAuthLoading, user, note, router]);

    useEffect(() => {
        if (note) {
            if (note.title !== title) {
                const debounce = setTimeout(() => {
                    isNewTitleOkInHere(title);
                }, 300); // Debounce by 300ms to avoid excessive API calls
                return () => clearTimeout(debounce);
            }
        }
    }, [title, setTitle]);

    useEffect(() => {
        setWordCount(calculateWordCount(text));
        if (note && (title !== note.title || text !== note.text || labels !== note.labels.map((label: { name: any; }) => label.name).join(",") || "")) {
            autoSaveNote({ title, text, labels });
        }
        return () => {
            autoSaveNote.cancel();
        };
    }, [title, text, labels, autoSaveNote]);

    const preventCopy = (e: React.MouseEvent) => {
        e.preventDefault();
    };

    const saveNewLabels = async () => {
        if (!user || !isAuthor) {
            return;
        }
        try {
            if (labels !== editedLabels) {
                setLabels(editedLabels)
            }
            setIsEditingLabels(false);
            setTimeout(() => {
                window.location.reload()
            }, 1000)
        } catch (err) {
            console.error(err)
        }
    };

    const toggleStatus = async () => {
        if (!user || !isAuthor) {
            return;
        }
        try {
            const resp = await axios.post(
                `${APP_URL}/api/fiction/collection/${collectionId}/toggleState/${noteId}`, { headers: { "Content-Type": "application/json" } })
            setIsFree(resp.data.free);
        } catch (err) {

        }
    };

    const cancelEditing = () => {
        setIsEditingLabels(false);
    };

    if (loading || isAuthLoading) {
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
                        padding: "5rem 0 0 0",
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
                    .allow-select {
                        user-select: auto;
                        -webkit-user-select: auto;
                        -moz-user-select: auto;
                        -ms-user-select: auto;
                    }
                    textarea {
                        width: 100%;
                        min-height: 50vh;
                        padding: 10px;
                        font-size: 16px;
                        border: 1px solid #ccc;
                        borderRadius: 4px;
                        resize: vertical;
                    }
                    select {
                        padding: 8px;
                        margin: 5px 0;
                        font-size: 16px;
                        border: 1px solid #ccc;
                        border-radius: 4px;
                    }
                    .error {
                        color: red;
                        font-size: 14px;
                        margin: 5px 0;
                    }
                `}
            </style>
            <div
                style={{
                    padding: "8% 20px",
                    maxWidth: "800px",
                    margin: "0 auto",
                    minHeight: "100vh",
                }}
                className={isAuthor ? "allow-select" : "no-select"}
                onContextMenu={isAuthor ? undefined : preventCopy}
            >
                <button
                    onClick={() => router.push(`/fiction/collections/${collectionId}/notes/${noteId}`)}
                    style={{
                        padding: "8px 12px",
                        cursor: "pointer",
                        backgroundColor: "#6c757d",
                        color: "white",
                        border: "none",
                        borderRadius: "4px",
                        marginBottom: "20px",
                    }}
                >
                    Cancel
                </button>
                <button
                    onClick={saveNote}
                    disabled={totalWordCount > note?.story?.twLim || !isAuthor}
                    style={{
                        padding: "8px 12px",
                        cursor: "pointer",
                        backgroundColor: "#28a745",
                        color: "white",
                        border: "none",
                        borderRadius: "4px",
                        marginBottom: "20px",
                        marginLeft: "10px",
                    }}
                >
                    Save & Return
                </button>
                {isFree !== null && (
                    <button
                        onClick={toggleStatus}
                        disabled={!isAuthor || freeNoteTC < 4 && isFree === true}
                        style={{
                            padding: "8px 12px",
                            cursor: "pointer",
                            color: freeNoteTC < 4 && isFree === true ? "black" : "white",
                            backgroundColor: freeNoteTC < 4 && isFree === true ? "#eeeeee" : "#32c8f5",
                            border: "none",
                            borderRadius: "4px",
                            marginBottom: "20px",
                            marginLeft: "10px",
                        }}
                    >
                        {isFree === true ? "Free to read" : "premium note"}
                    </button>
                )}
                {totalWordCount > note?.story?.twLim && (
                    <>
                        <div>
                            <span>as current total word {">"} collection upper limit</span>
                            <span>please reduce words or upgrade limit</span>
                        </div>
                    </>
                )}
                <div
                    style={{
                        padding: "20px",
                        border: "1px solid #ccc",
                        borderRadius: "4px",
                        backgroundColor: "#fff",
                    }}
                >
                    {/* {autoSaveError && (
                        <p className="error">Auto-save failed: {autoSaveError}</p>
                    )} */}
                    <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        style={{
                            width: "100%",
                            padding: "10px",
                            fontSize: "32px",
                            marginBottom: "10px",
                            border: "1px solid #ccc",
                            borderRadius: "4px",
                        }}
                        placeholder="Note Title"
                    />
                    {checkNewTitle !== null && (
                        <>
                            <span>
                                {checkNewTitle === true ? "not this title" : "this title is available!"}
                            </span>
                        </>
                    )}
                    {/* <div
                        onClick={() => { startEditingLabels }}
                        style={{ margin: "5px 0", fontSize: "18px" }}
                    >
                        {note.labels && note.labels.length > 0 ? (
                            <div style={{ display: "flex", flexWrap: "wrap", gap: "5px" }}>
                                labels: {note.labels.map((label, index) => (
                                    <span
                                        key={index}
                                        style={{
                                            backgroundColor: "#e0e0e0",
                                            padding: "2px 8px",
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
                    </div> */}
                    {isEditingLabels ? (
                        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginTop: "10px" }}>
                            <input
                                type="text"
                                value={editedLabels}
                                onChange={(e) => setEditedLabels(e.target.value)}
                                placeholder="Labels (comma-separated, e.g., tag1, tag2)"
                                className="editing-field"
                                style={{
                                    padding: "8px",
                                    fontSize: "18px",
                                    flex: "1",
                                }}
                                autoFocus
                            />
                            <button
                                onClick={saveNewLabels}
                                style={{
                                    padding: "8px 12px",
                                    cursor: "pointer",
                                    backgroundColor: "#28a745",
                                    color: "white",
                                    border: "none",
                                    borderRadius: "4px",
                                }}
                                title="Save"
                            >
                                ✔
                            </button>
                            <button
                                onClick={cancelEditing}
                                style={{
                                    padding: "8px 12px",
                                    cursor: "pointer",
                                    backgroundColor: "#dc3545",
                                    color: "white",
                                    border: "none",
                                    borderRadius: "4px",
                                }}
                                title="Cancel"
                            >
                                ✖
                            </button>
                        </div>
                    ) : (
                        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginTop: "10px" }}>
                            <div
                                onClick={startEditingLabels}
                                style={{ margin: "5px 0", fontSize: "18px" }}
                            >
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
                        </div>
                    )}
                    <p style={{ margin: "5px 0", fontSize: "18px", color: "black" }}>Words: {wordCount}</p>
                    {isAuthor && (<p style={{ margin: "5px 0", fontSize: "18px", color: "black" }}>Total word count of this collection: {totalWordCount}</p>)}
                    {isAuthor && (<p style={{ margin: "5px 0", fontSize: "18px", color: "black" }}>Word count limit of this collection: {note.story?.twLim}</p>)}
                    <textarea
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        placeholder="Note Content"
                    />
                </div>
            </div>
        </>
    );
}