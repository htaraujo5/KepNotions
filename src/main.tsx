import React from "react";
import ReactDOM from "react-dom/client";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import App from "@/app/App";
import "@/shared/styles/tokens.css";
import { useSettingsStore } from "@/shared/stores/workspace";

// Aplica tema salvo antes do primeiro paint do React (evita flash claro).
useSettingsStore.getState().applyTheme();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
