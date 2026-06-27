"use client";

import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import FictionIntroCard from "@/app/components/FictionIntroCard";
import { useAuth } from "@/app/context/authContext";
import { AuthPlanDetailType } from "@/types/User";
import ExpireNotice from "../components/subExpireNotice";
import { Usetheme } from "../context/themeContext";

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
        story_emotion: { like: string | null }[];
        genre: string;
    } | null;
    likeCount: number;
    viewCount: number;
    labels: { name: string }[];
}

interface Collection {
    id: number;
    title: string;
    description: string | null;
    userId: number;
    author: { display: string };
    genre: string | null;
    labels: { name: string }[];
    totalWordCount: number;
    totalLikes: number;
    totalNoteCount: number;
}

interface Pagination {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
}

export default function FictionNoteList() {
    const { user, isAuthLoading } = useAuth();
    const [notes, setNotes] = useState<Note[]>([]);
    const [collections, setCollections] = useState<Collection[]>([]);
    const [pagination, setPagination] = useState<Pagination>({
        page: 1,
        pageSize: 10,
        total: 0,
        totalPages: 1,
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<"notes" | "collections">("notes");
    const [filters, setFilters] = useState({
        title: "",
        author: "",
        genre: "",
        labels: "",
        twLim: "",
        love: "",
    });
    const [tempFilters, setTempFilters] = useState({
        title: "",
        author: "",
        genre: "",
        labels: "",
        twLim: "",
        love: "",
    });
    const [sort, setSort] = useState({ sortBy: "", sortOrder: "" });
    const router = useRouter();
    const [showCollectionForm, setShowCollectionForm] = useState(false);
    const [newCollection, setNewCollection] = useState({
        title: "",
        description: "",
        genre: "",
        labels: "",
    });
    const [userPlan, setUserPlan] = useState<AuthPlanDetailType | null>(null);
    const [thisAuthedAuthorColCount, setThisAuthedAuthorColCount] = useState(0);
    const [collectionError, setCollectionError] = useState<string | null>(null);
    const [collectionNewTitle, setCollectionNewTitle] = useState(false);
    const wsRef = useRef<WebSocket | null>(null);
    const isMountedRef = useRef(true);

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

    const { theme } = Usetheme();

    const API_URL = process.env.NODE_ENV === "production"
        ? process.env.NEXT_PUBLIC_FAST_API_DOMAIN
        : "http://localhost:3050";
    const WS_URL = process.env.NODE_ENV === "production"
        ? process.env.NEXT_PUBLIC_FAST_WSS_DOMAIN || "wss://nocative.com/ink/ws"
        : "ws://localhost:3050/ws";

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

    const APP_URL = process.env.NODE_ENV === "production" ? process.env.NEXT_PUBLIC_APP_DOMAIN : "http://localhost:3000"

    const handleCollectionClick = (id: number, event: React.MouseEvent) => {
        event.stopPropagation();
        router.push(`/fiction/collections/${id}/notes`);
    };

    const handleAuthorClick = (username: string, event: React.MouseEvent) => {
        event.stopPropagation();
        router.push(`/fiction/authors/${username}/notes`);
    };

    const createCollection = async () => {
        if (!user) {
            setCollectionError("You must be logged in to create a collection");
            return;
        }
        if (!newCollection.title) {
            setCollectionError("Title is required");
            return;
        }
        try {
            const labelsArray = newCollection.labels
                ? newCollection.labels.split(",").map((l) => l.trim()).filter((l) => l)
                : [];
            const { data: tokenData } = await axios.get("/api/fiction/short");
            const token = tokenData.shortLivedToken;
            if (!token) {
                return;
            }
            const resp = await axios.post(`${API_URL}/api/collections`, {
                title: newCollection.title,
                description: newCollection.description,
                userId: user.userId,
                genre: newCollection.genre || undefined,
                labels: labelsArray,
            }, {
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                }
            });
            setNewCollection({ title: "", description: "", genre: "", labels: "" });
            setCollectionError(null);
            setShowCollectionForm(false);
            router.push(`/fiction/collections/${resp.data.id}/notes`);
        } catch (err) {
            const errorMessage = axios.isAxiosError(err)
                ? err.response?.data?.error || "Failed to create collection"
                : "Failed to create collection";
            setCollectionError(errorMessage);
            console.error("Error creating collection:", err);
        }
    };

    const goToMyNotes = () => {
        if (user?.publicName) {
            router.push(`/fiction/authors/${user.publicName}/notes`);
        }
    };

    useEffect(() => {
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
        const fetchC = async () => {
            try {
                const resp = await axios.get(`${APP_URL}/api/fiction/authorColCount`)
                setThisAuthedAuthorColCount(resp.data.c);
                if (process.env.NODE_ENV !== "production") {
                    console.log(resp.data)
                }
            } catch (err) {
                if (process.env.NODE_ENV !== "production") {
                    console.log("unable to fetch plan of authed")
                }
            }
        }
        const fetchData = async () => {
            try {
                const params: { [key: string]: string | number } = {
                    page: pagination.page,
                    pageSize: pagination.pageSize,
                };
                if (filters.title) params.title = filters.title.trim();
                if (filters.author) params.author = filters.author.trim();
                if (filters.genre) params.genre = filters.genre;
                if (filters.labels) params.labels = filters.labels.trim();
                if (filters.twLim && activeTab === "notes") params.twLim = filters.twLim;
                if (filters.love && activeTab === "notes") params.love = filters.love;
                if (filters.twLim && activeTab === "collections") params.twLim = filters.twLim;
                if (filters.love && activeTab === "collections") params.love = filters.love;
                if (sort.sortBy) {
                    params.sortBy = sort.sortBy;
                    params.sortOrder = sort.sortOrder;
                }

                const endpoint =
                    activeTab === "notes"
                        ? `${API_URL}/api/notes`
                        : `${API_URL}/api/collections`;
                const response = await axios.get(endpoint, { params });
                if (activeTab === "notes") {
                    if (!response.data.notes) {
                        throw new Error("Invalid response format for notes");
                    }
                    setNotes(response.data.notes);
                    setCollections([]);
                } else {
                    if (!response.data.collections) {
                        throw new Error("Invalid response format for collections");
                    }
                    setCollections(response.data.collections);
                    setNotes([]);
                }
                setPagination(
                    response.data.pagination || {
                        page: 1,
                        pageSize: 10,
                        total: response.data.collections?.length || response.data.notes?.length || 0,
                        totalPages: Math.ceil(
                            (response.data.collections?.length || response.data.notes?.length || 0) / 10
                        ),
                    }
                );
            } catch (error: unknown) {
                const errorMessage = axios.isAxiosError(error)
                    ? error.response?.data?.error || "Failed to fetch data"
                    : error instanceof Error
                        ? error.message
                        : "Failed to fetch data";
                setError(errorMessage);
                console.error("Fetch error:", error);
            } finally {
                setLoading(false);
            }
        };

        const connectWebSocket = () => {
            if (!isMountedRef.current) return;

            // Delay connection to avoid HMR conflicts
            const timeout = setTimeout(() => {
                if (!isMountedRef.current) return;

                wsRef.current = new WebSocket(WS_URL);
                wsRef.current.onopen = () => {
                    console.log("WebSocket opened for FictionNoteList");
                };
                wsRef.current.onmessage = () => {
                    if (isMountedRef.current) {
                        fetchData();
                    }
                };
                wsRef.current.onclose = () => {
                    console.log("WebSocket closed for FictionNoteList");
                    wsRef.current = null;
                };
                wsRef.current.onerror = () => {
                    if (wsRef.current && isMountedRef.current) {
                        wsRef.current.close();
                    }
                };
            }, 100);

            return () => clearTimeout(timeout);
        };

        if (!isAuthLoading) {
            fetchData();
            // fetchC();
            if (user) {
                fetchPlan();
                fetchC();
                fetchSubStatus();
            }
            const cleanupWebSocket = connectWebSocket();
            return () => {
                isMountedRef.current = false;
                if (cleanupWebSocket) cleanupWebSocket(); // Safely invoke cleanupWebSocket
                if (wsRef.current) {
                    wsRef.current.close();
                    wsRef.current = null;
                }
            };
        }

        return () => {
            isMountedRef.current = false;
            if (wsRef.current) {
                wsRef.current.close();
                wsRef.current = null;
            }
        };
    }, [pagination.page, filters, sort, activeTab, isAuthLoading]);

    const handleTempFilterChange = (key: string, value: string) => {
        setTempFilters((prev) => ({ ...prev, [key]: value }));
    };

    const handleCancelFilters = () => {
        setTempFilters({ title: "", author: "", genre: "", labels: "", twLim: "", love: "" });
    };

    const handleReset = () => {
        setFilters({ title: "", author: "", genre: "", labels: "", twLim: "", love: "" });
        setTempFilters({ title: "", author: "", genre: "", labels: "", twLim: "", love: "" });
        setSort({ sortBy: "", sortOrder: "" });
        setPagination((prev) => ({ ...prev, page: 1 }));
        setLoading(true);
    };

    const handleFilterSubmit = () => {
        const trimmedFilters = {
            title: tempFilters.title.trim(),
            author: tempFilters.author.trim(),
            genre: tempFilters.genre,
            labels: tempFilters.labels.trim(),
            twLim: tempFilters.twLim.trim(),
            love: tempFilters.love.trim(),
        };
        if (Number(trimmedFilters.twLim) < 0) {
            setError("Word count filter cannot be negative");
            return;
        }
        if (Number(trimmedFilters.love) < 0) {
            setError("Like filter cannot be negative");
            return;
        }
        setFilters(trimmedFilters);
        setPagination((prev) => ({ ...prev, page: 1 }));
        setLoading(true);
        setError(null);
    };

    const handleSortChange = (sortBy: string) => {
        setSort((prev) => ({
            sortBy,
            sortOrder: prev.sortBy === sortBy && prev.sortOrder === "desc" ? "asc" : "desc",
        }));
        setLoading(true);
    };

    const handlePageChange = (newPage: number) => {
        if (newPage >= 1 && newPage <= pagination.totalPages) {
            setPagination((prev) => ({ ...prev, page: newPage }));
            setLoading(true);
        }
    };

    const isNewTitleOkForNewCol = async (newColTitle: string) => {
        if (!user) {
            return;
        }
        try {
            const resp = await axios.get(`${APP_URL}/api/fiction/new/${newColTitle}`);
            setCollectionNewTitle(resp.data.existed);
            if (process.env.NODE_ENV !== "production") {
                console.log("is new title for new col existed")
                console.log(resp.data)
            }
        } catch (err) {

        }
    }

    useEffect(() => {
        if (showCollectionForm && newCollection.title) {
            const debounce = setTimeout(() => {
                isNewTitleOkForNewCol(newCollection.title);
            }, 300); // Debounce by 300ms to avoid excessive API calls
            return () => clearTimeout(debounce);
        }
    }, [showCollectionForm, newCollection.title]);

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
                    Loading {activeTab === "notes" ? "Notes" : "Collections"}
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
                        fontSize: "44px",
                        textAlign: "center",
                    }}
                >
                    {error}
                </p>
            </div>
        );
    }

    return (
        <div
            style={{
                padding: "8% 20px",
                margin: "0 auto",
            }}
        >
            {user && isSubActive === true && ifsubactiveplanid !== 0 && dayExpire !== "" && <ExpireNotice dayExpire={dayExpire} planId={ifsubactiveplanid} />}
            {user && (
                <div style={{ marginBottom: "20px", display: "flex", flexDirection: "row", gap: "0.5rem" }}>
                    {(userPlan?.ownColLim !== thisAuthedAuthorColCount || userPlan?.ownColLim === null) && isSubActive === true && (
                        <button
                            onClick={() => setShowCollectionForm(!showCollectionForm)}
                            style={{
                                padding: "8px 12px",
                                cursor: "pointer",
                                backgroundColor: "#28a745",
                                color: "white",
                                border: "none",
                                borderRadius: "4px",
                            }}
                        >
                            {showCollectionForm ? "Hide Create Collection" : "Create Collection"}
                        </button>
                    )}
                    {user&&(<button
                        onClick={goToMyNotes}
                        style={{
                            padding: "8px 12px",
                            cursor: "pointer",
                            backgroundColor: "#007bff",
                            color: "white",
                            border: "none",
                            borderRadius: "4px",
                        }}
                    >
                        My Notes
                    </button>)}
                </div>
            )}
            {user && userPlan?.ownColLim === thisAuthedAuthorColCount && (
                <div style={{ display: "flex", flexDirection: "column" }}>
                    <span>you used all your collection limit thereby the create btn is disabled</span>
                    <small>please either upgrade to add more collection limit or delete your old collection</small>
                </div>
            )}
            {showCollectionForm && (
                <div
                    style={{
                        padding: "20px",
                        marginBottom: "0.7rem",
                        border: "1px solid #ccc",
                        borderRadius: "4px",
                        marginTop: "10px",
                        backgroundColor: "#fff",
                    }}
                >
                    <h2 style={{ margin: "0 0 10px 0", fontSize: "24px", color: theme === "dark" ? "black" : "" }}>Create New Collection</h2>
                    {collectionError && process.env.NODE_ENV !== "production" && (
                        <p style={{ color: "red", margin: "5px 0" }}>{collectionError}</p>
                    )}
                    <input
                        type="text"
                        value={newCollection.title}
                        onChange={(e) => setNewCollection({ ...newCollection, title: e.target.value })}
                        placeholder="Collection Title"
                        style={{
                            width: "100%",
                            padding: "8px",
                            marginBottom: "10px",
                            border: "1px solid #ccc",
                            borderRadius: "4px",
                        }}
                    />
                    <p style={{ paddingBottom: "0.2rem", color: theme === "dark" ? "black" : "" }}>
                        {collectionNewTitle === true && "used by another collection in this collection, choose another name please!"} {/* Cross for existing title */}
                        {collectionNewTitle === false && "feel free to go with this title"} {/* Tick for available title */}
                        {collectionNewTitle === null && ""} {/* No symbol while checking */}
                    </p>
                    <textarea
                        value={newCollection.description}
                        onChange={(e) => setNewCollection({ ...newCollection, description: e.target.value })}
                        placeholder="Collection Description"
                        style={{
                            width: "100%",
                            padding: "8px",
                            marginBottom: "10px",
                            border: "1px solid #ccc",
                            borderRadius: "4px",
                            minHeight: "100px",
                        }}
                    />
                    <select
                        value={newCollection.genre}
                        onChange={(e) => setNewCollection({ ...newCollection, genre: e.target.value })}
                        style={{
                            width: "100%",
                            padding: "8px",
                            marginBottom: "10px",
                            border: "1px solid #ccc",
                            borderRadius: "4px",
                        }}
                    >
                        <option value="">Select Genre (Optional)</option>
                        {genres.map((genre) => (
                            <option key={genre} value={genre}>
                                {genre.charAt(0).toUpperCase() + genre.slice(1)}
                            </option>
                        ))}
                    </select>
                    <input
                        type="text"
                        value={newCollection.labels}
                        onChange={(e) => setNewCollection({ ...newCollection, labels: e.target.value })}
                        placeholder="Labels (comma-separated)"
                        style={{
                            width: "100%",
                            padding: "8px",
                            marginBottom: "10px",
                            border: "1px solid #ccc",
                            borderRadius: "4px",
                        }}
                    />
                    {collectionNewTitle !== true && newCollection.title !== "" &&
                        (userPlan?.ownColLim !== thisAuthedAuthorColCount || userPlan?.ownColLim === null) && isSubActive === true && (
                            <>
                                <button
                                    onClick={createCollection}
                                    style={{
                                        padding: "8px 12px",
                                        cursor: "pointer",
                                        backgroundColor: "#28a745",
                                        color: "white",
                                        border: "none",
                                        borderRadius: "4px",
                                        marginRight: "10px",
                                    }}
                                >
                                    Create Collection
                                </button>
                            </>
                        )}
                    <button
                        onClick={() => setShowCollectionForm(false)}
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
                </div>
            )}
            <div style={{ marginBottom: "20px", display: "flex", gap: "10px" }}>
                <button
                    onClick={() => {
                        setActiveTab("notes");
                        setPagination((prev) => ({ ...prev, page: 1 }));
                        setLoading(true);
                    }}
                    style={{
                        padding: "8px 12px",
                        cursor: "pointer",
                        backgroundColor: activeTab === "notes" ? "#007bff" : "#6c757d",
                        color: "white",
                        border: "none",
                        borderRadius: "4px",
                    }}
                    disabled={activeTab === "notes" ? true : false}
                >
                    Notes
                </button>
                <button
                    onClick={() => {
                        setActiveTab("collections");
                        setPagination((prev) => ({ ...prev, page: 1 }));
                        setLoading(true);
                    }}
                    disabled={activeTab === "collections" ? true : false}
                    style={{
                        padding: "8px 12px",
                        cursor: "pointer",
                        backgroundColor: activeTab === "collections" ? "#007bff" : "#6c757d",
                        color: "white",
                        border: "none",
                        borderRadius: "4px",
                    }}
                >
                    Collections
                </button>
            </div>
            <div
                style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "12px",
                    marginBottom: "20px",
                    alignItems: "center",
                }}
            >
                <input
                    type="text"
                    placeholder="Filter by Title"
                    value={tempFilters.title}
                    onChange={(e) => handleTempFilterChange("title", e.target.value)}
                    style={{
                        padding: "8px",
                        flex: "1",
                        minWidth: "150px",
                        border: "1px solid #ccc",
                        borderRadius: "4px",
                    }}
                />
                <input
                    type="text"
                    placeholder="Filter by Author"
                    value={tempFilters.author}
                    onChange={(e) => handleTempFilterChange("author", e.target.value)}
                    style={{
                        padding: "8px",
                        flex: "1",
                        minWidth: "150px",
                        border: "1px solid #ccc",
                        borderRadius: "4px",
                    }}
                />
                <select
                    value={tempFilters.genre}
                    onChange={(e) => handleTempFilterChange("genre", e.target.value)}
                    style={{
                        padding: "8px",
                        flex: "1",
                        minWidth: "150px",
                        border: "1px solid #ccc",
                        borderRadius: "4px",
                        alignSelf: "center"
                    }}
                >
                    <option value="">Select Collection Genre</option>
                    {genres.map((genre) => (
                        <option key={genre} value={genre}>
                            {genre.charAt(0).toUpperCase() + genre.slice(1)}
                        </option>
                    ))}
                </select>
                <input
                    type="text"
                    placeholder="Labels (comma-separated)"
                    value={tempFilters.labels}
                    onChange={(e) => handleTempFilterChange("labels", e.target.value)}
                    style={{
                        padding: "8px",
                        flex: "1",
                        minWidth: "150px",
                        border: "1px solid #ccc",
                        borderRadius: "4px",
                    }}
                />
                <input
                    type="number"
                    placeholder={activeTab === "notes" ? "Min Word Count By Note" : "Min Total Word Count"}
                    value={tempFilters.twLim}
                    min={0}
                    onChange={(e) => handleTempFilterChange("twLim", e.target.value)}
                    style={{
                        padding: "8px",
                        flex: "1",
                        minWidth: "150px",
                        border: "1px solid #ccc",
                        borderRadius: "4px",
                    }}
                />
                {activeTab === "collections" && (
                    <input
                        type="number"
                        placeholder={"Min Total Likes"}
                        value={tempFilters.love}
                        min={0}
                        onChange={(e) => handleTempFilterChange("love", e.target.value)}
                        style={{
                            padding: "8px",
                            flex: "1",
                            minWidth: "150px",
                            border: "1px solid #ccc",
                            borderRadius: "4px",
                        }}
                    />)
                }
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
                        backgroundColor: sort.sortBy === "title" ? "#007bff" : "#6c757d",
                        color: "white",
                        border: "none",
                        borderRadius: "4px",
                    }}
                >
                    Sort by Title ({sort.sortBy === "title" ? sort.sortOrder : "desc"})
                </button>
                {activeTab === "notes" && (
                    <>
                        <button
                            onClick={() => handleSortChange("popularity")}
                            style={{
                                padding: "8px 12px",
                                cursor: "pointer",
                                backgroundColor: sort.sortBy === "popularity" ? "#007bff" : "#6c757d",
                                color: "white",
                                border: "none",
                                borderRadius: "4px",
                            }}
                        >
                            Sort by Popularity ({sort.sortBy === "popularity" ? sort.sortOrder : "desc"})
                        </button>
                        <button
                            onClick={() => handleSortChange("createdAt")}
                            style={{
                                padding: "8px 12px",
                                cursor: "pointer",
                                backgroundColor: sort.sortBy === "createdAt" ? "#007bff" : "#6c757d",
                                color: "white",
                                border: "none",
                                borderRadius: "4px",
                            }}
                        >
                            Sort by Created Time ({sort.sortBy === "createdAt" ? sort.sortOrder : "desc"})
                        </button>
                        <button
                            onClick={() => handleSortChange("updatedAt")}
                            style={{
                                padding: "8px 12px",
                                cursor: "pointer",
                                backgroundColor: sort.sortBy === "updatedAt" ? "#007bff" : "#6c757d",
                                color: "white",
                                border: "none",
                                borderRadius: "4px",
                            }}
                        >
                            Sort by Updated Time ({sort.sortBy === "updatedAt" ? sort.sortOrder : "desc"})
                        </button>
                    </>
                )}
            </div>
            <div
                style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "10px",
                }}
            >
                {activeTab === "notes" && notes.length === 0 && (
                    <p style={{ fontSize: "24px", textAlign: "center" }}>
                        No Notes Match Your Filters
                    </p>
                )}
                {activeTab === "collections" && collections.length === 0 && (
                    <p style={{ fontSize: "24px", textAlign: "center" }}>
                        No Collections Match Your Filters
                    </p>
                )}
                {activeTab === "notes" &&
                    notes.map((note) => (
                        <FictionIntroCard
                            key={note.id}
                            note={note}
                            onCollectionClick={handleCollectionClick}
                            onAuthorClick={handleAuthorClick}
                        />
                    ))}
                {activeTab === "collections" &&
                    collections.map((collection) => (
                        <div
                            key={collection.id}
                            style={{
                                padding: "10px",
                                border: "1px solid #ccc",
                                borderRadius: "4px",
                                cursor: "pointer",
                                backgroundColor: "rgba(220,230,240,0.4)",
                            }}
                            onClick={(e) => handleCollectionClick(collection.id, e)}
                        >
                            <h3 style={{ margin: "0 0 5px 0" }}>{collection.title}</h3>
                            <p style={{ margin: "5px 0" }}>Author: {collection.author.display}</p>
                            {collection.genre && <p style={{ margin: "5px 0" }}>Genre: {collection.genre}</p>}
                            <p style={{ margin: "5px 0" }}>Total Word Count: {collection.totalWordCount}</p>
                            <p style={{ margin: "5px 0" }}>Numbers of Note: {collection.totalNoteCount}</p>
                            <p style={{ margin: "5px 0" }}>Total Likes: {collection.totalLikes}</p>
                            {collection.labels.length > 0 && (
                                <div style={{ display: "flex", gap: "5px", flexWrap: "wrap", marginTop: "5px" }}>
                                    Labels:
                                    {collection.labels.map((label) => (
                                        <span
                                            key={label.name}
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
                            )}
                        </div>
                    ))}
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
                        backgroundColor: theme === "dark" ? "rgb(14, 14, 14)" : "",
                    }}
                >
                    Previous
                </button>
                <span style={{ padding: "8px 0" }}>
                    Page {pagination.page} of {pagination.totalPages}
                </span>
                <button
                    onClick={() => handlePageChange(pagination.page + 1)}
                    disabled={pagination.page === pagination.totalPages}
                    style={{
                        padding: "5px 10px",
                        cursor: pagination.page === pagination.totalPages ? "not-allowed" : "pointer",
                        color: theme === "dark" ? "rgb(255, 255, 255)" : "",
                        backgroundColor: theme === "dark" ? "rgb(14, 14, 14)" : "",
                    }}
                >
                    Next
                </button>
            </div>
        </div>
    );
}
