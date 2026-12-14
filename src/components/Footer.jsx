import "../styles/about.css";

export default function Footer({ hotelName }) {
  const year = new Date().getFullYear();

  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div className="footer-powered">
          Powered by <strong>QuickScan</strong>
        </div>
        <div className="footer-copy">
          © {year} {hotelName}. All rights reserved.
        </div>
      </div>
    </footer>
  );
}