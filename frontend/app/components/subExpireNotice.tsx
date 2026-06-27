"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  dayExpire: string; // e.g., "1 day" or "5 days"
  planId: number;
};

export default function ExpireNotice({ dayExpire,planId }: Props) {
  const [show, setShow] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (dayExpire !== "") {
      setShow(true);
      const timeout = setTimeout(() => setShow(false), 10000);
      return () => clearTimeout(timeout);
    }
  }, [dayExpire]);

  if (!show) return null;

  const handleRedirect = () => router.push("/subscription");

  return (
    <div
      onClick={handleRedirect}
      style={{
        position: "fixed",
        top: "20px",
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 1000,
        backgroundColor: "#FEF9C3", // light yellow
        border: "1px solid #FDE68A", // yellow border
        color: "#92400E", // dark yellow text
        padding: "12px 16px",
        borderRadius: "8px",
        boxShadow: "0 4px 10px rgba(0,0,0,0.1)",
        maxWidth: "90%",
        cursor: "pointer",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div style={{ fontSize: "14px", fontWeight: 500 }}>
          Your {planId===2?"Basic":planId===3?"Standard":planId===4?"Exclusive":""} subscription expires in <strong>{dayExpire}</strong>. Renew now.
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation();
            setShow(false);
          }}
          style={{
            marginLeft: "12px",
            fontSize: "16px",
            fontWeight: "bold",
            lineHeight: "1",
            background: "none",
            border: "none",
            color: "#92400E",
            cursor: "pointer",
          }}
        >
          ×
        </button>
      </div>
    </div>
  );
}
