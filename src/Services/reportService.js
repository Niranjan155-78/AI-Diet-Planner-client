import axios from 'axios';
import { apiUrl } from '../config/api';
const API = apiUrl('/api/report');
export const downloadReport = (payload) => axios.post(`${API}/download`, payload, { responseType: 'blob' });
