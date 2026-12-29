// src/Services/authService.js
import axios from "axios";
import { apiUrl } from "../config/api";

const BASE_URL = apiUrl("/api/auth");

/* =========================
   REGISTER USER
========================= */
export const registerUser = async (data) => {
  try {
    const res = await axios.post(`${BASE_URL}/register`, data, {
      headers: { "Content-Type": "application/json" }
    });
    return res.data; // Returns { token, userId, name, role }
  } catch (err) {
    console.error("Register API error:", err);
    throw err; // Propagate error to frontend
  }
};

/* =========================
   LOGIN USER
========================= */
export const loginUser = async (data) => {
  try {
    const res = await axios.post(`${BASE_URL}/login`, data, {
      headers: { "Content-Type": "application/json" }
    });
    return res.data; // ✅ Return data with token, user info
  } catch (err) {
    console.error("Login API error:", err.response?.data || err.message);
    throw err; // Propagate error to frontend
  }
};

export const requestPasswordReset = async (email) => {
  const response = await axios.post(`${BASE_URL}/forgot-password`, { email });
  return response.data;
};

export const resetPassword = async (token, password) => {
  const response = await axios.post(`${BASE_URL}/reset-password`, {
    token,
    password,
  });
  return response.data;
};

/* =========================
   ADMIN LOGIN
========================= */
export const adminLoginUser = async (data) => {
  try {
    const res = await axios.post(`${BASE_URL}/admin-login`, data, {
      headers: { "Content-Type": "application/json" }
    });
    return res.data;
  } catch (err) {
    console.error("Admin Login API error:", err.response?.data || err.message);
    throw err;
  }
};

/* =========================
   LOGOUT USER
========================= */
export const logoutUser = async () => {
  try {
    const res = await axios.post(`${BASE_URL}/logout`, {}, {
      headers: getAuthHeaders()
    });
    return res.data;
  } catch (err) {
    console.error("Logout API error:", err.response?.data || err.message);
    throw err;
  }
};

export const recordPresence = () =>
  axios.post(`${BASE_URL}/presence/heartbeat`, {}, {
    headers: getAuthHeaders()
  });

export const getCurrentWeight = async () => {
  const response = await axios.get(`${BASE_URL}/current-weight`, {
    headers: getAuthHeaders()
  });
  return response.data;
};

export const updateCurrentWeight = async (currentWeightKg) => {
  const response = await axios.put(
    `${BASE_URL}/current-weight`,
    { currentWeightKg },
    { headers: getAuthHeaders() }
  );
  return response.data;
};

export const exportPersonalData = async () => {
  const response = await axios.get(`${BASE_URL}/data-export`, {
    headers: getAuthHeaders(),
  });
  return response.data;
};

export const getMyProfile = async () => {
  const response = await axios.get(`${BASE_URL}/profile`, {
    headers: getAuthHeaders(),
  });
  return response.data;
};

export const updateProfileAvatar = async (avatarData) => {
  const response = await axios.put(
    `${BASE_URL}/profile/avatar`,
    { avatarData },
    { headers: getAuthHeaders() },
  );
  return response.data;
};

/* =========================
   COMPLETE NUTRITIONIST PROFILE
========================= */
export const completeNutritionistProfile = async (userId, profileData) => {
  try {
    const res = await axios.post(`${BASE_URL}/complete-nutritionist-profile`, 
      { userId, ...profileData },
      { headers: { "Content-Type": "application/json" } }
    );
    return res.data;
  } catch (err) {
    console.error("Profile completion API error:", err);
    throw err;
  }
};

/* =========================
   HELPER TO GET AUTH HEADER
========================= */
export const getAuthHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem("token")}`
});
