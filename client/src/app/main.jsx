import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import { AuthProvider } from "./providers/AuthProvider.jsx";
import { SocketProvider } from "./providers/SocketProvider.jsx";
import AuthRedirectHandler from "./routes/AuthRedirectHandler.jsx";
import "../styles/style.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <SocketProvider>
          <AuthRedirectHandler />
          <App />
        </SocketProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
