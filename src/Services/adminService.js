import axios from 'axios';
import { apiUrl } from '../config/api';
const API = apiUrl('/api/admin');

const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    Authorization: token ? `Bearer ${token}` : ''
  };
};

export const fetchLoginLogs = () => axios.get(`${API}/login-logs`, { headers: getAuthHeaders() });
export const fetchDashboardSummary = (period) => axios.get(`${API}/dashboard-summary`, {
  headers: getAuthHeaders(),
  params: { period }
});
export const fetchLoginActivity = (period, role) => axios.get(`${API}/login-logs`, {
  headers: getAuthHeaders(),
  params: { period, role }
});
export const fetchNutritionistSummary = () => axios.get(`${API}/nutritionists`, { headers: getAuthHeaders() });
export const fetchNutritionistDetails = (id) => axios.get(`${API}/nutritionists/${id}`, { headers: getAuthHeaders() });
export const fetchPatientDirectory = () => axios.get(`${API}/patients`, { headers: getAuthHeaders() });
export const fetchAdminFeedback = () => axios.get(`${API}/feedback`, { headers: getAuthHeaders() });
export const deleteAccount = (id) => axios.delete(`${API}/users/${id}`, { headers: getAuthHeaders() });