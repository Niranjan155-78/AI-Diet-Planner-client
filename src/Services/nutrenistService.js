import axios from 'axios';
import { apiUrl } from '../config/api';
const API = apiUrl('/api/nutrenist');
const ADMIN_API = apiUrl('/api/admin');
const MESSAGES_API = apiUrl('/api/messages');

const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    Authorization: token ? `Bearer ${token}` : ''
  };
};

export const fetchUsers = () => axios.get(`${API}/users`, { headers: getAuthHeaders() });
export const updateUserRole = (id, role) =>
  axios.put(`${API}/users/${id}/role`, { role }, { headers: getAuthHeaders() });
export const fetchLoginLogs = () => axios.get(`${API}/login-logs`, { headers: getAuthHeaders() });
export const fetchDietFollowers = () => axios.get(`${API}/diet-followers`, { headers: getAuthHeaders() });
export const fetchFeedback = () => axios.get(`${API}/feedback`, { headers: getAuthHeaders() });
export const fetchRatings = () => axios.get(`${API}/ratings`, { headers: getAuthHeaders() });
export const fetchConversations = () =>
  axios.get(`${MESSAGES_API}/conversations`, { headers: getAuthHeaders() });
export const fetchNutritionists = () => axios.get(`${API}/nutritionists`);
export const fetchAvailableNutritionists = () =>
  axios.get(`${ADMIN_API}/nutritionists-available`);

export const savePatientDietPlan = (patientId, plan) =>
  axios.put(`${API}/patients/${patientId}/diet-plan`, plan, {
    headers: getAuthHeaders(),
  });
