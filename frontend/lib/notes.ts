import { useState, useEffect } from "react";
import axios from "axios";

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
        description: string;
        genre: string;
        author: { display: string };
        story_emotion: { like: string | null }[];
    } | null;
    likeCount: number;
    viewCount: number;
    labels: { name: string }[]
}

interface Pagination {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
}

interface UseNotesOptions {
    apiEndpoint: string;
    storyId?: number;
    author?: string;
    excludeAuthorFilter?: boolean;
}

export const useNotes = ({ apiEndpoint, storyId, author, excludeAuthorFilter = false }: UseNotesOptions) => {
    const [notes, setNotes] = useState<Note[]>([]);
    const [pagination, setPagination] = useState<Pagination>({
        page: 1,
        pageSize: 10,
        total: 0,
        totalPages: 1,
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [filters, setFilters] = useState({
        title: "",
        author: "",
        genre: "",
        twLim: "",
        labels: "",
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
    const WS_URL = process.env.NODE_ENV === "production"
        ? process.env.NEXT_PUBLIC_FAST_WSS_DOMAIN || "wss://nocative.com/ink/ws"
        : "ws://localhost:3050/ws";

    const fetchNotes = async () => {
        try {
            const params: { [key: string]: string | number } = {
                page: pagination.page,
                pageSize: pagination.pageSize,
            };
            if (filters.title) params.title = filters.title;
            if (filters.author && !excludeAuthorFilter) params.author = filters.author;
            if (filters.genre) params.genre = filters.genre;
            if (filters.twLim) params.twLim = filters.twLim;
            if (filters.love) params.love = filters.love;
            if (filters.labels) params.labels = filters.labels;
            if (sort.sortBy) {
                params.sortBy = sort.sortBy;
                params.sortOrder = sort.sortOrder;
            }
            if (author && !excludeAuthorFilter) params.author = author;

            const response = await axios.get(apiEndpoint, { params });
            if (!response.data.notes || !response.data.pagination) {
                throw new Error("Invalid response format");
            }
            setNotes(response.data.notes);
            setPagination(response.data.pagination);
        } catch (error: unknown) {
            if (axios.isAxiosError(error) && error.response?.status === 404) {
                setError("Resource not found");
            } else {
                setError(error instanceof Error ? error.message : "Failed to fetch notes");
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        let ws: WebSocket | null = null;
        let retryCount = 0;
        const maxRetries = 5;
        let cleanedUp = false;

        const connectWebSocket = () => {
            if (cleanedUp) return;
            if (retryCount >= maxRetries) {
                // console.error("Max WebSocket retries reached, stopping attempts");
                setError("Failed to connect to real-time updates");
                return;
            }
            ws = new WebSocket(WS_URL);
            ws.onopen = () => {
                retryCount = 0;
            };
            ws.onmessage = (event) => {
                try {
                    const message = JSON.parse(event.data);
                    if (message.type === "noteUpdated") {
                        if (!storyId || message.storyId === storyId) {
                            // console.log("Received note update, refreshing notes");
                            fetchNotes();
                        }
                    }
                } catch (e) {
                    // console.error("Error parsing WebSocket message:", e);
                }
            };
            ws.onclose = () => {
                if (cleanedUp) return;
                // console.log(`WebSocket disconnected, retrying (${retryCount + 1}/${maxRetries})...`);
                retryCount++;
                setTimeout(connectWebSocket, 3000);
            };
            ws.onerror = () => {
                if (ws && !cleanedUp) ws.close();
            };
        };

        const timeout = setTimeout(() => {
            fetchNotes();
            connectWebSocket();
        }, 1000);

        return () => {
            cleanedUp = true;
            clearTimeout(timeout);
            if (ws) ws.close();
        };
    }, [pagination.page, filters, sort, apiEndpoint, storyId, author]);

    const handleTempFilterChange = (key: string, value: string) => {
        setTempFilters((prev) => ({ ...prev, [key]: value }));
    };

    const handleCancelFilters = () => {
        setTempFilters({ title: "", author: "", genre: "", twLim: "", love: "", labels: "" });
    };

    const handleReset = () => {
        setFilters({ title: "", author: "", genre: "", twLim: "", love: "", labels: "" });
        setTempFilters({ title: "", author: "", genre: "", twLim: "", love: "", labels: "" });
        setSort({ sortBy: "", sortOrder: "" });
        setPagination((prev) => ({ ...prev, page: 1 }));
        setLoading(true);
    };

    const handleFilterSubmit = () => {
        setFilters(tempFilters);
        setPagination((prev) => ({ ...prev, page: 1 }));
        setLoading(true);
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

    return {
        notes,
        setNotes,
        pagination,
        loading,
        error,
        filters,
        tempFilters,
        sort,
        handleTempFilterChange,
        handleCancelFilters,
        handleReset,
        handleFilterSubmit,
        handleSortChange,
        handlePageChange,
        excludeAuthorFilter,
    };
};
