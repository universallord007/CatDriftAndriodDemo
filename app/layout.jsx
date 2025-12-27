import "./globals.css";
import React from "react";

export const metadata = {
  title: "CATDRIFT 🐱🏎️",
  description: "Level-based cat racing game",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
