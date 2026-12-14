import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Footer from "../components/Footer";
import { getHotel, getRoom } from "../services/api";
import "../styles/details.css";

export default function RoomDetailsPage() {
  const { id } = useParams();
  const [hotel, setHotel] = useState(null);
  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    window.scrollTo(0, 0);
    Promise.all([getHotel(), getRoom(id)])
      .then(([h, r]) => {
        setHotel(h);
        setRoom(r);
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <p style={{ padding: 40 }}>Loading...</p>;

  if (!room) {
    return (
      <div className="container" style={{ padding: 40 }}>
        <p>Room not found.</p>
        <Link to="/" className="back-link">← Back to home</Link>
      </div>
    );
  }

  return (
    <div className="details-page">
      <div className="details-top">
        <div className="container navbar-inner">
          <Link to="/" className="navbar-logo">{hotel.name}</Link>
        </div>
      </div>

      <div className="container details-wrap">
        <Link to="/" className="back-link">← Back to rooms</Link>

        <div className="details-grid">
          <div
            className="details-image"
            style={{ backgroundImage: `url(${room.image})` }}
          />

          <div className="details-info">
            <h1>{room.name}</h1>
            <p className="details-price">
              {hotel.currency}{room.pricePerNight.toLocaleString()} <span>/ night</span>
            </p>
            <p className="details-desc">{room.description}</p>

            <div className="details-meta">
              <span>👤 Up to {room.maxGuests} guests</span>
              <span>{room.available ? "✅ Available" : "❌ Not available"}</span>
            </div>

            <h3>Amenities</h3>
            <ul className="amenity-list">
              {room.amenities.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>

            <Link to={`/book/${room.id}`} className="btn btn-accent">
              Request to Book →
            </Link>
            <p className="details-note">
              This is a booking request. The hotel will confirm it with you.
            </p>
          </div>
        </div>
      </div>

      <Footer hotelName={hotel.name} />
    </div>
  );
}