import "../styles/contact.css";

const icons = {
  phone: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />
    </svg>
  ),
  mail: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 7l9 6 9-6" />
    </svg>
  ),
  pin: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.8 7 11 7 11z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  ),
  clock: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  ),
};

// hoursLabel: "Reception" for a hotel, "Opening hours" for a restaurant
export default function ContactSection({ contact, hoursLabel = "Reception" }) {
  if (!contact) return null;

  const phoneLink = `tel:${contact.phone.replace(/\s/g, "")}`;

  return (
    <section id="contact" className="contact-section">
      <div className="container">
        <div className="section-title">
          <h2>Contact Us</h2>
          <p>We are happy to help with any question.</p>
        </div>

        <div className="contact-grid">
          <div className="contact-card">
            <div className="contact-icon">{icons.phone}</div>
            <h3>Phone</h3>
            <a className="contact-value" href={phoneLink}>{contact.phone}</a>
          </div>

          <div className="contact-card">
            <div className="contact-icon">{icons.mail}</div>
            <h3>Email</h3>
            <a className="contact-value" href={`mailto:${contact.email}`}>
              {contact.email}
            </a>
          </div>

          <div className="contact-card">
            <div className="contact-icon">{icons.pin}</div>
            <h3>Address</h3>
            <p>{contact.address}</p>
          </div>

          <div className="contact-card">
            <div className="contact-icon">{icons.clock}</div>
            <h3>{hoursLabel}</h3>
            <p>{contact.reception}</p>
          </div>
        </div>

        {contact.whatsapp && (
          <div className="contact-whatsapp">
            <a
              className="btn btn-accent"
              href={`https://wa.me/${contact.whatsapp}`}
              target="_blank"
              rel="noreferrer"
            >
              Chat on WhatsApp
            </a>
          </div>
        )}
      </div>
    </section>
  );
}