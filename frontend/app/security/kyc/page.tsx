"use client";

import React, { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/app/context/authContext";
import axios from "axios";
import Link from "next/link";

const KycPage: React.FC = () => {
  const { user, isAuthLoading } = useAuth();
  const router = useRouter();

  // Form state
  const [realName, setRealName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [idCardFile, setIdCardFile] = useState<File | null>(null);
  const [idCardPreview, setIdCardPreview] = useState<string | null>(null);
  const [selfieFile, setSelfieFile] = useState<File | null>(null);
  const [selfiePreview, setSelfiePreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isCameraOpen, setIsCameraOpen] = useState<boolean>(false);
  const [kycVerified, setKycVerified] = useState<boolean | null>(null);
  const [hasCamera, setHasCamera] = useState<boolean>(false);
  const [loading, setLoading] = useState(true);

  // Camera refs
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Redirect if not authenticated
  useEffect(() => {
    if (!isAuthLoading && !user) {
      router.push("/auth");
    } else {
      setLoading(false)
    }
  }, [isAuthLoading, user, router]);

  useEffect(() => {
    const checkCamera = async () => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) {
        setHasCamera(false);
        return;
      }
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const hasVideoInput = devices.some(device => device.kind === "videoinput");
        setHasCamera(hasVideoInput);
      } catch (err) {
        if (process.env.NODE_ENV !== "production") {
          console.error("Error checking camera devices:", err);
        }
        setHasCamera(false);
      }
    };
    checkCamera();
  }, []);

  useEffect(() => {
    const fetchKycStatus = async () => {
      try {
        const response = await axios.get("/api/auth/kyc/status");
        setKycVerified(response.data.kycVerified);
      } catch (err) {
        if (process.env.NODE_ENV !== "production") {

          console.error("Failed to fetch KYC status:", err);
        }
        setError("Failed to load KYC status. Please try again.");
      }
    };
    if (user) {
      fetchKycStatus();
    }
  }, [user]);

  // Cleanup camera on unmount
  useEffect(() => {
    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  // Handle ID card file selection
  const handleIdCardChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!["image/png", "image/jpeg"].includes(file.type)) {
        setError("ID card must be a PNG or JPG image.");
        return;
      }
      setIdCardFile(file);
      setIdCardPreview(URL.createObjectURL(file));
      setError(null);
    }
  };

  // Handle selfie file upload
  const handleSelfieUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!["image/png", "image/jpeg"].includes(file.type)) {
        setError("Selfie must be a PNG or JPG image.");
        return;
      }
      setSelfieFile(file);
      setSelfiePreview(URL.createObjectURL(file));
      setError(null);
    }
  };

  // Open camera for selfie
  const openCamera = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
      setError("Camera access not supported")
      return;
    }
    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
      } catch (err) {
        if (process.env.NODE_ENV !== "production") {
          console.warn("front camera failed ", err)
        }
        stream = await navigator.mediaDevices.getUserMedia({ video: true })
      }
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setIsCameraOpen(true);
        setError(null);
      }
    } catch (err: any) {
      let errorMessage = "Failed to access camera. Please ensure camera access is allowed and try again.";
      if (err.name === "NotAllowedError") {
        errorMessage = "Camera access was denied. Please allow camera access in your browser settings.";
      } else if (err.name === "NotFoundError") {
        errorMessage = "No camera found on this device. Please use a device with a camera or upload a selfie.";
      }
      setError(errorMessage);
      if (process.env.NODE_ENV !== "production") {

        console.error("Camera access error:", err);
      }
    }
  };

  // Capture selfie
  const captureSelfie = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => {
          if (blob) {
            const file = new File([blob], `selfie-${Date.now()}.jpg`, { type: "image/jpeg" });
            setSelfieFile(file);
            setSelfiePreview(URL.createObjectURL(file));
            const stream = video.srcObject as MediaStream;
            stream.getTracks().forEach((track) => track.stop());
            setIsCameraOpen(false);
            setError(null);
          }
        }, "image/jpeg");
      }
    }
  };

  // Cancel camera
  const cancelCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
    }
    setIsCameraOpen(false);
    setError(null);
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    if (!realName.trim()) {
      setError("Legal name is required.");
      setIsSubmitting(false);
      return;
    }
    if (!email.trim()) {
      setError("email is required.");
      setIsSubmitting(false);
      return;
    }
    if (!email.trim().endsWith('.net')&&!email.trim().endsWith('.com')&&!email.trim().endsWith('.me')) {
      console.log(!email.trim().endsWith('.com'))
      setError("no .com .net .me found.");
      setIsSubmitting(false);
      return;
    }
    if (!idCardFile) {
      setError("ID card image is required.");
      setIsSubmitting(false);
      return;
    }
    if (!selfieFile) {
      setError("Selfie image is required.");
      setIsSubmitting(false);
      return;
    }

    try {
      const formData = new FormData();
      formData.append("realName", realName);
      formData.append("email", email);
      formData.append("idCard", idCardFile);
      formData.append("selfie", selfieFile);

      const response = await axios.post("/api/auth/kyc/submit", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      if (response.status === 200) {
        router.push("/profile");
      }
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to submit KYC details.");
      if (process.env.NODE_ENV !== "production") {

        console.error("KYC submission error:", err);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isAuthLoading || kycVerified === null || loading) {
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
          Loading, please wait...
        </div>
      </div>
    );
  }

  if (!user) {
    return null; // Redirect handled by useEffect
  }

  if (kycVerified) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-lg p-6 max-w-md w-full text-center">
          <h1 className="text-2xl font-bold mb-4 text-gray-800">KYC Verified</h1>
          <p className="text-gray-600 mb-6">
            Your KYC is verified.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#1F2937', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
      <div style={{ backgroundColor: '#FFFFFF', borderRadius: '0.5rem', boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)', padding: '24px', maxWidth: '28rem', width: '100%' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: '700', marginBottom: '16px', color: '#1F2937' }}>KYC Verification</h1>
        <p style={{ color: '#4B5563', marginBottom: '24px' }}>
          Please provide your legal name, ID card image, and a selfie to complete KYC verification.
        </p>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Legal Name */}
          <div>
            <label htmlFor="realName" style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151' }}>
              Legal Full Name
            </label>
            <input
              type="text"
              id="realName"
              value={realName}
              onChange={(e) => setRealName(e.target.value)}
              placeholder="Enter your full legal name"
              style={{
                marginTop: '4px',
                width: '100%',
                padding: '8px',
                border: '1px solid #D1D5DB',
                borderRadius: '0.375rem',
                outline: 'none',
                transition: 'ring 0.2s',
              }}
              onFocus={(e) => (e.target.style.boxShadow = '0 0 0 2px #3B82F6')}
              onBlur={(e) => (e.target.style.boxShadow = 'none')}
              required
            />
          </div>

          <div>
            <label htmlFor="email" style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151' }}>
              Email ends with .com, .net, and .me
            </label>
            <input
              type="email"
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address"
              style={{
                marginTop: '4px',
                width: '100%',
                padding: '8px',
                border: '1px solid #D1D5DB',
                borderRadius: '0.375rem',
                outline: 'none',
                transition: 'ring 0.2s',
              }}
              onFocus={(e) => (e.target.style.boxShadow = '0 0 0 2px #3B82F6')}
              onBlur={(e) => (e.target.style.boxShadow = 'none')}
              required
            />
          </div>

          {/* ID Card Upload */}
          <div>
            <label htmlFor="idCard" style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151' }}>
              ID Card Image (PNG or JPG)
            </label>
            <input
              type="file"
              id="idCard"
              accept="image/png,image/jpeg"
              onChange={handleIdCardChange}
              style={{ marginTop: '4px', width: '100%', padding: '8px', border: '1px solid #D1D5DB', borderRadius: '0.375rem' }}
            />
            {idCardPreview && (
              <img
                src={idCardPreview}
                alt="ID Card Preview"
                style={{ marginTop: '8px', width: '100%', height: '128px', objectFit: 'contain', borderRadius: '0.375rem' }}
              />
            )}
          </div>

          {/* Selfie Upload or Capture */}
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151' }}>Selfie (PNG or JPG)</label>
            <div style={{ marginTop: '4px', display: 'flex', gap: '8px' }}>
              <input
                type="file"
                id="selfieUpload"
                accept="image/png,image/jpeg"
                onChange={handleSelfieUpload}
                style={{ flex: '1', padding: '8px', border: '1px solid #D1D5DB', borderRadius: '0.375rem' }}
              />
              {hasCamera && !isCameraOpen && !selfiePreview && (
                <button
                  type="button"
                  onClick={openCamera}
                  style={{
                    flex: '1',
                    padding: '8px',
                    backgroundColor: '#3B82F6',
                    color: '#FFFFFF',
                    borderRadius: '0.375rem',
                    border: 'none',
                    cursor: 'pointer',
                  }}
                  onMouseOver={(e) => (e.currentTarget.style.backgroundColor = '#2563EB')}
                  onMouseOut={(e) => (e.currentTarget.style.backgroundColor = '#3B82F6')}
                >
                  Take Selfie
                </button>
              )}
            </div>
            {isCameraOpen && (
              <div style={{ marginTop: '8px' }}>
                <video
                  ref={videoRef}
                  autoPlay
                  style={{ width: '100%', height: '192px', objectFit: 'cover', borderRadius: '0.375rem' }}
                ></video>
                <div style={{ marginTop: '8px', display: 'flex', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={captureSelfie}
                    style={{
                      flex: '1',
                      padding: '8px',
                      backgroundColor: '#10B981',
                      color: '#FFFFFF',
                      borderRadius: '0.375rem',
                      border: 'none',
                      cursor: 'pointer',
                    }}
                    onMouseOver={(e) => (e.currentTarget.style.backgroundColor = '#059669')}
                    onMouseOut={(e) => (e.currentTarget.style.backgroundColor = '#10B981')}
                  >
                    Capture
                  </button>
                  <button
                    type="button"
                    onClick={cancelCamera}
                    style={{
                      flex: '1',
                      padding: '8px',
                      backgroundColor: '#EF4444',
                      color: '#FFFFFF',
                      borderRadius: '0.375rem',
                      border: 'none',
                      cursor: 'pointer',
                    }}
                    onMouseOver={(e) => (e.currentTarget.style.backgroundColor = '#DC2626')}
                    onMouseOut={(e) => (e.currentTarget.style.backgroundColor = '#EF4444')}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
            {selfiePreview && (
              <div style={{ marginTop: '8px' }}>
                <img
                  src={selfiePreview}
                  alt="Selfie Preview"
                  style={{ width: '100%', height: '128px', objectFit: 'contain', borderRadius: '0.375rem' }}
                />
                {hasCamera && (
                  <button
                    type="button"
                    onClick={openCamera}
                    style={{
                      marginTop: '8px',
                      width: '100%',
                      padding: '8px',
                      backgroundColor: '#3B82F6',
                      color: '#FFFFFF',
                      borderRadius: '0.375rem',
                      border: 'none',
                      cursor: 'pointer',
                    }}
                    onMouseOver={(e) => (e.currentTarget.style.backgroundColor = '#2563EB')}
                    onMouseOut={(e) => (e.currentTarget.style.backgroundColor = '#3B82F6')}
                  >
                    Retake Selfie
                  </button>)}
              </div>
            )}
            <canvas ref={canvasRef} style={{ display: 'none' }}></canvas>
          </div>

          {/* Error Message */}
          {error&& process.env.NODE_ENV!=="production"&& <p style={{ color: '#EF4444', fontSize: '0.875rem' }}>{error}</p>}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            style={{
              width: '100%',
              padding: '8px',
              color: '#FFFFFF',
              borderRadius: '0.375rem',
              border: 'none',
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              backgroundColor: isSubmitting ? '#9CA3AF' : '#10B981',
            }}
            onMouseOver={(e) => !isSubmitting && (e.currentTarget.style.backgroundColor = '#059669')}
            onMouseOut={(e) => !isSubmitting && (e.currentTarget.style.backgroundColor = '#10B981')}
          >
            {isSubmitting ? "Submitting..." : "Submit KYC"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default KycPage;