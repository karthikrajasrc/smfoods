import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "./index.css";
import { CartProvider } from "./context/CartContext";
import { BrandContactProvider } from "./context/BrandContactContext";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <CartProvider>
        <BrandContactProvider>
          <App />
        </BrandContactProvider>
      </CartProvider>
    </BrowserRouter>
  </React.StrictMode>
);
