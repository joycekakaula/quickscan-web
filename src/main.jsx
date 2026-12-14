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

// An address like /b/river-grill/menu belongs to the business "river-grill".
// The router treats /b/river-grill as the site's root, so every existing link keeps working.
const match = window.location.pathname.match(/^\/b\/([a-zA-Z0-9-]+)/);
setPublicSlug(match ? match[1].toLowerCase() : null);

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter basename={match ? match[0] : "/"}>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);