import React, { useState } from "react";
import axios from "axios";
import DriverLogin from "./pages/DriverLogin";
import DriverDashboard from "./pages/DriverDashboard";
import UserDashboard from "./pages/UserDashboard";
import govLogo from "./gov_logo.png";

const API = "http://localhost:8001";

import SeatReservation from "./pages/SeatReservation";

function App() {
  const [driver, setDriver] = useState(
    () => JSON.parse(localStorage.getItem("driverInfo") || "null") || null
  );
  const [view, setView] = useState("user");
  const [emergencyMsg, setEmergencyMsg] = useState("");
  const [selectedBus, setSelectedBus] = useState(null);

  const handleDriverLogin = (d) => {
    setDriver(d);
    localStorage.setItem("driverInfo", JSON.stringify(d));
  };

  const handleDriverLogout = () => {
    setDriver(null);
    localStorage.removeItem("driverInfo");
    localStorage.removeItem("driverToken");
  };

  const triggerEmergency = () => {
    if (!navigator.geolocation) {
      setEmergencyMsg("❌ Geolocation not supported on this device.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const res = await axios.post(`${API}/api/emergency/alert`, {
            userLat: pos.coords.latitude,
            userLng: pos.coords.longitude,
            userName: "Passenger"
          });
          if (res.data.success) {
            setEmergencyMsg(
              `🚨 Alert sent! Hospitals notified: ${res.data.notified.join(", ")}`
            );
          }
        } catch (err) {
          setEmergencyMsg("❌ Failed to send alert. Please call 108 directly.");
        }
        setTimeout(() => setEmergencyMsg(""), 8000);
      },
      () => {
        setEmergencyMsg("❌ Location access denied. Please enable location and try again.");
        setTimeout(() => setEmergencyMsg(""), 5000);
      }
    );
  };

  const handleReserve = (bus) => {
    setSelectedBus(bus);
    setView("reserve");
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>

      {/* Official Government Top Ribbon */}
      <div className="gov-ribbon">
        <div className="gov-ribbon-flag">
          <span className="saffron"></span>
          <span className="white"></span>
          <span className="green"></span>
          <span style={{ marginLeft: "5px" }}>OFFICIAL PORTAL OF THE MINISTRY OF SMART TRANSPORTATION</span>
        </div>
        <div>NTA GOV.IN PORTAL</div>
      </div>

      {/* Main Government Navbar */}
      <nav className="gov-navbar">
        <div className="gov-navbar-brand">
          <img src={govLogo} alt="Government Emblem" className="gov-navbar-logo" />
          <div className="gov-navbar-titles">
            <span className="gov-navbar-title-main">NATIONAL TRANSIT AUTHORITY</span>
            <span className="gov-navbar-title-sub">Smart Bus Agentic Operations Gateway</span>
          </div>
        </div>
        <div className="gov-navbar-actions">
          <button
            className={`gov-nav-btn ${view === "user" ? "active" : ""}`}
            onClick={() => setView("user")}
          >
            User Dashboard
          </button>
          <button
            className={`gov-nav-btn ${view === "driver" ? "active" : ""}`}
            onClick={() => setView("driver")}
          >
            Driver Portal
          </button>

          {/* EMERGENCY BUTTON */}
          <button
            onClick={triggerEmergency}
            style={{
              backgroundColor: "#dc2626",
              color: "white",
              fontWeight: 800,
              fontSize: "0.85rem",
              padding: "0.5rem 1.1rem",
              borderRadius: 6,
              border: "2px solid #ff4444",
              cursor: "pointer",
              letterSpacing: "0.04em",
              animation: "pulse-red 2s infinite",
              whiteSpace: "nowrap"
            }}
          >
            🚨 EMERGENCY
          </button>
        </div>
      </nav>

      {/* Emergency Banner */}
      {emergencyMsg && (
        <div style={{
          backgroundColor: emergencyMsg.includes("sent") ? "#065f46" : "#991b1b",
          color: "white",
          padding: "0.85rem 1.5rem",
          fontWeight: 700,
          fontSize: "0.95rem",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          zIndex: 999
        }}>
          <span>{emergencyMsg}</span>
          <button
            onClick={() => setEmergencyMsg("")}
            style={{ background: "transparent", border: "none", color: "white", fontWeight: "bold", fontSize: "1rem", cursor: "pointer" }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Main content body */}
      <main style={{ flex: 1 }}>
        {view === "user" && <UserDashboard onReserve={handleReserve} />}
        {view === "reserve" && selectedBus && (
          <SeatReservation bus={selectedBus} onBack={() => setView('user')} />
        )}
        {view === "driver" && (
          <>
            {!driver ? (
              <DriverLogin onLogin={handleDriverLogin} />
            ) : (
              <DriverDashboard driver={driver} onLogout={handleDriverLogout} />
            )}
          </>
        )}
      </main>

      {/* Official Government Footer */}
      <footer className="gov-footer">
        <div className="gov-footer-links">
          <a href="#privacy">Privacy Policy</a>
          <a href="#terms">Terms of Service</a>
          <a href="#monitoring">System Status</a>
          <a href="#help">Authorized Support Helpdesk</a>
        </div>
        <p>© 2026 National Transit Authority. All rights reserved. Managed by Department of Information & Space Technologies.</p>
        <p style={{ fontSize: "0.7rem", marginTop: "0.5rem", color: "#475569" }}>
          This is an official government information system. Authorized usage only.
        </p>
      </footer>

      {/* Pulse animation for emergency button */}
      <style>{`
        @keyframes pulse-red {
          0%   { box-shadow: 0 0 0 0 rgba(220, 38, 38, 0.7); }
          70%  { box-shadow: 0 0 0 8px rgba(220, 38, 38, 0); }
          100% { box-shadow: 0 0 0 0 rgba(220, 38, 38, 0); }
        }
      `}</style>

    </div>
  );
}

export default App
