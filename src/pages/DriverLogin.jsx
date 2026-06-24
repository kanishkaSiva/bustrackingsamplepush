import React, { useState } from "react";
import axios from "axios";
import govLogo from "../gov_logo.png";

const API = "http://localhost:8001";

function DriverLogin({ onLogin }) {
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [msg, setMsg] = useState("");

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (isRegister) {
        await axios.post(`${API}/api/driver/register`, {
          name: form.name,
          email: form.email,
          password: form.password,
        });
        setMsg("Registered successfully, please login.");
        setIsRegister(false);
      } else {
        const res = await axios.post(`${API}/api/driver/login`, {
          email: form.email,
          password: form.password,
        });
        const { token, driver } = res.data;
        localStorage.setItem("driverToken", token);
        localStorage.setItem("driverInfo", JSON.stringify(driver));
        onLogin(driver);
      }
    } catch (err) {
      setMsg(err.response?.data?.detail || "Error during authentication");
    }
  };

  return (
    <div style={{ maxWidth: 450, margin: "3rem auto", padding: "0 1rem" }}>
      <div className="gov-card" style={{ padding: "2.5rem 2rem", textAlign: "center" }}>
        
        {/* Government Emblem Logo */}
        <img 
          src={govLogo} 
          alt="Ministry Seal" 
          style={{ height: 90, width: 90, marginBottom: "1.25rem", objectFit: "contain" }}
        />
        
        <div style={{ borderBottom: "2px solid var(--accent-gold)", paddingBottom: "1rem", marginBottom: "1.5rem" }}>
          <h2 style={{ fontSize: "1.35rem", letterSpacing: "0.03em", marginBottom: "0.25rem", textTransform: "uppercase" }}>
            {isRegister ? "Personnel Registration" : "Authorized Driver Login"}
          </h2>
          <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", margin: 0, fontWeight: 500 }}>
            {isRegister 
              ? "Transit Operation Network - Request Access Credentials" 
              : "Access Secure Live GPS & Seat Sync System"}
          </p>
        </div>

        <form onSubmit={handleSubmit} style={{ textAlign: "left" }}>
          {isRegister && (
            <div style={{ marginBottom: "0.5rem" }}>
              <label>Full Official Name</label>
              <input
                name="name"
                placeholder="Driver Name"
                value={form.name}
                onChange={handleChange}
                required
              />
            </div>
          )}
          
          <div style={{ marginBottom: "0.5rem" }}>
            <label>Government Email Address</label>
            <input
              name="email"
              type="email"
              placeholder="e.g. driver@nta.gov.in"
              value={form.email}
              onChange={handleChange}
              required
            />
          </div>

          <div style={{ marginBottom: "1.5rem" }}>
            <label>Security Password</label>
            <input
              name="password"
              type="password"
              placeholder="••••••••"
              value={form.password}
              onChange={handleChange}
              required
            />
          </div>

          <button type="submit" className="gov-btn" style={{ width: "100%", padding: "0.75rem", fontSize: "1rem" }}>
            {isRegister ? "Submit Registration Request" : "Authenticate & Sign In"}
          </button>
        </form>

        <div style={{ margin: "1.5rem 0 0.5rem" }}>
          <button 
            onClick={() => {
              setIsRegister((s) => !s);
              setMsg("");
            }} 
            className="gov-btn gov-btn-accent" 
            style={{ width: "100%", padding: "0.5rem", fontSize: "0.85rem" }}
          >
            {isRegister ? "Return to Secure Sign In" : "New Driver? Request Access Account"}
          </button>
        </div>

        {msg && (
          <div style={{ 
            marginTop: "1.25rem", 
            padding: "0.75rem", 
            borderRadius: 6, 
            backgroundColor: msg.includes("successfully") ? "#f0fdf4" : "#fef2f2", 
            border: `1px solid ${msg.includes("successfully") ? "#bbf7d0" : "#fecaca"}` ,
            color: msg.includes("successfully") ? "var(--success-green)" : "var(--danger-red)",
            fontSize: "0.85rem",
            fontWeight: 500
          }}>
            {msg}
          </div>
        )}

        {/* Security Warning Notice */}
        <div className="security-notice">
          <strong>⚠️ SYSTEM SECURITY NOTICE:</strong> This portal is the exclusive property of the National Transit Authority. Unauthorized access, spoofing, or attempts to disrupt live bus tracking services are strictly prohibited under Section 66 of the Information Technology Act. All access details and telemetry sources are recorded and monitored.
        </div>

      </div>
    </div>
  );
}

export default DriverLogin;
