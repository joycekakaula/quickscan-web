import "../styles/about.css";

const icons = {
  bed: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 18V7" />
      <path d="M3 14h18v4" />
      <path d="M21 14v-2a3 3 0 0 0-3-3h-7v5" />
      <circle cx="7" cy="11" r="1.5" />
    </svg>
  ),
  bell: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 18h18" />
      <path d="M5 18a7 7 0 0 1 14 0" />
      <path d="M12 7V5" />
      <path d="M10 5h4" />
    </svg>
  ),
  shield: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z" />
      <path d="M9 12l2 2 4-4" />
    </svg>
  ),
};

export default function WhySection({ hotel }) {
  return (
    <section id="about" className="why-section">
      <div className="container why-inner">
        <div className="why-text">
          <h2>Why Choose {hotel.name}?</h2>
          <p>Your comfort is our priority.</p>

          <div className="why-features">
            {hotel.features.map((f) => (
              <div key={f.title} className="why-feature">
                <div className="why-icon">{icons[f.icon]}</div>
                <span>{f.title}</span>
              </div>
            ))}
          </div>
        </div>

        <div
          className="why-image"
          style={{ backgroundImage: "url(/images/lobby.jpg)" }}
        />
      </div>
    </section>
  );
}