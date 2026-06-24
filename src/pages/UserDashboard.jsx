import React, { useEffect, useState } from "react";
import axios from "axios";
import SeatReservation from "./SeatReservation";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import { Icon } from "leaflet";
import "leaflet/dist/leaflet.css";
import { onBusUpdate } from "../ws";

const API = import.meta.env.VITE_API || "http://localhost:8000"; // Use Vite env variable for Vercel

const busIcon = new Icon({
  iconUrl: "https://cdn-icons-png.flaticon.com/512/61/61088.png",
  iconSize: [40, 40]
});

function UserDashboard() {
  const [emergencyLoading, setEmergencyLoading] = useState(false); // loading state for emergency alert
  const [buses, setBuses] = useState([]);
  const [selectedBus, setSelectedBus] = useState(null);
  const [stopName, setStopName] = useState("College");
  const [msg, setMsg] = useState("");
  const [userLocation, setUserLocation] = useState(null);
  const [emergencyMsg, setEmergencyMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Get user's geolocation once on mount
  useEffect(() => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude
        });
      },
      () => {
        console.log("Location blocked or unavailable");
      }
    );
  }, []);

  const mockBuses = [
    {
      busId: "DEMO-001",
      busName: "Demo Express",
      route: "College - Central",
      eta: 5,
      seatsAvailable: 12,
      currentStop: "College",
      location: { lat: 12.9716, lng: 77.5946 }
    },
    {
      busId: "DEMO-002",
      busName: "Test Line",
      route: "College - West",
      eta: 12,
      seatsAvailable: 4,
      currentStop: "College",
      location: { lat: 12.9722, lng: 77.5950 }
    }
  ];

  const fetchBuses = async () => {
    setLoading(true);
    setError(null);
    const maxAttempts = 3;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const res = await axios.post(`${API}/api/user/search`, {
          stopName,
          userLocation,
        });
        if (Array.isArray(res.data) && res.data.length > 0) {
          setBuses(res.data);
        } else {
          // Fallback to mock data if no real buses returned
          setBuses(mockBuses);
        }
        setLoading(false);
        return; // success
      } catch (err) {
        console.error(`Attempt ${attempt} failed:`, err);
        if (attempt === maxAttempts) {
          setError(err.response?.data?.detail || "Failed to fetch bus data.");
          // Load mock data on final failure for demo purposes
          setBuses(mockBuses);
          setLoading(false);
        }
        // else continue to retry after small delay
        await new Promise(r => setTimeout(r, 500));
      }
    }
  };

  const bookSeat = async (busId) => {
    try {
      const res = await axios.post(`${API}/api/user/book`, { busId });
      if (res.data.success) {
        setMsg(`Seat successfully reserved on Bus ${busId}`);
      }
    } catch (err) {
      setMsg(err.response?.data?.detail || "Error booking seat");
    }
  };

  const triggerEmergency = async () => {
    if (!userLocation) {
      setEmergencyMsg("❌ Enable location access to use the emergency feature.");
      return;
    }
    setEmergencyLoading(true);
    const maxAttempts = 3;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const res = await axios.post(`${API}/api/emergency/alert`, {
          userLat: userLocation.lat,
          userLng: userLocation.lng,
          userName: "Passenger"
        });
        // Assuming backend returns { success: true, notified: [...] }
        if (res.data.success) {
          setEmergencyMsg(
            `🚨 Emergency alert sent! Hospitals notified: ${res.data.notified.join(", ")}`
          );
        } else {
          setEmergencyMsg(`❌ Emergency request failed: ${res.data.detail || "Unknown error"}`);
        }
        setEmergencyLoading(false);
        return; // success
      } catch (err) {
        console.error(`Emergency attempt ${attempt} failed:`, err);
        if (attempt === maxAttempts) {
          setEmergencyMsg("❌ Failed to send emergency alert. Please call 108 directly.");
          setEmergencyLoading(false);
        } else {
          // wait before retry
          await new Promise(r => setTimeout(r, 500));
        }
      }
    }
  };

  // Initial fetch and real‑time updates via WebSocket
  useEffect(() => {
    fetchBuses();
    const off = onBusUpdate((update) => {
      if (update.type === "bus_update") {
        setBuses((prev) =>
          prev.map((b) =>
            b.busId === update.busId
              ? {
                  ...b,
                  seatsAvailable: update.seatsAvailable,
                  location: update.location,
                  currentStop: update.currentStop
                }
              : b
          )
        );
      }
    });
    return off;
  }, [userLocation]);

  return (
    selectedBus ? (
      <SeatReservation bus={selectedBus} onBack={() => setSelectedBus(null)} />
    ) : (
      <div style={{ maxWidth: 1000, margin: "2rem auto", padding: "0 1.5rem" }}>
        {/* Header */}
        <div style={{ marginBottom: "2rem", display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "1rem" }}>
          <div>
            <h1 style={{ fontSize: "1.75rem", fontWeight: 800, marginBottom: "0.25rem", letterSpacing: "-0.02em" }}>
              Real-time Passenger Information System
            </h1>
            <p style={{ margin: 0, color: "var(--text-muted)", fontSize: "0.9rem", fontWeight: 500 }}>
              Query official smart bus transits, monitor live GPS positions, and book seating passes.
            </p>
          </div>
          <div style={{ fontSize: "0.8rem", backgroundColor: "#f1f5f9", padding: "0.4rem 0.8rem", borderRadius: "20px", color: "var(--primary-navy)", fontWeight: 600, border: "1px solid var(--border-slate)" }}>
            📡 Systems Nominal
          </div>
        </div>

        {/* EMERGENCY BUTTON */}
        <button
          onClick={triggerEmergency}
          disabled={emergencyLoading}
          style={{
            backgroundColor: emergencyLoading ? "#a94442" : "#dc2626",
            color: "white",
            fontSize: "1.1rem",
            fontWeight: 800,
            padding: "1rem 1.5rem",
            borderRadius: 10,
            border: "none",
            cursor: emergencyLoading ? "not-allowed" : "pointer",
            width: "100%",
            marginBottom: "1rem",
            letterSpacing: "0.05em",
            boxShadow: "0 4px 14px rgba(220, 38, 38, 0.4)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "0.5rem"
          }}
        >
          {emergencyLoading ? "⏳ Sending..." : "🚨 EMERGENCY — Request Ambulance"}
        </button>

        {/* Emergency Message */}
        {emergencyMsg && (
          <div style={{
            marginBottom: "1.5rem",
            padding: "1rem 1.25rem",
            borderRadius: 8,
            backgroundColor: emergencyMsg.includes("sent") ? "#ecfdf5" : "#fef2f2",
            border: `1px solid ${emergencyMsg.includes("sent") ? "#a7f3d0" : "#fca5a5"}`,
            color: emergencyMsg.includes("sent") ? "#065f46" : "#991b1b",
            fontWeight: 600,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center"
          }}>
            <span>{emergencyMsg}</span>
            <button onClick={() => setEmergencyMsg("")} style={{ background: "transparent", border: "none", color: "inherit", fontWeight: "bold", cursor: "pointer", padding: 0, margin: 0 }}>✕</button>
          </div>
        )}

        {/* Search Card */}
        <div className="gov-card" style={{ marginBottom: "2.5rem", borderTop: "4px solid var(--primary-navy)" }}>
          <div style={{ display: "flex", alignItems: "flex-end", gap: "1.25rem", flexWrap: "wrap" }}>
            <div style={{ flex: 1, minWidth: "260px" }}>
              <label style={{ fontSize: "0.8rem", fontWeight: 700 }}>Filter By Target Destination Stop</label>
              <input
                value={stopName}
                placeholder="e.g. College, Stop A, Station"
                onChange={(e) => setStopName(e.target.value)}
                style={{ margin: "0.5rem 0 0", padding: "0.6rem 0.85rem" }}
              />
            </div>
            <button onClick={fetchBuses} className="gov-btn" style={{ height: "42px", padding: "0 1.5rem", marginBottom: "0px" }}>
              🔍 Search Active Transits
            </button>
          </div>
        </div>

        {msg && (
          <div style={{
            marginBottom: "2rem",
            padding: "1rem 1.25rem",
            borderRadius: 8,
            backgroundColor: msg.includes("successfully") ? "#ecfdf5" : "#fef2f2",
            border: `1px solid ${msg.includes("successfully") ? "#a7f3d0" : "#fca5a5"}`,
            color: msg.includes("successfully") ? "var(--success-green)" : "var(--danger-red)",
            fontWeight: 600,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center"
          }}>
            <span>{msg}</span>
            <button onClick={() => setMsg("")} style={{ background: "transparent", border: "none", color: "inherit", fontWeight: "bold", cursor: "pointer", padding: 0, margin: 0 }}>✕</button>
          </div>
        )}

        {/* Bus List */}
        <div>
          <h2 style={{ fontSize: "1.25rem", textTransform: "uppercase", letterSpacing: "0.03em", borderBottom: "2px solid var(--border-slate)", paddingBottom: "0.5rem", marginBottom: "1.5rem" }}>
            Active Fleet Transits
          </h2>

          <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "1.5rem" }}>
            {buses.map((bus) => {
              // FIXED ETA — uses backend value directly
              let eta = bus.eta !== null && bus.eta !== undefined ? bus.eta : "N/A";

              return (
                <div key={bus.busId} className="gov-card" style={{ padding: 0, overflow: "hidden", display: "flex", flexDirection: "column", borderLeft: "5px solid var(--accent-gold)" }}>
                  {/* Card Header */}
                  <div style={{ backgroundColor: "var(--primary-navy)", padding: "1rem 1.5rem", color: "white", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                    <div>
                      <h3 style={{ color: "white", margin: 0, fontSize: "1.1rem" }}>
                        🚌 {bus.busName} <span style={{ color: "var(--accent-gold)", fontSize: "0.85rem", marginLeft: "0.5rem" }}>({bus.busId})</span>
                      </h3>
                    </div>
                    <div style={{ fontSize: "0.75rem", backgroundColor: "rgba(255,255,255,0.15)", padding: "0.25rem 0.75rem", borderRadius: "4px", fontWeight: 600, letterSpacing: "0.05em", border: "1px solid rgba(255,255,255,0.2)" }}>
                      ROUTE STOPS: {bus.route || "N/A"}
                    </div>
                  </div>

                  <div style={{ padding: "1.5rem", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem", flexWrap: "wrap" }}>
                    {/* Info Column */}
                    <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "1rem" }}>
                      <div style={{ background: "var(--bg-slate)", padding: "1rem", borderRadius: 8, textAlign: "center", border: "1px solid var(--border-slate)" }}>
                        <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "0.25rem" }}>
                          CURRENT TRANSIT POSITION
                        </div>
                        <div style={{ fontSize: "1.35rem", fontWeight: 800, color: "var(--primary-navy)" }}>
                          📍 {bus.currentStop || "Departed Terminal"}
                        </div>
                      </div>

                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                        <div style={{ border: "1px solid var(--border-slate)", padding: "0.75rem", borderRadius: 8, textAlign: "center" }}>
                          <div style={{ fontSize: "0.7rem", fontWeight: 700, color: "var(--text-muted)" }}>ESTIMATED ETA</div>
                          <div style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--primary-navy)", marginTop: "0.2rem" }}>
                            ⏱️ {eta !== "N/A" ? `${eta} mins` : "Pending Location"}
                          </div>
                        </div>
                        <div style={{ border: "1px solid var(--border-slate)", padding: "0.75rem", borderRadius: 8, textAlign: "center", backgroundColor: bus.seatsAvailable > 10 ? "#f0fdf4" : bus.seatsAvailable > 0 ? "#fffbeb" : "#fef2f2" }}>
                          <div style={{ fontSize: "0.7rem", fontWeight: 700, color: "var(--text-muted)" }}>VACANT SEATING</div>
                          <div style={{ fontSize: "1.1rem", fontWeight: 800, marginTop: "0.2rem", color: bus.seatsAvailable > 10 ? "var(--success-green)" : bus.seatsAvailable > 0 ? "#c2410c" : "var(--danger-red)" }}>
                            💺 {bus.seatsAvailable} Left
                          </div>
                        </div>
                      </div>

                      <div>
                        {/* Reserve button */}
                        <button
                          onClick={() => setSelectedBus(bus)}
                          disabled={bus.seatsAvailable <= 0}
                          className={`gov-btn ${bus.seatsAvailable <= 0 ? "gov-btn-danger" : "gov-btn-accent"}`}
                          style={{ width: "100%", padding: "0.75rem", marginTop: "0.5rem" }}
                        >
                          {bus.seatsAvailable <= 0 ? "❌ Fully Booked" : "🎟️ Reserve Seating Pass"}
                        </button>
                      </div>
                    </div>

                    {/* Map Column */}
                    <div>
                      <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--primary-navy)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "0.5rem", display: "flex", alignItems: "center", gap: "0.25rem" }}>
                        <span style={{ display: "inline-block", width: 6, height: 6, borderRadius: "50%", backgroundColor: "red", animation: "pulse 1.5s infinite" }}></span>
                        LIVE GEOLOCATION TRACKING
                      </div>
                      {bus.location ? (
                        <div style={{ border: "2px solid var(--primary-navy)", borderRadius: "8px", overflow: "hidden", boxShadow: "0 2px 5px rgba(0,0,0,0.05)" }}>
                          <MapContainer center={[bus.location.lat, bus.location.lng]} zoom={13} style={{ height: "215px", width: "100%" }}>
                            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                            <Marker position={[bus.location.lat, bus.location.lng]} icon={busIcon}>
                              <Popup>{bus.busName}</Popup>
                            </Marker>
                          </MapContainer>
                        </div>
                      ) : (
                        <div style={{ height: "215px", backgroundColor: "#f1f5f9", border: "1px dashed var(--border-slate)", borderRadius: 8, display: "flex", justifyContent: "center", alignItems: "center", color: "var(--text-muted)", fontSize: "0.9rem" }}>
                          GPS Telemetry Offline
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {loading && (
          <div style={{ textAlign: "center", padding: "2rem", color: "var(--primary-navy)" }}>
            <span style={{ fontSize: "1.5rem" }}>⏳ Loading active transits...</span>
          </div>
        )}
        {error && (
          <div style={{ textAlign: "center", padding: "2rem", backgroundColor: "#fef2f2", border: "1px solid var(--danger-red)", color: "var(--danger-red)", borderRadius: 8, marginTop: "1.5rem" }}>
            <p style={{ margin: 0 }}>⚠️ {error}</p>
          </div>
        )}
        {!loading && !error && buses.length === 0 && (
          <div style={{ textAlign: "center", padding: "3rem", backgroundColor: "white", borderRadius: 10, border: "1px dashed var(--border-slate)", color: "var(--text-muted)", marginTop: "1.5rem" }}>
            <span style={{ fontSize: "2rem" }}>🚌</span>
            <p style={{ margin: "0.5rem 0 0", fontWeight: 5 }}>
              No smart buses currently responding for stop "{stopName}".
            </p>
          </div>
        )}
      </div>
    )
  );
}

export default UserDashboard;
