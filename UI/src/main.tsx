import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import App from "./App";
import { store } from "./store/store";
import "./index.css";

const rootElement = document.getElementById("root");
if (!rootElement) throw new Error('Could not mount the app: missing element with id "root".');

createRoot(rootElement).render(
  <StrictMode>
    <Provider store={store}><App /></Provider>
  </StrictMode>,
);
