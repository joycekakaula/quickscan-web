import { useEffect, useMemo, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { getHotel } from "../services/api";
import { cleanRoom } from "../utils/room";
import "../styles/booking.css";
import "../styles/dashboard.css";
import "../styles/bookings.css";
import "../styles/qr.css";

// Turns "101-105, 204" into ["101","102","103","104","105","204"]
function parseNumbers(text) {
  const out = [];
  text.split(",").forEach((part) => {
    const p = part.trim();
    if (!p) return;

    const range = p.match(/^(\d+)\s*-\s*(\d+)$/);
    if (range) {
      const from = Number(range[1]);
      const to = Number(range[2]);
      if (from <= to && to - from < 200) {
        for (let n = from; n <= to; n++) out.push(String(n));
        return;
      }
    }

    const clean = cleanRoom(p);
    if (clean) out.push(clean);
  });
  return [...new Set(out)].slice(0, 300);
}

function QrCard({ title, subtitle, url, filename }) {
  const box = useRef(null);

  function download() {
    const svg = box.current.querySelector("svg");
    const xml = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([xml], { type: "image/svg+xml" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${filename}.svg`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  return (
    <div className="qr-card">
      <div className="qr-box" ref={box}>
        <QRCodeSVG value={url} size={180} level="M" marginSize={2} />
      </div>
      <h3>{title}</h3>
      {subtitle && <p>{subtitle}</p>}
      <span className="qr-url">{url}</span>
      <button className="act-btn" onClick={download}>Download</button>
    </div>
  );
}

export default function QrCodesPage() {
  const [business, setBusiness] = useState(null);
  const [error, setError] = useState(false);
  const [base, setBase] = useState(window.location.origin);
  const [spotText, setSpotText] = useState("");

  useEffect(() => {
    getHotel()
      .then((b) => {
        setBusiness(b);
        setSpotText(b.spotLabel === "Table" ? "1-12" : "101-106, 201-206");
      })
      .catch(() => setError(true));
  }, []);

  const spots = useMemo(() => parseNumbers(spotText), [spotText]);

  if (error) return <p>Could not load the QR codes. Please try again.</p>;
  if (!business) return <p>Loading...</p>;

  const has = (m) => business.modules.includes(m);
  const label = business.spotLabel || "Room";
  const isTable = label === "Table";
  const site = base.trim().replace(/\/+$/, "");

  // Every address starts with /b/<this business>, so a scan opens this business only
  const root = `${site}/b/${business.slug}`;

  // Main codes carry ?src=qr so the analytics page can count a scan.
  // Room and table codes are counted by their own address.
  const mainUrl = (path) =>
    path.startsWith("#") || path === "" ? `${root}?src=qr${path}` : `${root}${path}?src=qr`;
  const spotUrl = (route, n) => `${root}/${route}/${n}`;
  const file = (name) => `qr-${business.slug}-${name}`;

  const fixed = [];
  if (has("rooms")) {
    fixed.push({
      title: "Reception",
      subtitle: "Walk-in guests: see rooms and book",
      path: "#rooms",
      name: "reception",
    });
  } else {
    fixed.push({
      title: "Welcome page",
      subtitle: `Meet ${business.name}`,
      path: "",
      name: "welcome",
    });
  }
  if (has("menu")) {
    fixed.push({
      title: "Menu",
      subtitle: isTable ? "See the menu and order" : "Order food to your room",
      path: "/menu",
      name: "menu",
    });
  }
  if (has("services")) {
    fixed.push({
      title: "Services",
      subtitle: "Laundry, transfers and more",
      path: "#services",
      name: "services",
    });
  }

  const showSpots = has("rooms") || (isTable && has("menu"));
  const spotRoute = isTable ? "table" : "room";

  return (
    <>
      <div className="qr-intro">
        <p>
          These codes belong to {business.name}. A guest who scans one opens {business.name}'s page
          only. Print each code where guests need it. Every code also shows its web address
          underneath, so a guest who cannot scan can type it instead.
        </p>
      </div>

      <div className="qr-tools">
        <div className="form-field">
          <label htmlFor="qrbase">Website address</label>
          <input id="qrbase" value={base} onChange={(e) => setBase(e.target.value)} />
          <p className="field-hint">
            When the website goes live, change this to the real address, for example
            https://quickscan.example.
          </p>
        </div>

        <button className="btn btn-accent" onClick={() => window.print()}>
          Print all codes
        </button>
      </div>

      <h2 className="qr-section-title">Main codes</h2>
      <p className="qr-section-note">
        Use clearly labelled signs so guests know what each code does.
      </p>

      <div className="qr-grid">
        {fixed.map((f) => (
          <QrCard
            key={f.name}
            title={f.title}
            subtitle={f.subtitle}
            url={mainUrl(f.path)}
            filename={file(f.name)}
          />
        ))}
      </div>

      {showSpots && (
        <>
          <h2 className="qr-section-title">{label} codes</h2>

          <div className="qr-tools">
            <div className="form-field">
              <label htmlFor="qrspots">{label} numbers</label>
              <input
                id="qrspots"
                value={spotText}
                onChange={(e) => setSpotText(e.target.value)}
              />
              <p className="field-hint">
                Use commas and ranges, for example: {isTable ? "1-12, 20" : "101-110, 204, 305"}.{" "}
                {spots.length} {label.toLowerCase()} code{spots.length === 1 ? "" : "s"} below.
              </p>
            </div>
          </div>

          <div className="qr-grid">
            {spots.map((n) => (
              <QrCard
                key={n}
                title={`${label} ${n}`}
                subtitle={isTable ? "Order from your table" : "Order food and request services"}
                url={spotUrl(spotRoute, n)}
                filename={file(`${spotRoute}-${n}`)}
              />
            ))}
          </div>
        </>
      )}
    </>
  );
}