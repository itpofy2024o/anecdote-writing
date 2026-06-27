"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { useRouter, useParams } from "next/navigation";
import FictionIntroCard from "@/app/components/FictionIntroCard";
import { useNotes } from "@/lib/notes";
import { useAuth } from "@/app/context/authContext";
import { AuthPlanDetailType } from "@/types/User";
import ExpireNotice from "../../../../components/subExpireNotice";
import { Usetheme } from "@/app/context/themeContext";

interface Collection {
    id: number;
    twLim: number;
    title: string;
    description: string | null;
    userId: number;
    author: { display: string };
    genre: string | null;
    labels: { name: string }[];
    likeCount: number;
    indifferentCount: number;
    story_emotion: { like: string | null; indifferent: string | null; userId: number }[];
}

const genres = [
    "romance",
    "scifi",
    "philosophy",
    "political",
    "mythical",
    "poetry",
    "drama",
    "utopian",
    "dystopian",
    "fable",
    "tragedy",
    "comedy",
    "thriller",
    "non_fiction",
];

export default function CollectionNotes() {
    const { user, isAuthLoading } = useAuth();
    const router = useRouter();
    const params = useParams();
    const collectionId = params.collectionId as string;
    const [isShareSupported, setIsShareSupported] = useState(false);
    const [showOptions, setShowOptions] = useState(false);

    const APP_URL = process.env.NODE_ENV === "production" ? process.env.NEXT_PUBLIC_APP_DOMAIN : "http://localhost:3000"

    const API_URL = process.env.NODE_ENV === "production"
        ? process.env.NEXT_PUBLIC_FAST_API_DOMAIN
        : "http://localhost:3050";

    const {
        notes,
        pagination,
        loading,
        error,
        tempFilters,
        sort,
        handleTempFilterChange,
        handleCancelFilters,
        handleReset,
        handleFilterSubmit,
        handleSortChange,
        handlePageChange,
    } = useNotes({
        apiEndpoint: `${API_URL}/api/collections/${collectionId}/notes`,
        storyId: Number(collectionId),
    });

    const { theme } = Usetheme();

    const [showNoteForm, setShowNoteForm] = useState(false);
    const [newNote, setNewNote] = useState({ title: "", text: "", labels: "" });
    const [newNoteTextCount, setNewNoteTextCount] = useState(0);
    const [noteError, setNoteError] = useState<string | null>(null);
    const [userPlan, setUserPlan] = useState<AuthPlanDetailType | null>(null);
    const [freeNote, setFreeNote] = useState<any>();
    const [newTitleThere, setNewTitleThere] = useState<boolean | null>(null);
    const [newTitleHere, setNewTitleHere] = useState<boolean | null>(null);
    const [collection, setCollection] = useState<Collection | null>(null);
    const [collectionError, setCollectionError] = useState<string | null>(null);
    const [isEditingTitle, setIsEditingTitle] = useState(false);
    const [isEditingDescription, setIsEditingDescription] = useState(false);
    const [isEditingGenre, setIsEditingGenre] = useState(false);
    const [isEditingLabels, setIsEditingLabels] = useState(false);
    const [editedTitle, setEditedTitle] = useState("");
    const [editedDescription, setEditedDescription] = useState("");
    const [editedGenre, setEditedGenre] = useState("");
    const [editedLabels, setEditedLabels] = useState("");
    const [originalValues, setOriginalValues] = useState({
        title: "",
        description: "",
        genre: "",
        labels: "",
    });
    const [editError, setEditError] = useState<string | null>(null);
    const [emotion, setEmotion] = useState<"like" | "indifferent" | null>(null);

    const isAuthor = user && collection?.userId === user.userId;
    const totalWordCount = notes.reduce((sum, note) => sum + (note.wordCount || 0), 0);

    const [isSubActive, setIsSubActive] = useState(false);
    const [ifsubactiveplanid, setifsubactiveplanid] = useState(0);
    const [dayExpire, setDayExpire] = useState("");

    const fetchSubStatus = async () => {
        try {
            const response = await axios.get("/api/auth/subscription/fetchThou");
            if (response.status === 200) {
                if (process.env.NODE_ENV !== "production") {
                    console.log(response.data.isActiveSub)
                }
                setIsSubActive(response.data.isActiveSub);
                if (response.data.isActiveSub) {
                    setifsubactiveplanid(response.data.planIID)
                }
                if (response.data.expiresIn) {
                    setDayExpire(response.data.expiresIn)
                }
            }
        } catch (error) {

        } finally {

        }
    };

    useEffect(() => {
        const fetchCollection = async () => {
            try {
                const response = await axios.get(`${API_URL}/api/collections/${collectionId}`);
                if (process.env.NODE_ENV !== "production") {
                    console.log(response.data);
                }
                setCollection(response.data);
                setOriginalValues({
                    title: response.data.title,
                    description: response.data.description || "",
                    genre: response.data.genre || "",
                    labels: response.data.labels.map((l: { name: string }) => l.name).join(", "),
                });
                setEditedTitle(response.data.title);
                setEditedDescription(response.data.description || "");
                setEditedGenre(response.data.genre || "");
                setEditedLabels(response.data.labels.map((l: { name: string }) => l.name).join(", "));
                setCollectionError(null);
                if (user) {
                    const userEmotion = response.data.story_emotion.find((e: { userId: number }) => e.userId === user.userId);
                    if (userEmotion?.like) setEmotion("like");
                    else if (userEmotion?.indifferent) setEmotion("indifferent");
                    else setEmotion(null);
                }
            } catch (err) {
                setCollectionError(
                    axios.isAxiosError(err)
                        ? err.response?.data?.error || "Failed to fetch collection"
                        : "Failed to fetch collection"
                );
            }
        };
        const fetchPlan = async () => {
            try {
                const resp = await axios.get(`${APP_URL}/api/plan/authedOne`)
                setUserPlan(resp.data);
                if (process.env.NODE_ENV !== "production") {
                    console.log(resp.data)
                }
            } catch (err) {
                if (process.env.NODE_ENV !== "production") {
                    console.log("unable to fetch plan of authed")
                }
            }
        }
        const fetchFree = async () => {
            try {
                const resp = await axios.get(`${APP_URL}/api/fiction/collection/${collectionId}/freeCount`)
                setFreeNote(resp.data);
                if (process.env.NODE_ENV !== "production") {
                    console.log(resp.data)
                }
            } catch (err) {
                if (process.env.NODE_ENV !== "production") {
                    console.log("unable to fetch free count")
                }
            }
        }
        fetchCollection();
        fetchFree();
        if (!isAuthLoading && user) {
            fetchPlan();
            fetchSubStatus();
        }
    }, [collectionId, user, isAuthLoading]);

    useEffect(() => {
        setIsShareSupported(!!navigator.share);
    }, []);

    const productUrl = typeof window !== 'undefined' ? window.location.href : '';
    const productTitle = collection ? `top story: ${collection.title}` : 'Trendy Story on Nocative';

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

    const createNote = async () => {
        if (!user || !isAuthor) {
            setNoteError("You are not authorized to create in this collection");
            return;
        }
        if (!newNote.title) {
            setNoteError("Title is required");
            return;
        }
        try {
            const { data: tokenData } = await axios.get("/api/fiction/short");
            const token = tokenData.shortLivedToken;
            if (!token) {
                setNoteError("Authentication failed: token missing");
                return;
            }
            await axios.post(
                `${API_URL}/api/notes/${collectionId}`, {
                title: newNote.title,
                text: newNote.text,
                userId: user.userId,
                labels: newNote.labels,
            }, {
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                }
            });
            setNewNote({ title: "", text: "", labels: "" });
            setNoteError(null);
            setShowNoteForm(false);
            handleReset();
        } catch (err) {
            setNoteError(
                axios.isAxiosError(err)
                    ? err.response?.data?.error || "Failed to create note"
                    : "Failed to create note"
            );
        }
    };

    const deleteCollection = async () => {
        if (!user || !isAuthor) {
            setNoteError("You are not authorized to delete this collection");
            return;
        }
        if (!window.confirm("Are you sure you want to delete this collection and all its notes?")) {
            return;
        }
        try {
            const { data: tokenData } = await axios.get("/api/fiction/short");
            const token = tokenData.shortLivedToken;
            if (!token) {
                return;
            }
            await axios.delete(`${API_URL}/api/collections/${collectionId}`,
                {
                    data: { userId: user.userId }, headers: {
                        Authorization: `Bearer ${token}`,
                    }
                }
            );
            router.push("/fiction");
        } catch (err) {
            setNoteError(
                axios.isAxiosError(err)
                    ? err.response?.data?.error || "Failed to delete collection"
                    : "Failed to delete collection"
            );
        }
    };

    const isNewTitleOk = async (newTitle: string) => {
        if (!user || !isAuthor) {
            return;
        }
        try {
            const resp = await axios.get(`${APP_URL}/api/fiction/${collectionId}/${newTitle}`);
            setNewTitleThere(resp.data.existed);
        } catch (err) {

        }
    }

    const isNewTitleOkInHere = async (newTitle: string) => {
        if (!user || !isAuthor) {
            return;
        }
        try {
            const resp = await axios.get(`${APP_URL}/api/fiction/collection/${collectionId}/${newTitle}/titleThere`);
            setNewTitleHere(resp.data.existed);
        } catch (err) {

        }
    }

    const handleEmotion = async (newEmotion: "like" | "indifferent" | null) => {
        if (!user) {
            setCollectionError("You must be logged in to react to this collection");
            return;
        }
        try {
            const { data: tokenData } = await axios.get("/api/fiction/short");
            const token = tokenData.shortLivedToken;
            if (!token) {
                return;
            }
            const response = await axios.post(`${API_URL}/api/collections/${collectionId}`, {
                userId: user.userId,
                like: newEmotion === "like" ? new Date().toISOString() : null,
                indifferent: newEmotion === "indifferent" ? new Date().toISOString() : null,
            }, {
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                }
            });
            setEmotion(newEmotion);
            setCollection((prev) =>
                prev
                    ? {
                        ...prev,
                        likeCount: response.data.likeCount,
                        indifferentCount: response.data.indifferentCount,
                        story_emotion: prev.story_emotion.map((e) =>
                            e.userId === user.userId
                                ? {
                                    ...e,
                                    like: newEmotion === "like" ? new Date().toISOString() : null,
                                    indifferent: newEmotion === "indifferent" ? new Date().toISOString() : null,
                                }
                                : e
                        ),
                    }
                    : prev
            );
            setCollectionError(null);
        } catch (err) {
            setCollectionError(
                axios.isAxiosError(err)
                    ? err.response?.data?.error || "Failed to record emotion"
                    : "Failed to record emotion"
            );
        }
    };

    const startEditingTitle = () => {
        if (isAuthor) setIsEditingTitle(true);
    };

    const startEditingDescription = () => {
        if (isAuthor) setIsEditingDescription(true);
    };

    const startEditingGenre = () => {
        if (isAuthor) setIsEditingGenre(true);
    };

    const startEditingLabels = () => {
        if (isAuthor) setIsEditingLabels(true);
    };

    const saveEdits = async () => {
        if (!user || !isAuthor) {
            setEditError("You are not authorized to edit this collection");
            return;
        }
        if (!editedTitle) {
            setEditError("Title is required");
            return;
        }
        if (editedGenre && !genres.includes(editedGenre)) {
            setEditError("Invalid genre");
            return;
        }
        try {
            const { data: tokenData } = await axios.get("/api/fiction/short");
            const token = tokenData.shortLivedToken;
            if (!token) {
                setEditError("Authentication failed: token missing");
                return;
            }
            await axios.put(`${API_URL}/api/collections/${collectionId}`, {
                title: editedTitle,
                description: editedDescription || null,
                genre: editedGenre || null,
                labels: editedLabels ? editedLabels.split(",").map((l) => l.trim()) : [],
                userId: user.userId,
            }, {
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                }
            });
            setOriginalValues({
                title: editedTitle,
                description: editedDescription,
                genre: editedGenre,
                labels: editedLabels,
            });
            setEditError(null);
            setIsEditingTitle(false);
            setIsEditingDescription(false);
            setIsEditingGenre(false);
            setIsEditingLabels(false);
            setCollection((prev) =>
                prev
                    ? {
                        ...prev,
                        title: editedTitle,
                        description: editedDescription,
                        genre: editedGenre,
                        labels: editedLabels
                            ? editedLabels.split(",").map((l) => ({ name: l.trim() }))
                            : [],
                    }
                    : prev
            );
            window.location.reload();
        } catch (err) {
            setEditError(
                axios.isAxiosError(err)
                    ? err.response?.data?.error || "Failed to update collection"
                    : "Failed to update collection"
            );
        }
    };

    const cancelEditing = () => {
        setEditedTitle(originalValues.title);
        setEditedDescription(originalValues.description);
        setEditedGenre(originalValues.genre);
        setEditedLabels(originalValues.labels);
        setEditError(null);
        setIsEditingTitle(false);
        setIsEditingDescription(false);
        setIsEditingGenre(false);
        setIsEditingLabels(false);
    };

    const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        if (e.key === "Enter") {
            saveEdits();
        }
    };

    const handleCollectionClick = (id: number, event: React.MouseEvent) => {
        event.stopPropagation();
        router.push(`/fiction/collections/${id}/notes`);
    };

    const handleAuthorClick = (display: string, event: React.MouseEvent) => {
        event.stopPropagation();
        router.push(`/fiction/authors/${display}/notes`);
    };

    // Call isNewTitleOk on every editedTitle change
    useEffect(() => {
        if (isEditingTitle && editedTitle && editedTitle !== originalValues.title) {
            const debounce = setTimeout(() => {
                isNewTitleOk(editedTitle);
            }, 300); // Debounce by 300ms to avoid excessive API calls
            return () => clearTimeout(debounce);
        }
    }, [editedTitle, isEditingTitle]);

    useEffect(() => {
        if (showNoteForm && newNote.title) {
            const debounce = setTimeout(() => {
                isNewTitleOkInHere(newNote.title);
            }, 300); // Debounce by 300ms to avoid excessive API calls
            return () => clearTimeout(debounce);
        }
    }, [showNoteForm, newNote.title]);

    useEffect(() => {
        if (showNoteForm && newNote.text) {
            const debounce = setTimeout(() => {
                setNewNoteTextCount(calculateWordCount(newNote.text));
            }, 300); // Debounce by 300ms to avoid excessive API calls
            return () => clearTimeout(debounce);
        }
    }, [showNoteForm, newNote.text]);

    if (loading || isAuthLoading) {
        return (
            <div
                style={{
                    height: '100vh',
                    width: '100vw',
                    background: 'linear-gradient(135deg, #7c7c7cff 0%, #414141ff 100%)',
                    // background:theme==="light"?"rgba(50,50,50,0.7)":"rgba(215, 215, 215, 0.7)",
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
                    Loading Notes
                </div>
            </div>
        );
    }

    if (error) {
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
                    {error.includes("404") ? "Collection not found" : error}
                </p>
            </div>
        );
    }

    return (
        <>
            <style>
                {`
                    @media (min-width:930px) {
                        main {
                            padding:150px 20px;
                        }
                    }
                    .editable:hover {
                        cursor: pointer;
                    }
                    .editing-field {
                        border: 2px solid #007bff;
                        border-radius: 4px;
                        background-color: #fff;
                    }
                `}
            </style>
            <main
                style={{
                    padding: "8% 20px",
                    margin: "0 auto",
                }}
            >
                {user && isSubActive === true && ifsubactiveplanid !== 0 && dayExpire !== "" && <ExpireNotice dayExpire={dayExpire} planId={ifsubactiveplanid} />}
                <button
                    onClick={() => router.push("/fiction")}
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
                    Back to All Notes
                </button>
                <button style={{
                    padding: "10px 20px",
                    backgroundColor: theme === "light" ? "#89dddf" : "#89dcde",
                    border: "none",
                    borderRadius: "5px",
                    cursor: "pointer",
                    fontSize: "14px",
                    color: theme === "light" ? "white" : "ghostwhite",
                    marginTop: "0.5rem",
                    marginLeft: "2rem"
                }} onClick={handleShare}>
                    Share Story
                </button>
                {!isShareSupported && showOptions && (
                    <div style={{
                        position: "absolute",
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
                <div style={{ marginBottom: "20px" }}>
                    {isEditingTitle ? (
                        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                            <input
                                type="text"
                                value={editedTitle}
                                onChange={(e) => setEditedTitle(e.target.value)}
                                onKeyPress={handleKeyPress}
                                placeholder="Collection Title"
                                className="editing-field"
                                style={{
                                    padding: "8px",
                                    fontSize: "32px",
                                    flex: "1",
                                }}
                                autoFocus
                            />
                            <span className="title-validation">
                                {newTitleThere === true && "❌"} {/* Cross for existing title */}
                                {newTitleThere === false && "✅"} {/* Tick for available title */}
                                {newTitleThere === null && ""} {/* No symbol while checking */}
                            </span>
                            <button
                                onClick={saveEdits}
                                disabled={(newTitleThere === true || newTitleThere === null) && editedTitle === originalValues.title}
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
                        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                            <h1
                                className={isAuthor ? "editable" : ""}
                                style={{
                                    margin: "0 0 10px 0",
                                    fontSize: "32px",
                                    color: theme === "dark" ? "rgb(232, 229, 229)" : "",
                                }}
                                onClick={startEditingTitle}
                            >
                                Collection: {collection?.title || "Untitled Collection"}
                            </h1>
                            {isAuthor && (
                                <button
                                    onClick={startEditingTitle}
                                    style={{
                                        padding: "4px 8px",
                                        fontSize: "14px",
                                        backgroundColor: "#007bff",
                                        color: "white",
                                        border: "none",
                                        borderRadius: "4px",
                                    }}
                                >
                                    Edit
                                </button>
                            )}
                        </div>
                    )}
                    {isEditingTitle && (
                        <>
                            <div>
                                <small>New Title must be unique than other collection title!</small><br />
                                <small>If edited title same as original, save disabled</small>
                            </div>
                        </>
                    )}
                    {collectionError && process.env.NODE_ENV !== "production" && (
                        <p style={{ color: "red", margin: "5px 0", fontSize: "18px" }}>{collectionError}</p>
                    )}
                    {editError && process.env.NODE_ENV !== "production" && (
                        <p style={{ color: "red", margin: "5px 0", fontSize: "18px" }}>{editError}</p>
                    )}
                    {isEditingDescription ? (
                        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginTop: "10px" }}>
                            <textarea
                                value={editedDescription}
                                onChange={(e) => setEditedDescription(e.target.value)}
                                onKeyPress={handleKeyPress}
                                placeholder="Collection Description"
                                className="editing-field"
                                style={{
                                    padding: "8px",
                                    fontSize: "14px",
                                    flex: "1",
                                    minHeight: "60px",
                                    resize: "vertical",
                                }}
                                autoFocus
                            />
                            <button
                                onClick={saveEdits}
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
                            <h6
                                className={isAuthor ? "editable" : ""}
                                style={{
                                    margin: "0",
                                    fontSize: "14px",
                                    color: theme === "dark" ? "rgb(232, 229, 229)" : "",
                                }}
                                onClick={startEditingDescription}
                            >
                                Description: {collection?.description || "No Description"}
                            </h6>
                            {isAuthor && (
                                <button
                                    onClick={startEditingDescription}
                                    style={{
                                        padding: "4px 8px",
                                        fontSize: "14px",
                                        backgroundColor: "#007bff",
                                        color: "white",
                                        border: "none",
                                        borderRadius: "4px",
                                    }}
                                >
                                    Edit
                                </button>
                            )}
                        </div>
                    )}
                    {isEditingGenre ? (
                        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginTop: "10px" }}>
                            <select
                                value={editedGenre}
                                onChange={(e) => setEditedGenre(e.target.value)}
                                className="editing-field"
                                style={{
                                    padding: "8px",
                                    fontSize: "18px",
                                    flex: "1",
                                }}
                                autoFocus
                            >
                                <option value="">Select Genre</option>
                                {genres.map((genre) => (
                                    <option key={genre} value={genre}>
                                        {genre.charAt(0).toUpperCase() + genre.slice(1)}
                                    </option>
                                ))}
                            </select>
                            <button
                                onClick={saveEdits}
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
                            <p
                                className={isAuthor ? "editable" : ""}
                                style={{
                                    margin: "0",
                                    fontSize: "18px",
                                    color: theme === "dark" ? "rgb(232, 229, 229)" : "",
                                }}
                                onClick={startEditingGenre}
                            >
                                {collection?.genre ? `Genre: ${collection.genre.charAt(0).toUpperCase(

                                ) + collection.genre.slice(1)}` : "Genre: None"}
                            </p>
                            {isAuthor && (
                                <button
                                    onClick={startEditingGenre}
                                    style={{
                                        padding: "4px 8px",
                                        fontSize: "14px",
                                        backgroundColor: "#007bff",
                                        color: "white",
                                        border: "none",
                                        borderRadius: "4px",
                                    }}
                                >
                                    Edit
                                </button>
                            )}
                        </div>
                    )}
                    {isEditingLabels ? (
                        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginTop: "10px" }}>
                            <input
                                type="text"
                                value={editedLabels}
                                onChange={(e) => setEditedLabels(e.target.value)}
                                onKeyPress={handleKeyPress}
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
                                onClick={saveEdits}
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
                                className={isAuthor ? "editable" : ""}
                                style={{
                                    margin: "0",
                                    fontSize: "18px",
                                }}
                                onClick={startEditingLabels}
                            >
                                {collection?.labels && collection.labels.length > 0 ? (
                                    <span style={{ display: "flex", flexWrap: "wrap", gap: "5px" }}>
                                        Labels:
                                        {collection.labels.map((label, index) => (
                                            <span
                                                key={index}
                                                style={{
                                                    backgroundColor: "rgba(234,234,234,0.85)",
                                                    padding: "0px 10px",
                                                    borderRadius: "12px",
                                                    color: isAuthor ? "rgb(69, 69, 69)" : "rgb(12, 12, 12)"
                                                }}
                                            >
                                                {label.name}
                                            </span>
                                        ))}
                                    </span>
                                ) : (
                                    "No Label"
                                )}
                            </div>
                            {isAuthor && (
                                <button
                                    onClick={startEditingLabels}
                                    style={{
                                        padding: "4px 8px",
                                        fontSize: "14px",
                                        backgroundColor: "#007bff",
                                        color: "white",
                                        border: "none",
                                        borderRadius: "4px",
                                    }}
                                >
                                    Edit
                                </button>
                            )}
                        </div>
                    )}
                </div>
                <p style={{ margin: "5px 0", fontSize: "18px" }}>
                    Author: {collection?.author?.display || "Unknown"}
                </p>
                {isAuthor && (
                    <p style={{ margin: "5px 0", fontSize: "18px" }}>
                        Total Word Count: {totalWordCount.toLocaleString()}
                    </p>
                )}
                {/* {isAuthor && ( // reason for collection is becauze it is most relevant not the default value of each subscription
                    <p style={{ margin: "5px 0", fontSize: "18px" }}>
                        Word Count Limit: {collection?.twLim}
                    </p>
                )} */}
                {/* {isAuthor && (
                    <p style={{ margin: "5px 0", fontSize: "18px" }}>
                        Monthly Platform Cut: {userPlan?.thirdRate}%
                    </p>
                )} */}
                {/* {isAuthor && userPlan?.name !== "Exclusive" && (
                    <div style={{ backgroundColor: "rgb(237, 57, 57)", width: "50%", padding: "5px", borderRadius: "5px", color: "floralwhite" }}>
                        <small style={{ margin: "5px 0", fontSize: "17px" }}>
                            Upgrade to Exclusive Plan to take <strong style={{ color: "yellow" }}>99%</strong> of your unlock fee
                        </small>
                        <br />
                        <small style={{ margin: "5px 0", fontSize: "17px" }}>
                            And just spare <strong style={{ color: "yellow" }}>1%</strong> to us
                        </small>
                    </div>
                )} */}
                {/* <p style={{ margin: "5px 0", fontSize: "18px" }}>
                    # of free notes out of all notes: {freeNote?.freeCount} / {notes.length}
                </p> */}
                {user && (
                    <div style={{ display: "flex", gap: "10px", margin: "20px 0" }}>
                        <button
                            onClick={() => handleEmotion(emotion === "like" ? null : "like")}
                            style={{
                                padding: "10px 20px",
                                cursor: "pointer",
                                backgroundColor: emotion === "like" ? "#28a745" : "#6c757d",
                                color: "white",
                                border: "none",
                                borderRadius: "4px",
                                fontSize: "16px",
                            }}
                            title="Like this collection"
                        >
                            Like ({collection?.likeCount || 0})
                        </button>
                        <button
                            onClick={() => handleEmotion(emotion === "indifferent" ? null : "indifferent")}
                            style={{
                                padding: "10px 20px",
                                cursor: "pointer",
                                backgroundColor: emotion === "indifferent" ? "#ffc107" : "#6c757d",
                                color: "white",
                                border: "none",
                                borderRadius: "4px",
                                fontSize: "16px",
                            }}
                            title="Mark as indifferent"
                        >
                            Dislike ({collection?.indifferentCount || 0})
                        </button>
                    </div>
                )}
                {isAuthor && (
                    <div style={{ margin: "20px 0" }}>
                        <button
                            onClick={() => setShowNoteForm(!showNoteForm)}
                            style={{
                                padding: "8px 12px",
                                cursor: "pointer",
                                backgroundColor: "#28a745",
                                color: "white",
                                border: "none",
                                borderRadius: "4px",
                                marginRight: "10px",
                                display: isSubActive === true ? "block" : "none"
                            }}
                        >
                            {showNoteForm ? "Hide Create Note" : "Create Note"}
                        </button>
                        <button
                            onClick={deleteCollection}
                            style={{
                                padding: "8px 12px",
                                cursor: "pointer",
                                backgroundColor: "#dc3545",
                                color: "white",
                                border: "none",
                                borderRadius: "4px",
                                marginTop: "0.5rem"
                            }}
                        >
                            Delete Collection
                        </button>
                        {showNoteForm && (
                            <div
                                style={{
                                    padding: "20px",
                                    border: "1px solid #ccc",
                                    borderRadius: "4px",
                                    marginTop: "10px",
                                    backgroundColor: "#fff",
                                }}
                            >
                                <h2 style={{ margin: "0 0 10px 0", fontSize: "24px", color: theme === "light" ? "" : "black" }}>Create New Note</h2>
                                {noteError && (
                                    <p style={{ color: "red", margin: "5px 0" }}>{noteError}</p>
                                )}
                                <input
                                    type="text"
                                    value={newNote.title}
                                    onChange={(e) => setNewNote({ ...newNote, title: e.target.value })}
                                    placeholder="Note Title"
                                    style={{
                                        width: "100%",
                                        padding: "8px",
                                        marginBottom: "10px",
                                        border: "1px solid #ccc",
                                        borderRadius: "4px",
                                    }}
                                />
                                <span style={{ paddingBottom: "0.2rem", color: theme === "light" ? "" : "black" }}>
                                    {newTitleHere === true && "used by another note in this collection, choose another name please!"} {/* Cross for existing title */}
                                    {newTitleHere === false && "feel free to go with this title"} {/* Tick for available title */}
                                    {newTitleHere === null && ""} {/* No symbol while checking */}
                                </span>
                                <textarea
                                    value={newNote.text}
                                    onChange={(e) => setNewNote({ ...newNote, text: e.target.value })}
                                    placeholder="Note Content"
                                    style={{
                                        width: "100%",
                                        padding: "8px",
                                        marginBottom: "10px",
                                        border: "1px solid #ccc",
                                        borderRadius: "4px",
                                        minHeight: "100px",
                                        resize: "vertical",
                                    }}
                                />
                                <span style={{ color: theme === "light" ? "" : "black" }}>current word count: {newNoteTextCount}</span>
                                {collection && (totalWordCount + newNoteTextCount) > collection?.twLim && (
                                    <>
                                        <div>
                                            <span>the new note word count is currently over the word count limit</span>
                                            <span>please reduce your words here</span>
                                        </div>
                                    </>
                                )}
                                <input
                                    type="text"
                                    value={newNote.labels}
                                    onChange={(e) => setNewNote({ ...newNote, labels: e.target.value })}
                                    placeholder="Labels (comma-separated, e.g., tag1,tag2)"
                                    style={{
                                        width: "100%",
                                        padding: "8px",
                                        marginBottom: "10px",
                                        border: "1px solid #ccc",
                                        borderRadius: "4px",
                                    }}
                                />
                                {collection && (
                                    <button
                                        onClick={createNote}
                                        disabled={
                                            newTitleHere === true || newNote.title === ""
                                            || newNote.text === "" ||
                                            totalWordCount + newNoteTextCount > collection?.twLim || isSubActive === false}
                                        style={{
                                            padding: "8px 12px",
                                            cursor: "pointer",
                                            backgroundColor: "#28a745",
                                            color: "white",
                                            border: "none",
                                            borderRadius: "4px",
                                        }}
                                    >
                                        Create Note
                                    </button>
                                )}
                            </div>
                        )}
                    </div>
                )}
                <div
                    style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: "10px",
                        marginBottom: "20px",
                        alignItems: "center",
                    }}
                >
                    <input
                        type="text"
                        placeholder="Filter by Note Title"
                        value={tempFilters.title}
                        onChange={(e) => handleTempFilterChange("title", e.target.value)}
                        style={{
                            padding: "8px",
                            flex: "1",
                            minWidth: "150px",
                            border: "1px solid #ccc",
                            borderRadius: "4px"
                        }}
                    />
                    <input
                        type="text"
                        placeholder="Labels; by ,"
                        value={tempFilters.labels}
                        onChange={(e) => handleTempFilterChange("labels", e.target.value)}
                        style={{
                            padding: "8px",
                            flex: "1",
                            minWidth: "150px",
                            border: "1px solid #ccc",
                            borderRadius: "4px"
                        }}
                    />
                    <input
                        type="number"
                        placeholder="Min Total Word Count"
                        value={tempFilters.twLim}
                        onChange={(e) => handleTempFilterChange("twLim", e.target.value)}
                        style={{
                            padding: "8px",
                            flex: "1",
                            minWidth: "150px",
                            border: "1px solid #ccc",
                            borderRadius: "4px"
                        }}
                    />
                    <button
                        onClick={handleFilterSubmit}
                        style={{
                            padding: "8px 12px",
                            cursor: "pointer",
                            backgroundColor: "#007bff",
                            color: "white",
                            border: "none",
                            borderRadius: "4px",
                        }}
                    >
                        Submit
                    </button>
                    <button
                        onClick={handleCancelFilters}
                        style={{
                            padding: "8px 12px",
                            cursor: "pointer",
                            backgroundColor: "#6c757d",
                            color: "white",
                            border: "none",
                            borderRadius: "4px",
                        }}
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleReset}
                        style={{
                            padding: "8px 12px",
                            cursor: "pointer",
                            backgroundColor: "#dc3545",
                            color: "white",
                            border: "none",
                            borderRadius: "4px",
                        }}
                    >
                        Reset
                    </button>
                </div>
                <div
                    style={{
                        display: "flex",
                        gap: "10px",
                        marginBottom: "20px",
                    }}
                >
                    <button
                        onClick={() => handleSortChange("title")}
                        style={{
                            padding: "8px 12px",
                            cursor: "pointer",
                        }}
                    >
                        Sort by Title ({sort.sortBy === "title" ? sort.sortOrder : "desc"})
                    </button>
                    <button
                        onClick={() => handleSortChange("popularity")}
                        style={{
                            padding: "8px 12px",
                            cursor: "pointer",
                        }}
                    >
                        Sort by Popularity ({sort.sortBy === "popularity" ? sort.sortOrder : "desc"})
                    </button>
                    <button
                        onClick={() => handleSortChange("createdAt")}
                        style={{
                            padding: "8px 12px",
                            cursor: "pointer",
                        }}
                    >
                        Sort by Created Time ({sort.sortBy === "createdAt" ? sort.sortOrder : "desc"})
                    </button>
                    <button
                        onClick={() => handleSortChange("updatedAt")}
                        style={{
                            padding: "8px 12px",
                            cursor: "pointer",
                        }}
                    >
                        Sort by Updated Time ({sort.sortBy === "updatedAt" ? sort.sortOrder : "desc"})
                    </button>
                </div>
                <div
                    style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "10px",
                    }}
                >
                    {notes.length === 0 ? (
                        <p style={{ fontSize: "24px", textAlign: "center" }}>
                            No Notes Found in This Collection
                        </p>
                    ) : (
                        notes.map((note) => (
                            <FictionIntroCard
                                key={note.id}
                                note={note}
                                collectionId={collectionId}
                                onCollectionClick={handleCollectionClick}
                                onAuthorClick={handleAuthorClick}
                            />
                        ))
                    )}
                </div>
                <div
                    style={{
                        display: "flex",
                        gap: "10px",
                        justifyContent: "center",
                        marginTop: "20px",
                    }}
                >
                    <button
                        onClick={() => handlePageChange(pagination.page - 1)}
                        disabled={pagination.page === 1}
                        style={{
                            padding: "5px 10px",
                            cursor: pagination.page === 1 ? "not-allowed" : "pointer",
                            color: theme === "dark" ? "rgb(255, 255, 255)" : "",
                            backgroundColor: theme === "dark" ? "rgb(14, 14, 14)" : ""
                        }}
                    >
                        Previous
                    </button>
                    <span style={{ padding: "5px 0" }}>
                        Page {pagination.page} of {pagination.totalPages}
                    </span>
                    <button
                        onClick={() => handlePageChange(pagination.page + 1)}
                        disabled={pagination.page === pagination.totalPages}
                        style={{
                            padding: "5px 10px",
                            cursor: pagination.page === pagination.totalPages ? "not-allowed" : "pointer",
                            color: theme === "dark" ? "rgb(255, 255, 255)" : "",
                            backgroundColor: theme === "dark" ? "rgb(14, 14, 14)" : ""
                        }}
                    >
                        Next
                    </button>
                </div>
            </main>
        </>
    );
}