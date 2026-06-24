import React, { useEffect, useState, useRef } from "react";
import './SeatReservation.css';
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import { Icon } from "leaflet";
import "leaflet/dist/leaflet.css";
import axios from "axios";

// Updated API base URL to match backend port
const API = import.meta.env.VITE_API || "http://localhost:8000"; // Vercel env

const busIcon = new Icon({
  iconUrl: "https://cdn-icons-png.flaticon.com/512/61/61088.png",
  iconSize: [40, 40]
});

/**
 * SeatReservation component – displays detailed view for a selected bus.
 * Props:
 *   - bus: object containing bus details (busId, busName, route, eta, seatsAvailable, location, currentStop, isActive, totalSeats?)
 *   - onBack: callback to return to dashboard.
 */
function SeatReservation({ bus, onBack }) {
  const mapRef = useRef(null);
  const [msg, setMsg] = useState("");
  const [busData, setBusData] = useState(bus);
  const [showFullMap, setShowFullMap] = useState(false);

  // Assume a default total seat count if not provided
  const totalSeats = bus.totalSeats || 42; // fallback to 42 seats

  // Generate seat layout (rows of 6 seats)
  const occupiedCount = totalSeats - busData.seatsAvailable;
  const seats = Array.from({ length: totalSeats }, (_, i) => ({
    number: i + 1,
    occupied: i < occupiedCount
  }));

  // WebSocket real‑time updates
  useEffect(() => {
    const ws = new WebSocket(`ws://${window.location.hostname}:8000/ws`);
    ws.onopen = () => console.log("SeatReservation WS open");
    ws.onmessage = e => {
      const update = JSON.parse(e.data);
      if (update.type === "bus_update" && update.busId === busData.busId) {
        setBusData(prev => ({
          ...prev,
          seatsAvailable: update.seatsAvailable,
          location: update.location,
          currentStop: update.currentStop,
          isActive: update.isActive
        }));
      }
    };
    ws.onclose = () => console.log("SeatReservation WS closed");
    return () => ws.close();
  }, [busData.busId]);

  const handleReserve = async () => {
    try {
      const res = await axios.post(`${API}/api/user/book`, { busId: busData.busId });
      if (res.data.success) {
        setMsg("✅ Seat reserved successfully!");
      }
    } catch (err) {
      setMsg(err.response?.data?.detail || "❌ Reservation failed");
    }
    setTimeout(() => setMsg(""), 5000);
  };

  // Helper to format ETA
  const formatEta = eta => (eta !== null && eta !== undefined ? `${eta} mins` : "Pending");

  return (
    <div className="seat-reservation-page">
      {/* Header with back navigation */}
      <div className="sr-header">
        <button className="back-btn" onClick={onBack}>← Back</button>
        <h2>Bus {busData.busName} – Seat Reservation</h2>
      </div>

      {/* Bus information header */}
      <div className="bus-info-card gov-card">
        <div className="bus-info-left">
          <h3>{busData.busName}</h3>
          <p className="bus-number">{busData.busId}</p>
          <p className="bus-route">Route: {busData.route || "N/A"}</p>
        </div>
        <div className="bus-status-badge" style={{ backgroundColor: busData.isActive ? "#16a34a" : "#9ca3af" }}>
          {busData.isActive ? "On Route" : "Offline"}
        </div>
      </div>

      {/* Current location card */}
      <div className="current-location-card gov-card">
        <h4>Current Bus Location</h4>
        <p><strong>Stop:</strong> {busData.currentStop || "Departed Terminal"}</p>
        <p><strong>Destination:</strong> {busData.route?.split("-")[1]?.trim() || "N/A"}</p>
      </div>

      {/* Statistic cards */}
      <div className="stats-grid">
        <div className="stat-card gov-card">
          <h5>ETA</h5>
          <p>{formatEta(busData.eta)}</p>
        </div>
        <div className="stat-card gov-card">
          <h5>Vacant Seats</h5>
          <p>{busData.seatsAvailable} / {totalSeats}</p>
        </div>
        <div className="stat-card gov-card">
          <h5>Speed</h5>
          <p>{busData.speed ? `${busData.speed} km/h` : "N/A"}</p>
        </div>
      </div>

      {/* Compact map preview */}
      <div className="compact-map-card gov-card" onClick={() => setShowFullMap(true)}>
        {busData.location ? (
          <MapContainer center={[busData.location.lat, busData.location.lng]} zoom={13} style={{ height: "150px", width: "100%" }}>
            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            <Marker position={[busData.location.lat, busData.location.lng]} icon={busIcon}>
              <Popup>{busData.busName}</Popup>
            </Marker>
          </MapContainer>
        ) : (
          <div className="map-offline">GPS Telemetry Offline</div>
        )}
        <button className="see-map-btn" onClick={() => setShowFullMap(true)}>📍 See Map</button>
      </div>

      {/* Full‑screen map modal */}
      {showFullMap && (
        <div className="map-modal" onClick={() => setShowFullMap(false)}>
          <div className="map-modal-content" onClick={e => e.stopPropagation()}>
            <button className="close-modal" onClick={() => setShowFullMap(false)}>✕</button>
            {busData.location && (
              <MapContainer center={[busData.location.lat, busData.location.lng]} zoom={13} style={{ height: "400px", width: "100%" }}>
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                <Marker position={[busData.location.lat, busData.location.lng]} icon={busIcon}>
                  <Popup>{busData.busName}</Popup>
                </Marker>
              </MapContainer>
            )}
          </div>
        </div>
      )}

      {/* Seat grid */}
      <div className="seat-grid-section">
        <div className="seat-grid-header">
          <h4>Available Seats</h4>
          <span className="seat-count">{busData.seatsAvailable} of {totalSeats} seats</span>
        </div>
        <div className="seat-grid">
          {seats.map(seat => (
            <div
              key={seat.number}
              className={`seat ${seat.occupied ? "occupied" : "available"}`}
            >
              {seat.number}
            </div>
          ))}
        </div>
      </div>

      {/* Message feedback */}
      {msg && (
        <div className="reservation-msg">
          {msg}
        </div>
      )}

      {/* Sticky bottom bar */}
      <div className="sticky-bottom-bar">
        <span className="vacant-info">{busData.seatsAvailable} seats left</span>
        <button
          className="confirm-btn"
          onClick={handleReserve}
          disabled={busData.seatsAvailable <= 0}
        >
          Confirm Reservation
        </button>
      </div>
    </div>
  );
}

export default SeatReservation;
