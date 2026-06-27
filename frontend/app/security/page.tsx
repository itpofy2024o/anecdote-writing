"use client";
import React, { useEffect
    // ,useState 
} from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/app/context/authContext";
// import axios from "axios";
// import ExpireNotice from "../components/subExpireNotice";

const SecurityPage: React.FC = () => {
    const { user, isAuthLoading } = useAuth();
    const router = useRouter();

    // const [isSubActive, setIsSubActive] = useState(false);
    // const [ifsubactiveplanid, setifsubactiveplanid] = useState(0);
    // const [dayExpire, setDayExpire] = useState("");

    // const fetchSubStatus = async () => {
    //     try {
    //         const response = await axios.get("/api/auth/subscription/fetchThou");
    //         if (response.status === 200) {
    //             if (process.env.NODE_ENV !== "production") {
    //                 console.log(response.data.isActiveSub)
    //             }
    //             setIsSubActive(response.data.isActiveSub);
    //             if (response.data.isActiveSub) {
    //                 setifsubactiveplanid(response.data.planIID)
    //             }
    //             if (response.data.expiresIn) {
    //                 setDayExpire(response.data.expiresIn)
    //             }
    //         }
    //     } catch (error) {

    //     } finally {

    //     }
    // };

    useEffect(() => {
        // if (user && !isAuthLoading) {
        //     fetchSubStatus()
        // }
        if (!user && !isAuthLoading) {
            router.push("/auth");
        }
    }, [user, router, isAuthLoading]);

    const navigateTo = (path: string) => {
        router.push(path);
    };

    return (
        <div style={{
            maxWidth: "600px",
            height: "100vh",
            margin: "0rem auto",
            padding: "2rem",
            textAlign: "center",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
        }}>
            {/* {isSubActive===true&&ifsubactiveplanid!==0&&dayExpire!==""&&<ExpireNotice dayExpire={dayExpire} planId={ifsubactiveplanid} />} */}
            <h1 style={{
                fontSize: "2rem",
                marginBottom: "1.5rem",
            }}>
                Security Settings
            </h1>
            <div style={{
                display: "flex",
                flexDirection: "column",
                gap: "1rem",
                margin: "0 auto",
                maxWidth: "250px"
            }}>
                <button
                    onClick={() => navigateTo("/security/question")}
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
                    Manage Security Questions
                </button>
                <button
                    onClick={() => navigateTo("/security/time-otp/setup")}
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
                    Manage TOTP
                </button>
                <button
                    onClick={() => navigateTo("/security/authentication")}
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
                    Change Display & Password
                </button>
                <button
                    onClick={() => navigateTo("/security/forgot-password")}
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
                    Forgot Password
                </button>
                <button
                    onClick={() => navigateTo("/security/kyc")}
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
                    KYC Verification
                </button>
            </div>
        </div>
    );
};

export default SecurityPage;