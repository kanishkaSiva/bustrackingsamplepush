import React, { useEffect, useState } from "react";
import axios from "axios";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import { onBusUpdate } from "../ws";

const API = "http://localhost:8001";

function DriverDashboard({ driver, onLogout }) {
  const [bus, setBus] = useState(null);
  const [form, setForm] = useState({
    busId: "",
    busName: "",
    totalSeats: 40,
    route: "Stop A, Stop B, College",
  });

  const [seatsAvailable, setSeatsAvailable] = useState(40);
  const [location, setLocation] = useState({ lat: 10.8, lng: 78.7 });
  const [geoMsg, setGeoMsg] = useState("");

  // --- Ticket System ---
  const [ticketsIssued, setTicketsIssued] = useState(0);
  const [fromStop, setFromStop] = useState("");
  const [toStop, setToStop] = useState("");

  const token = localStorage.getItem("driverToken");

  const api = axios.create({
    baseURL: API,
    headers: { Authorization: `Bearer ${token}` },
  });

  const fetchMyBus = async () => {
    const res = await api.get("/api/driver/bus/me");
    if (res.data) {
      setBus(res.data);
      setSeatsAvailable(res.data.seats_available);
      setTicketsIssued(res.data.total_seats - res.data.seats_available);

      if (res.data.lat && res.data.lng) {
        setLocation({ lat: res.data.lat, lng: res.data.lng });
      }
    }
  };

  const registerBus = async () => {
    const payload = {
      bus_id: form.busId,
      bus_name: form.busName,
      total_seats: Number(form.totalSeats),
      route: form.route,
    };
    const res = await api.post("/api/driver/bus/register", payload);
    setBus(res.data.bus);
    setSeatsAvailable(res.data.bus.seats_available);
  };

  const updateBus = async () => {
    const payload = {
      seats_available: seatsAvailable,
      lat: location.lat,
      lng: location.lng,
      current_stop: bus?.current_stop || "",
      is_active: true,
    };
    const res = await api.post("/api/driver/bus/update", payload);
    setBus(res.data.bus);
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setGeoMsg("Geolocation not supported in this browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setLocation({ lat: latitude, lng: longitude });
        setGeoMsg("Device GPS coordinates captured successfully.");
      },
      (err) => {
        setGeoMsg("Unable to capture coordinates: " + err.message);
      }
    );
  };

  // --- Ticket System Logic ---
  const giveTicket = () => {
    if (seatsAvailable <= 0) return alert("Warning: Fleet bus capacity exceeded!");

    setTicketsIssued((prev) => prev + 1);
    setSeatsAvailable((prev) => prev - 1);
    updateBus();
  };

  const resetTickets = () => {
    setTicketsIssued(0);
    setSeatsAvailable(bus.total_seats);
    updateBus();
  };

  useEffect(() => {
    fetchMyBus();
    const off = onBusUpdate((update) => {
      if (bus && update.busId === bus.bus_id) {
        setBus((prev) => ({
          ...prev,
          seats_available: update.seatsAvailable,
          lat: update.location.lat,
          lng: update.location.lng,
          current_stop: update.currentStop,
        }));
        setLocation(update.location);
        setSeatsAvailable(update.seatsAvailable);
        setTicketsIssued(bus.total_seats - update.seatsAvailable);
      }
    });
    return off;
  }, []);

  return (
    <div style={{ maxWidth: 1200, margin: "2rem auto", padding: "0 1.5rem" }}>
      
      {/* Top Header Card */}
      <div style={{ 
        marginBottom: "2rem", 
        display: "flex", 
        justifyContent: "space-between", 
        alignItems: "center", 
        flexWrap: "wrap",
        gap: "1rem",
        backgroundColor: "white",
        padding: "1rem 1.5rem",
        borderRadius: "8px",
        border: "1px solid var(--border-slate)",
        borderLeft: "5px solid var(--primary-navy)"
      }}>
        <div>
          <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>
            Operational Command Center
          </span>
          <h1 style={{ fontSize: "1.5rem", margin: "0.1rem 0 0", color: "var(--primary-navy)", fontWeight: 800 }}>
            Welcome, Operator {driver.name}
          </h1>
        </div>
        <div>
          <button onClick={onLogout} className="gov-btn gov-btn-danger" style={{ padding: "0.5rem 1rem", fontSize: "0.85rem" }}>
            🔒 Terminate Session
          </button>
        </div>
      </div>

      <div style={{ display: "flex", gap: "2rem", flexWrap: "wrap" }}>
        
        {/* LEFT PANEL: Operations Console */}
        <div style={{ flex: 1.2, minWidth: "320px" }}>
          
          {!bus ? (
            <div className="gov-card" style={{ borderTop: "4px solid var(--accent-gold)" }}>
              <div className="gov-card-header">
                <h2>📋 Bus Fleet Registration</h2>
                <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", margin: 0 }}>
                  Assign your device and credentials to an active transit route.
                </p>
              </div>
              
              <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                <div>
                  <label>Bus Identification Number (ID)</label>
                  <input
                    placeholder="e.g. GJ-01-XX-9999"
                    value={form.busId}
                    onChange={(e) => setForm({ ...form, busId: e.target.value })}
                  />
                </div>
                
                <div>
                  <label>Bus Fleet Name / Route Name</label>
                  <input
                    placeholder="e.g. Express Line A"
                    value={form.busName}
                    onChange={(e) => setForm({ ...form, busName: e.target.value })}
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "1rem" }}>
                  <div>
                    <label>Total Certified Seating Capacity</label>
                    <input
                      type="number"
                      placeholder="40"
                      value={form.totalSeats}
                      onChange={(e) => setForm({ ...form, totalSeats: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <label>Route Stops Sequence (Comma Separated)</label>
                  <textarea
                    placeholder="Stop A, Stop B, Stop C, College"
                    rows={3}
                    value={form.route}
                    onChange={(e) => setForm({ ...form, route: e.target.value })}
                    style={{ resize: "none" }}
                  />
                </div>

                <button 
                  onClick={registerBus} 
                  className="gov-btn" 
                  style={{ width: "100%", padding: "0.75rem", fontSize: "1rem", marginTop: "1rem" }}
                >
                  🚀 Initialise Bus Fleet Session
                </button>
              </div>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
              
              {/* Bus Active Fleet Details */}
              <div className="gov-card" style={{ borderTop: "4px solid var(--primary-navy)", paddingBottom: "1.25rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1rem" }}>
                  <div>
                    <span style={{ fontSize: "0.7rem", color: "var(--text-muted)", fontWeight: 700, textTransform: "uppercase" }}>ACTIVE ROUTE FLEET</span>
                    <h3 style={{ fontSize: "1.25rem", margin: "0.1rem 0 0" }}>{bus.bus_name}</h3>
                  </div>
                  <span style={{ 
                    backgroundColor: "#e0f2fe", 
                    color: "#0369a1", 
                    padding: "0.25rem 0.6rem", 
                    borderRadius: "4px", 
                    fontSize: "0.75rem", 
                    fontWeight: 700,
                    border: "1px solid #bae6fd"
                  }}>
                    ID: {bus.bus_id}
                  </span>
                </div>
                
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1.5fr", gap: "1rem", borderTop: "1px solid var(--border-slate)", paddingTop: "1rem" }}>
                  <div>
                    <div style={{ fontSize: "0.7rem", fontWeight: 700, color: "var(--text-muted)" }}>CERTIFIED CAPACITY</div>
                    <div style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--primary-navy)" }}>{bus.total_seats} Passengers</div>
                  </div>
                  <div>
                    <div style={{ fontSize: "0.7rem", fontWeight: 700, color: "var(--text-muted)" }}>CURRENT TRANSIT STATUS</div>
                    <div style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--primary-navy)" }}>
                      📍 {bus.current_stop || "Terminal Dispatch"}
                    </div>
                  </div>
                </div>
              </div>

              {/* Secure Ticket System UI */}
              <div className="gov-card" style={{ borderTop: "4px solid var(--accent-gold)" }}>
                <div className="gov-card-header" style={{ marginBottom: "1.25rem" }}>
                  <h3 style={{ fontSize: "1.15rem", display: "flex", alignItems: "center", gap: "0.4rem", margin: 0 }}>
                    🎟️ Ticket Issuance Console
                  </h3>
                  <p style={{ fontSize: "0.75rem", color: "var(--text-muted)", margin: "0.1rem 0 0" }}>
                    Deduct seats and generate official boarding passes in real-time.
                  </p>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginBottom: "1.25rem" }}>
                  <div>
                    <label style={{ fontSize: "0.75rem" }}>From Stop</label>
                    <select 
                      value={fromStop} 
                      onChange={(e) => setFromStop(e.target.value)}
                      style={{ marginTop: "0.25rem" }}
                    >
                      <option value="">-- Select Origin --</option>
                      {bus.route.split(",").map((s) => (
                        <option key={s} value={s.trim()}>{s.trim()}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label style={{ fontSize: "0.75rem" }}>To Stop</label>
                    <select 
                      value={toStop} 
                      onChange={(e) => setToStop(e.target.value)}
                      style={{ marginTop: "0.25rem" }}
                    >
                      <option value="">-- Select Destination --</option>
                      {bus.route.split(",").map((s) => (
                        <option key={s} value={s.trim()}>{s.trim()}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr", gap: "1rem", marginBottom: "1.25rem" }}>
                  <button
                    onClick={giveTicket}
                    className="gov-btn gov-btn-success"
                    style={{ padding: "0.75rem", fontSize: "0.95rem" }}
                  >
                    🎫 Generate Boarding Ticket
                  </button>

                  <button
                    onClick={resetTickets}
                    className="gov-btn gov-btn-danger"
                    style={{ padding: "0.75rem", fontSize: "0.95rem" }}
                  >
                    🔄 Void All Tickets
                  </button>
                </div>

                {/* Seating Counters Grid */}
                <div style={{ 
                  display: "grid", 
                  gridTemplateColumns: "1fr 1fr", 
                  gap: "0.75rem", 
                  backgroundColor: "var(--bg-slate)", 
                  padding: "0.75rem", 
                  borderRadius: "6px",
                  border: "1px solid var(--border-slate)",
                  textAlign: "center"
                }}>
                  <div>
                    <div style={{ fontSize: "0.7rem", fontWeight: 700, color: "var(--text-muted)" }}>ISSUED PASSES</div>
                    <div style={{ fontSize: "1.25rem", fontWeight: 800, color: "var(--primary-navy)", marginTop: "0.15rem" }}>{ticketsIssued}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: "0.7rem", fontWeight: 700, color: "var(--text-muted)" }}>REMAINING VACANCY</div>
                    <div style={{ 
                      fontSize: "1.25rem", 
                      fontWeight: 800, 
                      marginTop: "0.15rem",
                      color: seatsAvailable > 5 ? "var(--success-green)" : "var(--danger-red)"
                    }}>
                      {seatsAvailable} Left
                    </div>
                  </div>
                </div>
              </div>

              {/* Sync Controls */}
              <div className="gov-card" style={{ borderTop: "4px solid var(--primary-navy-light)" }}>
                <h3 style={{ fontSize: "1rem", marginBottom: "1rem" }}>🛠️ GPS Telemetry & Sync Sync Controls</h3>
                
                <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                  <button 
                    onClick={useMyLocation} 
                    className="gov-btn gov-btn-accent"
                    style={{ width: "100%" }}
                  >
                    🛰️ Capture Local Device GPS Coordinates
                  </button>

                  <button 
                    onClick={updateBus} 
                    className="gov-btn"
                    style={{ width: "100%" }}
                  >
                    🔄 Push Location & Seats to Live Registry
                  </button>

                  {geoMsg && (
                    <div style={{ 
                      fontSize: "0.8rem", 
                      padding: "0.5rem 0.75rem", 
                      backgroundColor: geoMsg.includes("successfully") ? "#f0fdf4" : "#fef2f2",
                      borderLeft: `3px solid ${geoMsg.includes("successfully") ? "var(--success-green)" : "var(--danger-red)"}`,
                      color: geoMsg.includes("successfully") ? "var(--success-green)" : "var(--danger-red)",
                      fontWeight: 500,
                      borderRadius: "4px"
                    }}>
                      {geoMsg}
                    </div>
                  )}
                </div>
              </div>

            </div>
          )}

        </div>

        {/* RIGHT PANEL: Satellite Map */}
        <div style={{ flex: 1, minWidth: "320px" }}>
          <div className="gov-card" style={{ height: "calc(100% - 2px)", display: "flex", flexDirection: "column" }}>
            <div className="gov-card-header" style={{ marginBottom: "1rem" }}>
              <h2>🛰️ Live Satellite Telemetry</h2>
              <p style={{ fontSize: "0.75rem", color: "var(--text-muted)", margin: 0 }}>
                Verification map indicating current active fleet coordinates.
              </p>
            </div>

            <div style={{ 
              border: "2px solid var(--primary-navy)", 
              borderRadius: "8px", 
              overflow: "hidden", 
              flex: 1, 
              minHeight: "350px",
              boxShadow: "0 2px 10px rgba(0,0,0,0.05)",
              marginBottom: "1rem"
            }}>
              <MapContainer center={[location.lat, location.lng]} zoom={13} style={{ height: "100%", width: "100%" }}>
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                <Marker position={location}>
                  <Popup>Your fleet bus telemetry marker.</Popup>
                </Marker>
              </MapContainer>
            </div>

            <div style={{ 
              display: "flex", 
              justifyContent: "space-between", 
              backgroundColor: "var(--bg-slate)", 
              padding: "0.6rem 0.85rem", 
              borderRadius: "6px",
              fontSize: "0.8rem",
              border: "1px solid var(--border-slate)",
              color: "var(--primary-navy)",
              fontWeight: 600
            }}>
              <span>Latitude: {location.lat.toFixed(5)}</span>
              <span>Longitude: {location.lng.toFixed(5)}</span>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}

export default DriverDashboard;
