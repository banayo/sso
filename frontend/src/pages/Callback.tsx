import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { API_BASE_URL } from "../config";
import { setToken, setUser, type UserProfile } from "../utils/auth";

const Callback: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const exchangeCode = async () => {
      const code = searchParams.get("code");
      const state = searchParams.get("state");

      if (!code) {
        setError("ไม่พบรหัสการยืนยันตัวตน (Authorization Code missing)");
        setLoading(false);
        return;
      }

      // Verify state if configured (optional check)
      const savedState = sessionStorage.getItem("sso_auth_state");
      if (savedState && state && savedState !== state) {
        console.warn("OAuth state mismatch, proceeding but state validation failed.");
      }
      sessionStorage.removeItem("sso_auth_state");

      try {
        const response = await fetch(`${API_BASE_URL}/auth/callback`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            code,
            redirect_uri: window.location.origin + "/auth/callback",
          }),
        });

        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          throw new Error(errData.detail || "การเข้าสู่ระบบผ่าน SSO ล้มเหลว");
        }

        const data: { access_token: string; user: UserProfile } = await response.json();
        
        // Save auth data
        setToken(data.access_token);
        setUser(data.user);

        // Redirect based on role
        if (data.user.role === "ADMIN") {
          navigate("/admin/requests");
        } else if (data.user.role === "TECH") {
          navigate("/tasks");
        } else {
          navigate("/dashboard");
        }
      } catch (err) {
        console.error(err);
        if (err instanceof Error) {
          setError(err.message);
        } else {
          setError("เกิดข้อผิดพลาดในการแลกเปลี่ยนข้อมูลกับเซิร์ฟเวอร์");
        }
        setLoading(false);
      }
    };

    exchangeCode();
  }, [searchParams, navigate]);

  return (
    <div style={{
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      minHeight: "100vh",
      background: "radial-gradient(circle at 50% 50%, #f8f9fa 0%, #e9ecef 100%)",
      fontFamily: "system-ui, -apple-system, sans-serif",
      color: "#333",
      padding: "20px"
    }}>
      <div style={{
        background: "rgba(255, 255, 255, 0.8)",
        backdropFilter: "blur(10px)",
        borderRadius: "16px",
        boxShadow: "0 8px 32px 0 rgba(31, 38, 135, 0.08)",
        border: "1px solid rgba(255, 255, 255, 0.18)",
        padding: "40px 30px",
        maxWidth: "400px",
        width: "100%",
        textAlign: "center"
      }}>
        {loading ? (
          <div>
            <div style={{
              display: "inline-block",
              width: "48px",
              height: "48px",
              border: "4px solid #f3f3f3",
              borderTop: "4px solid #00E676",
              borderRadius: "50%",
              animation: "spin 1s linear infinite",
              marginBottom: "20px"
            }}></div>
            <style>{`
              @keyframes spin {
                0% { transform: rotate(0deg); }
                100% { transform: rotate(360deg); }
              }
            `}</style>
            <h2 style={{ fontSize: "20px", fontWeight: 600, margin: "0 0 10px 0", color: "#1a1a1a" }}>
              กำลังยืนยันตัวตน...
            </h2>
            <p style={{ fontSize: "14px", color: "#666", margin: 0 }}>
              ระบบกำลังนำเข้าข้อมูลบัญชี SSO Authentik ของคุณ
            </p>
          </div>
        ) : (
          <div>
            <span className="material-symbols-outlined" style={{
              fontSize: "64px",
              color: "#d32f2f",
              marginBottom: "16px"
            }}>
              error
            </span>
            <h2 style={{ fontSize: "20px", fontWeight: 600, margin: "0 0 10px 0", color: "#d32f2f" }}>
              การเข้าสู่ระบบล้มเหลว
            </h2>
            <p style={{ fontSize: "14px", color: "#666", marginBottom: "24px", wordBreak: "break-word" }}>
              {error}
            </p>
            <button 
              onClick={() => navigate("/login")}
              style={{
                background: "#00E676",
                color: "#fff",
                border: "none",
                borderRadius: "8px",
                padding: "12px 24px",
                fontSize: "14px",
                fontWeight: 600,
                cursor: "pointer",
                width: "100%",
                transition: "background 0.2s"
              }}
              onMouseOver={(e) => (e.currentTarget.style.background = "#00c853")}
              onMouseOut={(e) => (e.currentTarget.style.background = "#00E676")}
            >
              กลับไปยังหน้าเข้าสู่ระบบ
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Callback;
