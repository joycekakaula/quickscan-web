import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import Hero from "../components/Hero";
import RoomsSection from "../components/RoomsSection";
import ServicesSection from "../components/ServicesSection";
import WhySection from "../components/WhySection";
import ContactSection from "../components/ContactSection";
import Footer from "../components/Footer";
import { getHotel } from "../services/api";

// A simple banner for businesses without rooms, such as a restaurant
function SimpleHero({ business }) {
  return (
    <section id="home" className="hero">
      <div className="container hero-content">
        <p className="hero-welcome">Welcome to</p>
        <h1>{business.name}</h1>
        <p className="hero-tagline">{business.tagline}</p>
        {business.modules.includes("menu") && (
          <Link to="/menu" className="btn btn-outline">View the menu →</Link>
        )}
      </div>
    </section>
  );
}

export default function HomePage() {
  const [business, setBusiness] = useState(null);

  useEffect(() => {
    getHotel().then(setBusiness);
  }, []);

  if (!business) {
    return <p style={{ padding: 40 }}>Loading...</p>;
  }

  const has = (module) => business.modules.includes(module);

  return (
    <>
      <Navbar business={business} />

      {has("rooms") ? <Hero hotel={business} /> : <SimpleHero business={business} />}

      {has("rooms") && <RoomsSection currency={business.currency} />}
      {has("services") && <ServicesSection />}

      <WhySection hotel={business} />
      <ContactSection
        contact={business.contact}
        hoursLabel={business.type === "restaurant" ? "Opening hours" : "Reception"}
      />
      <Footer hotelName={business.name} />
    </>
  );
}