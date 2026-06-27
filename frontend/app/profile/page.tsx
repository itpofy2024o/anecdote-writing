"use client";
import { useEffect, useState } from "react";
// import { useRef } from "react";
import { useAuth } from "../context/authContext";
import "./profile.css";
import { useRouter } from "next/navigation";
import { ThisProfile } from "@/types/Profile";
import axios from "axios";
import jwt from "jsonwebtoken";

interface LastViewFictionNote {
    id: number;
    title: string;
    storyId: number;
    storyTitle: string;
    authorDisplay: string;
}

interface MyWriting {
    id: number;
    title: string;
    storyId: number;
    updatedAt: string;
    createdAt: string;
    wordCount: number;
    live: boolean;
    free: boolean;
    viewCount: number;
    story: {
        title: string;
    } | null;
}

const Profile = () => {
    const { logout, deleteAccount, user, isAuthLoading } = useAuth(); // Use logout and deleteAccount from AuthContext
    const router = useRouter();
    const [kycVerified, setKycVerified] = useState<boolean>(false);
    const [profile, setProfile] = useState<ThisProfile | null>(null);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [lastViewFictionNotes, setLastViewFictionNotes] = useState<LastViewFictionNote[]>([]);
    const [modalLoading, setModalLoading] = useState(false);
    const [modalError, setModalError] = useState<string | null>(null);

    const [isSubActive, setIsSubActive] = useState(false);
    const [ifsubactiveplanid, setifsubactiveplanid] = useState(0);
    const [dayExpire, setDayExpire] = useState("");

    const [myWritings, setMyWritings] = useState<MyWriting[]>([]);
    const [myWritingsLoading, setMyWritingsLoading] = useState(false);

    const fetchSubStatus = async () => {
        try {
            const response = await axios.get("/api/auth/subscription/fetchThou");
            if (response.status === 200) {
                if (process.env.NODE_ENV !== "production") {
                    console.log(response.data)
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

    const dueExpireSub = async () => {
        try {
            await axios.post("/api/auth/subscription/dueAction", { headers: { "Content-Type": "application/json" } })
        } catch (err) {

        }
    }

    const handleLogout = async () => {
        await logout();
        router.push("/auth");
    };

    const fetchKycStatus = async () => {
        try {
            const response = await axios.get("/api/auth/kyc/status");
            setKycVerified(response.data.kycVerified);
        } catch (err) {
            if (process.env.NODE_ENV !== "production") {
                console.error("Failed to fetch KYC status:", err);
            }
        }
    };

    const handleEditing = () => {
        router.push("/security");
    }

    const fetchProfile = async () => {
        setLoading(true);
        try {
            const res = await axios.get("/api/profile/info", { withCredentials: true });
            if (res.status === 200) {
                return res.data;
            }
        } catch (error) {
            return null;
        } finally {
            setLoading(false)
        }
    }

    const fetchLastViewFiction = async () => {
        setModalLoading(true);
        setModalError(null);
        try {
            const response = await axios.get("/api/profile/lastView/fiction", {
                withCredentials: true,
            });
            if (response.status === 200) {
                setLastViewFictionNotes(response.data.notes);
            } else {
                setModalError("Failed to fetch recently viewed notes");
            }
        } catch (error) {
            setModalError(
                error instanceof Error
                    ? error.message
                    : "Error fetching recently viewed notes"
            );
            if (process.env.NODE_ENV !== "production") {
                console.error("Error fetching lastViewFiction:", error);
            }

        } finally {
            setModalLoading(false);
        }
    };

    const fetchMyWritings = async () => {
        setMyWritingsLoading(true);
        try {
            const response = await axios.get("/api/profile/myWritings", {
                withCredentials: true,
            });
            if (response.status === 200) {
                setMyWritings(response.data.notes);
            }
        } catch (error) {
            if (process.env.NODE_ENV !== "production") {
                console.error("Error fetching my writings:", error);
            }
        } finally {
            setMyWritingsLoading(false);
        }
    };

    const openModal = () => {
        setIsModalOpen(true);
        fetchLastViewFiction();
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setLastViewFictionNotes([]);
        setModalError(null);
    };

    const handleNoteClick = (noteId: number, storyId: number) => {
        router.push(`/fiction/collections/${storyId}/notes/${noteId}`);
        closeModal();
    };

    useEffect(() => {
        const init = async () => {
            const pt = await fetchProfile();
            if (pt !== null) {
                setProfile(pt.profile)
                const userId = (jwt.decode(pt.token) as { userId: number }).userId;
                if (jwt.decode(pt.token) != null && userId != null && userId > 0) {
                    fetchKycStatus();
                } else {
                    setProfile(null);
                    router.push("/auth");
                }
            } else {
                router.push("/auth");
            }
        }
        if (user && !isAuthLoading) {
            init()
            fetchMyWritings()
            if (user.isActiveInSub === false) {
                setTimeout(() => {
                    router.push("/subscription")
                }, 60000)
            }
            fetchSubStatus()
            dueExpireSub()
        } else if (!user && !isAuthLoading) {
            router.push("/auth")
        }
    }, [user, router, isAuthLoading]);

    if (loading) {
        return (
            <>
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
                        Loading Profile
                    </div>
                </div>
            </>
        )
    }

    return (
        <div className="profilepage">
            <div className="profile-left">
                <div className="introduction-profile">
                    <h1 style={{ fontSize: "2.5rem" }}>{profile?.display || ""} {kycVerified === true && (
                        <>
                            <div style={{
                                padding: "0.2rem", borderRadius: "10px", border: "0.5px solid black",
                                background: "ghostwhite",
                                color: "black",fontSize: "2.1rem"
                            }}>
                                Verified
                            </div>
                        </>
                    )}</h1>
                    <small> created at {profile?.createdAt.split("T")[0]}</small><br />
                </div>

                <hr style={{ width: "100%", height: "1vh", borderRadius: "15px" }} />

                <div className="profile-actions">
                    <button
                        onClick={handleLogout}
                        className="profile-action logout-btn">
                        Logout
                    </button>
                    <button
                        onClick={handleEditing}
                        className="profile-action edit-btn">
                        Edit
                    </button>
                </div>
            </div>

            <div className="profile-right">
                <div className="right-upper">
                    <button
                        onClick={openModal}
                        style={{
                            padding: "10px 20px",
                            backgroundColor: "rgba(180,220,250,0.25)",
                            border: "none",
                            borderRadius: "4px",
                            cursor: "pointer",
                            fontSize: "16px",
                        }}
                    >
                        Viewed Stories
                    </button>
                </div>

                <div className="right-upper" style={{ flexDirection: "column", alignItems: "center" }}>
                    <h2 style={{ marginBottom: "15px", fontSize: "20px", color: "#333" }}>My Writings</h2>
                    {myWritingsLoading ? (
                        <p>Loading...</p>
                    ) : myWritings.length === 0 ? (
                        <a
                            href="https://nocative.com/fiction"
                            style={{
                                color: "#007bff",
                                textDecoration: "underline",
                                fontSize: "16px",
                            }}
                        >
                            Create now
                        </a>
                    ) : (
                        <div className="my-writings-scroll">
                            <div className="content-grid">
                                {myWritings.map((note) => (
                                    <div
                                        key={note.id}
                                        className="writing-card"
                                        onClick={() => router.push(`/fiction/collections/${note.storyId}/notes/${note.id}`)}
                                    >
                                        <div className="writing-card-header">
                                            <p className="writing-card-title">
                                                {note.title}
                                            </p>
                                            <div className="writing-card-badges">
                                                {note.live && <span className="badge badge-live">Live</span>}
                                                {!note.free && <span className="badge badge-paid">Paid</span>}
                                            </div>
                                        </div>
                                        <p className="writing-card-collection">
                                            {note.story?.title || "No Collection"}
                                        </p>
                                        <div className="writing-card-stats">
                                            <span className="writing-card-stat">
                                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                                                {note.wordCount ?? 0}
                                            </span>
                                            <span className="writing-card-stat">
                                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                                                {note.viewCount ?? 0}
                                            </span>
                                        </div>
                                        <p className="writing-card-date">
                                            {note.updatedAt ? new Date(note.updatedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "N/A"}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
            {isModalOpen && (
                <div
                    style={{
                        position: "fixed",
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        backgroundColor: "rgba(0,0,0,0.5)",
                        display: "flex",
                        justifyContent: "center",
                        alignItems: "center",
                        zIndex: 1000,
                    }}
                >
                    <div
                        style={{
                            backgroundColor: "#fff",
                            padding: "20px",
                            borderRadius: "8px",
                            width: "500px",
                            maxHeight: "80vh",
                            overflowY: "auto",
                            position: "relative",
                        }}
                    >
                        <h2 style={{ margin: "0 0 20px 0", fontSize: "24px" }}>
                            Recently Viewed Notes
                        </h2>
                        <button
                            onClick={closeModal}
                            style={{
                                position: "absolute",
                                top: "10px",
                                right: "10px",
                                padding: "5px 10px",
                                backgroundColor: "#dc3545",
                                color: "white",
                                border: "none",
                                borderRadius: "4px",
                                cursor: "pointer",
                            }}
                        >
                            Close
                        </button>
                        {modalLoading ? (
                            <p>Loading...</p>
                        ) : modalError ? (
                            <p style={{ color: "red" }}>{modalError}</p>
                        ) : lastViewFictionNotes.length === 0 ? (
                            <p>No recently viewed notes.</p>
                        ) : (
                            <div
                                style={{
                                    display: "flex",
                                    flexDirection: "column",
                                    gap: "10px",
                                }}
                            >
                                {[...lastViewFictionNotes]
                                    .reverse()
                                    .map((note) => (
                                        <div
                                            key={note.id}
                                            onClick={() =>
                                                handleNoteClick(
                                                    note.id,
                                                    note.storyId
                                                )
                                            }
                                            style={{
                                                padding: "10px",
                                                border: "1px solid #ccc",
                                                borderRadius: "4px",
                                                cursor: "pointer",
                                                backgroundColor: "#f9f9f9",
                                            }}
                                        >
                                            <p
                                                style={{
                                                    fontWeight: "bold",
                                                    margin: "0 0 5px 0",
                                                }}
                                            >
                                                {note.title}
                                            </p>
                                            <p
                                                style={{
                                                    margin: "0 0 5px 0",
                                                    fontSize: "14px",
                                                }}
                                            >
                                                Collection: {note.storyTitle}
                                            </p>
                                            <p
                                                style={{
                                                    margin: 0,
                                                    fontSize: "14px",
                                                }}
                                            >
                                                Author: {note.authorDisplay}
                                            </p>
                                        </div>
                                    ))}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

export default Profile;
