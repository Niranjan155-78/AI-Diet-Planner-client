import React, { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { recordPresence } from "../Services/authService";
import UserHeader from "./UserHeader";

export default function NavBar() {
  const location = useLocation();
  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");
  const name = localStorage.getItem("userName") || localStorage.getItem("name");

  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!token || !["user", "nutrenist"].includes(role)) return undefined;

    const heartbeat = () => {
      recordPresence().catch((error) => {
        console.error("Presence heartbeat error:", error.response?.data || error.message);
      });
    };

    heartbeat();
    const intervalId = setInterval(heartbeat, 30000);
    return () => clearInterval(intervalId);
  }, [token, role]);

  const hideNav =
    location.pathname === "/" ||
    location.pathname === "/auth-entry" ||
    location.pathname === "/guest-diet-plan";
  if (hideNav) {
    return null;
  }

  return (
    <>
      <nav className="bg-blue-600 text-white p-4">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div className="flex items-center space-x-4">
            <Link to="/" className="text-xl font-bold">
              AI Diet Planner
            </Link>
            {token && name && (
              <span className="text-lg">Welcome, {name.split(" ")[0]}</span>
            )}
          </div>

          {/* hamburger for small screens */}
          <button
            className="md:hidden focus:outline-none"
            onClick={() => setMenuOpen((o) => !o)}
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d={
                  menuOpen ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"
                }
              />
            </svg>
          </button>

          <div
            className={`space-x-4 ${menuOpen ? "block" : "hidden"} md:flex md:items-center md:space-x-4`}
          >
            {!token ? (
              <>
                <Link
                  onClick={() => setMenuOpen(false)}
                  to="/login"
                  className="hover:underline block md:inline"
                >
                  Login
                </Link>
                <Link
                  onClick={() => setMenuOpen(false)}
                  to="/register"
                  className="hover:underline block md:inline"
                >
                  Register
                </Link>
              </>
            ) : (
              <>
                {role === "nutrenist" && (
                  <>
                    <Link
                      onClick={() => setMenuOpen(false)}
                      to="/nutrenist"
                      className="hover:underline block md:inline"
                    >
                      Nutritionist Dashboard
                    </Link>
                    <Link
                      onClick={() => setMenuOpen(false)}
                      to="/nutritionist-chat"
                      className="hover:underline block md:inline"
                    >
                      Patient Messages
                    </Link>
                  </>
                )}
                {role === "admin" && (
                  <Link
                    onClick={() => setMenuOpen(false)}
                    to="/admin"
                    className="hover:underline block md:inline"
                  >
                    Admin Dashboard
                  </Link>
                )}
                {role !== "nutrenist" && role !== "admin" && (
                  <>
                    <Link
                      onClick={() => setMenuOpen(false)}
                      to="/dashboard"
                      className="hover:underline block md:inline"
                    >
                      Dashboard
                    </Link>
                    <Link
                      onClick={() => setMenuOpen(false)}
                      to="/calories"
                      className="hover:underline block md:inline"
                    >
                      Calories
                    </Link>
                    <Link
                      onClick={() => setMenuOpen(false)}
                      to="/my-plans"
                      className="hover:underline block md:inline"
                    >
                      My Plans
                    </Link>
                  </>
                )}
              </>
            )}
            {token && <UserHeader />}
          </div>
        </div>
      </nav>
    </>
  );
}
