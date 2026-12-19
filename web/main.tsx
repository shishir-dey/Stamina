import { createRoot } from "react-dom/client";
import Home from "../app/page";
import "../app/globals.css";
createRoot(document.getElementById("root")!).render(<Home />);
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  navigator.serviceWorker
    .register(import.meta.env.BASE_URL + "sw.js")
    .catch(() => console.warn("Offline mode unavailable"));
}
