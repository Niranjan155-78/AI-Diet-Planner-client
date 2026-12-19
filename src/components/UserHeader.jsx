import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { FaSignOutAlt, FaCog } from "react-icons/fa";
import { getMyProfile, logoutUser } from "../Services/authService";

export default function UserHeader() {
  const navigate = useNavigate();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [userName] = useState(
    localStorage.getItem("userName") || localStorage.getItem("name") || "User",
  );
  const userInitial = userName.charAt(0).toUpperCase();
  const isClient = localStorage.getItem("role") === "user";
  const [avatarData, setAvatarData] = useState("");

  useEffect(() => {
    if (!isClient) return;
    getMyProfile()
      .then((profile) => setAvatarData(profile.avatarData || ""))
      .catch((error) => {
        console.error(
          "Failed to load profile photo:",
          error.response?.data || error.message,
        );
      });
  }, [isClient]);

  const handleLogout = async () => {
    try {
      await logoutUser();
    } catch (error) {
      console.error("Logout API error:", error.response?.data || error.message);
    }
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    localStorage.removeItem("userId");
    localStorage.removeItem("userName");
    localStorage.removeItem("name");
    navigate("/");
  };

  return (
    <div className="relative z-50">
      <div className="relative">
        <button
          type="button"
          aria-label="Open profile menu"
          aria-expanded={isDropdownOpen}
          onClick={() => setIsDropdownOpen(!isDropdownOpen)}
          className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-gradient-to-r from-green-500 to-emerald-600 font-semibold text-white transition-all hover:shadow-lg hover:scale-105"
          title={userName}
        >
          {avatarData ? (
            <img
              src={avatarData}
              alt=""
              className="h-full w-full rounded-full object-cover"
            />
          ) : (
            userInitial
          )}
        </button>

        {isDropdownOpen && (
          <div className="absolute right-0 mt-2 w-56 rounded-lg border border-gray-200 bg-white py-2 text-gray-800 shadow-2xl">
            <div className="px-4 py-3 border-b border-gray-200">
              <p className="text-sm text-gray-600">Logged in as</p>
              <p className="font-semibold text-gray-900">{userName}</p>
            </div>

            {isClient && (
              <button
                type="button"
                onClick={() => {
                  navigate("/profile");
                  setIsDropdownOpen(false);
                }}
                className="flex w-full items-center gap-2 px-4 py-2 text-left text-gray-700 hover:bg-gray-100"
              >
                <FaCog size={16} /> Profile Settings
              </button>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-2 border-t border-gray-200 px-4 py-2 text-left text-red-600 hover:bg-red-50"
            >
              <FaSignOutAlt size={16} /> Logout
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
