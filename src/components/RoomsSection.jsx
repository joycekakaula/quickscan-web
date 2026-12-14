import { useEffect, useState } from "react";
import RoomCard from "./RoomCard";
import { getRooms } from "../services/api";
import "../styles/rooms.css";

export default function RoomsSection({ currency }) {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getRooms()
      .then(setRooms)
      .catch(() => setError("Could not load rooms. Please try again."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <section id="rooms" className="rooms-section">
      <div className="container">
        <div className="section-title">
          <h2>Our Rooms</h2>
          <p>A perfect blend of comfort and style.</p>
        </div>

        {loading && <p>Loading rooms...</p>}
        {error && <p>{error}</p>}

        <div className="rooms-grid">
          {rooms.map((room) => (
            <RoomCard key={room.id} room={room} currency={currency} />
          ))}
        </div>
      </div>
    </section>
  );
}