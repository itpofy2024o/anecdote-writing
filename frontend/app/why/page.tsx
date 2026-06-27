"use client";
import React, { useEffect, useState } from "react"
import "./pricing.css";
import Link from "next/link";
import axios from "axios";
import { PlanType } from "@/types/User";
// import { MouseEvent } from "react";
import { useAuth } from "../context/authContext";
// import ExpireNotice from "../components/subExpireNotice";

const Pricing = () => {
  const { user, isAuthLoading } = useAuth();

  const [plan, setPlan] = useState<"entry" | "guide" | "companion" | "kick">("companion");
  const [planDetail, setPlanDetail] = useState<PlanType[]>([]);
  const [loading, setLoading] = useState(true);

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

  const fetchAllPlan = async () => {
    try {
      const response = await axios.get("/api/plan");
      if (response.status === 200) {
        setPlanDetail(response.data);
      } else {
      }
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isAuthLoading) {
      fetchAllPlan();
      if (user) {
        fetchSubStatus();
      }
    }
  }, [isAuthLoading]);

  if (loading) {
    return <>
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
          Loading Detail
        </div>
      </div>
    </>
  }

  const pricingPlans = {
    companion: {
      title: "Time-Limited Unlock",
      details: [
        { item: "Author Earnings", value: "95% (x*0.95)" },
        { item: "Platform Cut", value: "5% (x*0.05)" },
        { item: "Duration", value: "1 year access" },
        { item: "Rules", value: "Author cannot edit/delete during unlock period" }
      ]
    },
    kick: {
      title: "Permanent Unlock",
      details: [
        { item: "Author Earnings", value: "90% (x*0.9)" },
        { item: "Platform Cut", value: "10% (x*0.1)" },
        { item: "Access", value: "Lifetime access" },
        { item: "Rules", value: "Author locks content forever, buyer gets lifetime access" }
      ]
    }
  };

  return (
    <div className="page">
      <section className="comparison-table">
        <h2 style={{paddingTop:"5rem"}}>Features and IAP (USD)</h2>

        <div className="comparison-mobile-view">
          <div className="plan-selector">
            <button
              className={plan === "companion" ? "active" : ""}
              onClick={() => setPlan("companion")}
            >
              Time-based
            </button>
            <button
              className={plan === "kick" ? "active" : ""}
              onClick={() => setPlan("kick")}
            >
              Forever
            </button>
          </div>

          <div className="plan-details">
            <h3>{pricingPlans[plan as keyof typeof pricingPlans].title}</h3>
            <table>
              <tbody>
                {pricingPlans[plan as keyof typeof pricingPlans].details.map((detail, index) => (
                  <tr key={index}>
                    <td>{detail.item}</td>
                    <td>{detail.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <small style={{ fontStyle: "italic" }}>For more information on vision, please go to the <Link href="/about" style={{ fontWeight: "bolder" }}>faq section in About</Link></small>
      </section>
      {/* {user && isSubActive===true&&ifsubactiveplanid!==0&&dayExpire!==""&&<ExpireNotice dayExpire={dayExpire} planId={ifsubactiveplanid} />} */}
    </div>
  );
}

export default Pricing;
