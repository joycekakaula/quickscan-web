import { Link } from "react-router-dom";

export default function RoomCard({ room, currency }) {
  return (
    <article className="room-card">
      <div
        className="room-image"
        style={{ backgroundImage: `url(${room.image})` }}
      />
      <div className="room-body">
        <h3>{room.name}</h3>
        <p className="room-desc">{room.description}</p>
        <p className="room-price">
          {currency}{room.pricePerNight.toLocaleString()} <span>/ night</span>
        </p>
        <Link to={`/rooms/${room.id}`} className="btn btn-accent">
          View Details →
        </Link>
      </div>
    </article>
  );
}