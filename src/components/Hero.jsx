import { useState } from "react";
import "../styles/hero.css";

function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
}

export default function Hero({ hotel }) {
  const today = new Date().toISOString().split("T")[0];

  const [checkIn, setCheckIn] = useState(today);
  const [checkOut, setCheckOut] = useState(addDays(today, 1));
  const [guests, setGuests] = useState(1);

  function handleSearch(e) {
    e.preventDefault();
    // Stage 3 will use these values to filter the rooms
    console.log({ checkIn, checkOut, guests });
    document.getElementById("rooms")?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <>
      <section id="home" className="hero">
        <div className="container hero-content">
          <p className="hero-welcome">Welcome to</p>
          <h1>{hotel.name}</h1>
          <p className="hero-tagline">{hotel.tagline}</p>
          <a href="#rooms" className="btn btn-outline">Book Your Stay →</a>
        </div>
      </section>

      <div className="container">
        <form className="search-bar" onSubmit={handleSearch}>
          <div className="search-field">
            <label htmlFor="checkin">Check In</label>
            <input
              id="checkin"
              type="date"
              min={today}
              value={checkIn}
              onChange={(e) => setCheckIn(e.target.value)}
            />
          </div>

          <div className="search-field">
            <label htmlFor="checkout">Check Out</label>
            <input
              id="checkout"
              type="date"
              min={checkIn}
              value={checkOut}
              onChange={(e) => setCheckOut(e.target.value)}
            />
          </div>

          <div className="search-field">
            <label htmlFor="guests">Guests</label>
            <select
              id="guests"
              value={guests}
              onChange={(e) => setGuests(Number(e.target.value))}
            >
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>
                  {n} Guest{n > 1 ? "s" : ""}
                </option>
              ))}
            </select>
          </div>

          <button type="submit" className="btn btn-accent">
            Check Availability
          </button>
        </form>
      </div>
    </>
  );
}