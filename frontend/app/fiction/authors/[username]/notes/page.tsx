"use client";

import { useState, useEffect } from "react";
import axios from "axios";
import { useRouter, useParams } from "next/navigation";
import FictionIntroCard from "@/app/components/FictionIntroCard";
import { useNotes } from "@/lib/notes";
import { Usetheme } from "@/app/context/themeContext";

interface Collection {
    id: number;
    title: string;
    description: string | null;
    userId: number;
    author: { display: string };
    genre: string;
    labels: {name:string}[]
}

interface CollectionPagination {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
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

export default function AuthorNotes() {
    const router = useRouter();
    const params = useParams();
    const display = params.username as string;
    const { theme } = Usetheme();

    const [activeTab, setActiveTab] = useState<"notes" | "collections">("notes");
    const [collections, setCollections] = useState<Collection[]>([]);
    const [collectionPagination, setCollectionPagination] = useState<CollectionPagination>({
        page: 1,
        pageSize: 10,
        total: 0,
        totalPages: 1,
    });
    const [collectionLoading, setCollectionLoading] = useState(true);
    const [collectionError, setCollectionError] = useState<string | null>(null);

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
        apiEndpoint: `${API_URL}/api/notes/author/${display}`,
        author: display,
        excludeAuthorFilter: true,
    });

    const fetchCollections = async (page: number = 1) => {
        try {
            setCollectionLoading(true);
            const params: { [key: string]: string | number } = {
                page,
                pageSize: collectionPagination.pageSize,
            };
            const response = await axios.get(`${API_URL}/api/collections/author/${display}`, { params });
            if (!response.data.collections || !response.data.pagination) {
                throw new Error("Invalid response format");
            }
            setCollections(response.data.collections);
            setCollectionPagination(response.data.pagination);
            setCollectionError(null);
        } catch (error: unknown) {
            const errorMessage = axios.isAxiosError(error) && error.response
                ? error.response.data.error || "Failed to fetch collections"
                : error instanceof Error
                    ? error.message
                    : "Failed to fetch collections";
            setCollectionError(errorMessage);
            console.error("Error fetching collections:", error);
        } finally {
            setCollectionLoading(false);
        }
    };

    useEffect(() => {
        if (activeTab === "collections") {
            fetchCollections(collectionPagination.page);
        }
    }, [activeTab, collectionPagination.page, display]);

    const handleCollectionClick = (id: number, event: React.MouseEvent) => {
        event.stopPropagation();
        router.push(`/fiction/collections/${id}/notes`);
    };

    const handleAuthorClick = (username: string, event: React.MouseEvent) => {
        event.stopPropagation();
        router.push(`/fiction/authors/${username}/notes`);
    };

    const handleCollectionPageChange = (newPage: number) => {
        if (newPage >= 1 && newPage <= collectionPagination.totalPages) {
            setCollectionPagination((prev) => ({ ...prev, page: newPage }));
            setCollectionLoading(true);
        }
    };

    if (loading && activeTab === "notes" || collectionLoading && activeTab === "collections") {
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

    if (error && activeTab === "notes" || collectionError && activeTab === "collections") {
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
                    {activeTab === "notes" && error?.includes("404") ? "Author not found" : error || collectionError}
                </p>
            </div>
        );
    }

    return (
        <div
            style={{
                padding: "8% 20px",
                maxWidth: "1200px",
                margin: "0 auto",
            }}
        >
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
            <h2 style={{ margin: "0 0 20px 0", fontSize: "28px" }}>
                {activeTab === "notes" ? `Notes by ${display}` : `Collections by ${display}`}
            </h2>
            <div style={{ display: "flex", gap: "10px", marginBottom: "20px", width: "100%" }}>
                <button
                    onClick={() => setActiveTab("notes")}
                    style={{
                        padding: "8px 16px",
                        cursor: "pointer",
                        backgroundColor: activeTab === "notes" ? "#007bff" : "#6c757d",
                        color: "white",
                        border: "none",
                        borderRadius: "4px",
                    }}
                >
                    By Notes
                </button>
                <button
                    onClick={() => setActiveTab("collections")}
                    style={{
                        padding: "8px 16px",
                        cursor: "pointer",
                        backgroundColor: activeTab === "collections" ? "#007bff" : "#6c757d",
                        color: "white",
                        border: "none",
                        borderRadius: "4px",
                    }}
                >
                    By Collections
                </button>
            </div>

            {activeTab === "notes" && (
                <>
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
                                padding: "4.4px",
                                flex: "1",
                                minWidth: "150px",
                            }}
                        />
                        <select
                            value={tempFilters.genre}
                            onChange={(e) => handleTempFilterChange("genre", e.target.value)}
                            style={{
                                padding: "4.4px",
                                flex: "1",
                                minWidth: "150px",
                            }}
                        >
                            <option value="">Select Genre</option>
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
                                padding: "4.4px",
                                flex: "1",
                                minWidth: "150px",
                            }}
                        />
                        <input
                            type="number"
                            placeholder="Min Total Word Count"
                            value={tempFilters.twLim}
                            onChange={(e) => handleTempFilterChange("twLim", e.target.value)}
                            style={{
                                padding: "4.4px",
                                flex: "1",
                                minWidth: "150px",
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
                                No Notes Found for This Author
                            </p>
                        ) : (
                            notes.map((note) => (
                                <FictionIntroCard
                                    key={note.id}
                                    note={note}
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
                                color: theme==="dark" ? "rgb(255, 255, 255)" : "",
                                backgroundColor: theme==="dark" ? "rgb(14, 14, 14)":""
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
                                color: theme==="dark" ? "rgb(255, 255, 255)" : "",
                                backgroundColor: theme==="dark" ? "rgb(14, 14, 14)":""
                            }}
                        >
                            Next
                        </button>
                    </div>
                </>
            )}

            {activeTab === "collections" && (
                <>
                    <div
                        style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "10px",
                        }}
                    >
                        {collections.length === 0 ? (
                            <p style={{ fontSize: "24px", textAlign: "center" }}>
                                No Collections Found for This Author
                            </p>
                        ) : (
                            collections.map((collection) => (
                                <div
                                    key={collection.id}
                                    onClick={(e) => handleCollectionClick(collection.id, e)}
                                    style={{
                                        padding: "10px",
                                        border: "1px solid #ccc",
                                        borderRadius: "4px",
                                        cursor: "pointer",
                                        transition: "background-color 0.2s",
                                    }}
                                    // onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#f8f9fa")}
                                    // onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#fff")}
                                >
                                    <h3>{collection.title}</h3>
                                    <p>Author: {collection.author.display}</p>
                                    {collection.genre && (
                                        <p>Genre: {collection.genre.charAt(0).toUpperCase() + collection.genre.slice(1)}</p>
                                    )}
                                    {collection.labels.length > 0 && (
                                        <div style={{ display: "flex", gap: "5px", flexWrap: "wrap" }}>
                                            Labels: {collection.labels.map((label) => (
                                                <span
                                                    key={label.name}
                                                    style={{
                                                        padding: "0px 8px",
                                                        border: theme==="dark" ? "1px #e0e0e0 solid" : "1px rgb(44, 43, 43) solid",
                                                        color: theme==="dark" ? "rgb(255, 255, 255)" : "",
                                                        borderRadius: "12px",
                                                    }}
                                                >
                                                    {label.name}
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                </div>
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
                            onClick={() => handleCollectionPageChange(collectionPagination.page - 1)}
                            disabled={collectionPagination.page === 1}
                            style={{
                                padding: "5px 10px",
                                cursor: collectionPagination.page === 1 ? "not-allowed" : "pointer",
                                color: theme==="dark" ? "rgb(255, 255, 255)" : "",
                                backgroundColor: theme==="dark" ? "rgb(14, 14, 14)":""
                            }}
                        >
                            Previous
                        </button>
                        <span style={{ padding: "5px 0" }}>
                            Page {collectionPagination.page} of {collectionPagination.totalPages}
                        </span>
                        <button
                            onClick={() => handleCollectionPageChange(collectionPagination.page + 1)}
                            disabled={collectionPagination.page === collectionPagination.totalPages}
                            style={{
                                padding: "5px 10px",
                                cursor: collectionPagination.page === collectionPagination.totalPages ? "not-allowed" : "pointer",
                                color: theme==="dark" ? "rgb(255, 255, 255)" : "",
                                backgroundColor: theme==="dark" ? "rgb(14, 14, 14)":""
                            }}
                        >
                            Next
                        </button>
                    </div>
                </>
            )}
        </div>
    );
}