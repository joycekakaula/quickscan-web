import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Footer from "../components/Footer";
import { getHotel, getServices } from "../services/api";
import { isOpenNow } from "../utils/hours";
import { cleanRoom, saveRoomNumber } from "../utils/room";
import "../styles/details.css";
import "../styles/roomhub.css";

export default function RoomHubPage() {
  const params = useParams();
  const roomNumber = cleanRoom(params.roomNumber);

  const [hotel, setHotel] = useState(null);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    window.scrollTo(0, 0);
    saveRoomNumber(roomNumber);
    Promise.all([getHotel(), getServices()])
      .then(([h, s]) => {
        setHotel(h);
        setServices(s);
      })
      .finally(() => setLoading(false));
  }, [roomNumber]);

  if (loading) return <p style={{ padding: 40 }}>Loading...</p>;

  if (!hotel) {
    return (
      <div className="container" style={{ padding: 40 }}>
        <p>Something went wrong. Please try again.</p>
      </div>
    );
  }

  const phone = hotel.contact?.phone;

  return (
    <div className="details-page">
      <div className="details-top">
        <div className="container navbar-inner">
          <Link to="/" className="navbar-logo">{hotel.name}</Link>
        </div>
      </div>

      <div className="container details-wrap">
        <div className="hub-header">
          <h1>Welcome to Room {roomNumber}</h1>
          <p>How can we help you today?</p>
        </div>

        <div className="hub-grid">
          {services.map((s) => {
            const open = isOpenNow(s.hours);
            return (
              <Link
                key={s.id}
                to={s.link ? s.link : `/request/${s.id}`}
                className="hub-card"
              >
                <div>
                  <h3>{s.link ? "Order food and drinks" : s.name}</h3>
                  <p>{s.description}</p>
                </div>
                <span className={`hub-tag ${open ? "" : "closed"}`}>
                  {open ? "Open" : "Closed"}
                </span>
              </Link>
            );
          })}
        </div>

        {phone && (
          <div className="hub-help">
            Need something else? Call reception on{" "}
            <a href={`tel:${phone.replace(/\s/g, "")}`}>{phone}</a>.
          </div>
        )}
      </div>

      <Footer hotelName={hotel.name} />
    </div>
  );
}