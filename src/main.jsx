import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import { setPublicSlug } from "./utils/tenant";
import { restoreRegistered, persistRegistered } from "./services/registry";
import "./styles/global.css";

// Testing aid: bring back businesses registered earlier, and save them when the page closes
restoreRegistered();
window.addEventListener("pagehide", persistRegistered);
window.addEventListener("beforeunload", persistRegistered);

// "/quickscan-web" on GitHub Pages (comes from base in vite.config.js)
const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

// Remove the base so /quickscan-web/b/river-grill/menu is read as /b/river-grill/menu
const path = window.location.pathname.startsWith(BASE)
  ? window.location.pathname.slice(BASE.length)
  : window.location.pathname;

// An address like /b/river-grill/menu belongs to the business "river-grill".
const match = path.match(/^\/b\/([a-zA-Z0-9-]+)/);
setPublicSlug(match ? match[1].toLowerCase() : null);

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter basename={BASE + (match ? match[0] : "")}>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);