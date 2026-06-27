"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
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
        genre: string;
        author: { display: string };
        story_emotion: { like: string | null }[];
    } | null;
    viewCount: number;
    labels: { name: string }[];
}

interface FictionIntroCardProps {
    note: Note;
    collectionId?: string;
    onCollectionClick?: (id: number, event: React.MouseEvent) => void;
    onAuthorClick?: (username: string, event: React.MouseEvent) => void;
}

export default function FictionIntroCard({
    note,
    collectionId,
    onCollectionClick,
    onAuthorClick,
}: FictionIntroCardProps) {
    const router = useRouter();
    const [hovered, setHovered] = useState(false);

    const handleCardClick = () => {
        if (collectionId) {
            router.push(`/fiction/collections/${collectionId}/notes/${note.id}`);
        } else if (note.story && note.story.id) {
            router.push(`/fiction/collections/${note.story.id}/notes/${note.id}`);
        }
    };

    const isCardClickable = !!collectionId || (note.story && !!note.story.id);

    const handleCollectionClick = (e: React.MouseEvent) => {
        if (note.story && onCollectionClick) {
            onCollectionClick(note.story.id, e);
        }
    };

    const handleAuthorClick = (e: React.MouseEvent) => {
        if (note.story && note.story.author?.display && onAuthorClick) {
            onAuthorClick(note.story.author.display, e);
        }
    };

    const {theme} = Usetheme();

    return (
        <div
            onClick={isCardClickable ? handleCardClick : undefined}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            style={{
                padding: "10px",
                border: "1px solid #ccc",
                cursor: isCardClickable ? "pointer" : "default",
                transition: "background-color 0.3s",
                backgroundColor: hovered && isCardClickable ? "rgba(220,230,240,0.4)" : "transparent",
            }}
        >
            <h3 style={{ margin: "0 0 5px 0" }}>{note.title}</h3>
            <p
                style={{
                    margin: "5px 0",
                    cursor: note.story && onCollectionClick ? "pointer" : "default",
                }}
                onClick={note.story && onCollectionClick ? handleCollectionClick : undefined}
            >
                Collection: {note.story?.title || "No Collection"}
            </p>
            <p
                style={{
                    margin: "5px 0",
                    cursor: note.story && note.story.author?.display && onAuthorClick ? "pointer" : "default",
                }}
                onClick={note.story && note.story.author?.display && onAuthorClick ? handleAuthorClick : undefined}
            >
                Author: {note.story?.author?.display || "Unknown"}
            </p>
            {note.story?.genre && (
                <p style={{ margin: "5px 0" }}>
                    Genre: {note.story.genre.charAt(0).toUpperCase() + note.story.genre.slice(1)}
                </p>
            )}
            <div style={{ margin: "5px 0", fontSize: "14px" }}>
                {note.labels && note.labels.length > 0 ? (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "5px",justifyItems:"center" }}>
                        labels: {note.labels.map((label, index) => (
                            <span
                                key={index}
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
                ) : (
                    <div></div>
                )}
            </div>
            <p style={{ margin: "5px 0" }}>Words: {note.wordCount ?? 0}</p>
            <p style={{ margin: "5px 0" }}>Views: {note.viewCount ?? 0}</p>
            <p style={{ margin: "5px 0" }}>
                Created: {note.createdAt ? new Date(note.createdAt).toLocaleString() : "N/A"}
            </p>
            <p style={{ margin: "5px 0" }}>
                Updated: {note.updatedAt ? new Date(note.updatedAt).toLocaleString() : "N/A"}
            </p>
        </div>
    );
}