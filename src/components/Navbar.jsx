import { useState } from "react";
import { Link } from "react-router-dom";
import "../styles/navbar.css";

export default function Navbar({ business }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  const has = (module) => business.modules.includes(module);

  // The main button: book a room, or order food
  const cta = has("rooms")
    ? { label: "Book Now", href: "#rooms", internal: false }
    : { label: "Order Now", href: "/menu", internal: true };

  const ctaClass = "btn btn-accent";

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <a href="#home" className="navbar-logo">{business.name}</a>

        <nav className={`navbar-links ${open ? "open" : ""}`}>
          <a href="#home" onClick={close}>Home</a>
          {has("rooms") && <a href="#rooms" onClick={close}>Rooms</a>}
          {has("services") && <a href="#services" onClick={close}>Services</a>}
          {has("menu") && <Link to="/menu" onClick={close}>Menu</Link>}
          <a href="#about" onClick={close}>About</a>
          <a href="#contact" onClick={close}>Contact</a>

          {cta.internal ? (
            <Link to={cta.href} onClick={close} className={`${ctaClass} navbar-links-book`}>
              {cta.label}
            </Link>
          ) : (
            <a href={cta.href} onClick={close} className={`${ctaClass} navbar-links-book`}>
              {cta.label}
            </a>
          )}
        </nav>

        {cta.internal ? (
          <Link to={cta.href} className={`${ctaClass} navbar-cta`}>{cta.label}</Link>
        ) : (
          <a href={cta.href} className={`${ctaClass} navbar-cta`}>{cta.label}</a>
        )}

        <button
          className="menu-toggle"
          onClick={() => setOpen(!open)}
          aria-label="Toggle menu"
        >
          {open ? "✕" : "☰"}
        </button>
      </div>
    </header>
  );
}