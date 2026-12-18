import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "@fontsource-variable/source-sans-3/wght.css";
import "@fontsource-variable/fraunces";
import "@fontsource/caveat/600.css";
import "@fontsource/caveat/700.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/600.css";
import "./index.css";
import App from "./App";
import { StoreProvider } from "./context/StoreContext";
import { ToastProvider } from "./context/ToastContext";

// Vite's BASE_URL is "/" for root deploys or "/<repo>/" for GitHub Pages.
const routerBasename = import.meta.env.BASE_URL.replace(/\/$/, "") || undefined;

// Enable scroll-reveal CSS before React paints, unless the visitor prefers reduced motion.
if (
  typeof window !== "undefined" &&
  "IntersectionObserver" in window &&
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches
) {
  document.documentElement.dataset.scrollReveal = "on";
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter basename={routerBasename}>
      <StoreProvider>
        <ToastProvider>
          <App />
        </ToastProvider>
      </StoreProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
