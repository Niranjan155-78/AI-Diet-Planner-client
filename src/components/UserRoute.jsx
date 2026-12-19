import React from "react";
import { Navigate } from "react-router-dom";

export default function UserRoute({ children }) {
  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");

  if (!token) return <Navigate to="/login" replace />;
  if (role === "nutrenist") return <Navigate to="/nutrenist" replace />;
  if (role === "admin") return <Navigate to="/admin" replace />;
  return children;
}
