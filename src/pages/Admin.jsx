import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  fetchDashboardSummary,
  fetchLoginActivity,
  fetchNutritionistSummary,
  fetchPatientDirectory,
  fetchAdminFeedback,
  deleteAccount
} from '../Services/adminService';

export default function Admin() {
  const [logs, setLogs] = useState([]);
  const [summary, setSummary] = useState({
    totalUsers: 0,
    totalNutrenists: 0,
    totalAdmins: 0,
    onlineUsers: 0,
    onlineNutrenists: 0,
    loginsByRole: { totalUsers: 0, totalNutrenists: 0 }
  });
  const [period, setPeriod] = useState('week');
  const [logPeriod, setLogPeriod] = useState('week');
  const [logRole, setLogRole] = useState('all');
  const [nutritionists, setNutritionists] = useState([]);
  const [patients, setPatients] = useState([]);
  const [feedbacks, setFeedbacks] = useState([]);
  const [msg, setMsg] = useState('');
  const [notice, setNotice] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);

  useEffect(() => {
    loadNutritionists();
    loadPatients();
    loadFeedbacks();
  }, []);

  useEffect(() => {
    const loadSummary = async () => {
      try {
        const res = await fetchDashboardSummary(period);
        setSummary(res.data);
      } catch (err) {
        console.error('loadSummary error', err.response?.data || err.message);
        setMsg(err.response?.data?.message || 'Failed to load dashboard summary');
      }
    };

    loadSummary();
  }, [period]);

  useEffect(() => {
    const loadLogs = async () => {
      try {
        const res = await fetchLoginActivity(logPeriod, logRole);
        setLogs(res.data);
      } catch (err) {
        console.error('loadLogs error', err.response?.data || err.message);
        setMsg(err.response?.data?.message || 'Failed to load login logs');
      }
    };

    loadLogs();
  }, [logPeriod, logRole]);

  const loadNutritionists = async () => {
    try {
      const res = await fetchNutritionistSummary();
      setNutritionists(res.data);
    } catch (err) {
      console.error('loadNutritionists error', err.response?.data || err.message);
      setMsg(err.response?.data?.message || 'Failed to load nutritionist summary');
    }
  };

  const loadPatients = async () => {
    try {
      const res = await fetchPatientDirectory();
      setPatients(res.data);
    } catch (err) {
      console.error('loadPatients error', err.response?.data || err.message);
      setMsg(err.response?.data?.message || 'Failed to load patient directory');
    }
  };

  const loadFeedbacks = async () => {
    try {
      const res = await fetchAdminFeedback();
      setFeedbacks(res.data);
    } catch (err) {
      console.error('loadFeedbacks error', err.response?.data || err.message);
      setMsg(err.response?.data?.message || 'Failed to load nutritionist feedback');
    }
  };

  const handleDeleteAccount = async (account) => {
    const accountType = account.role === 'nutrenist' ? 'nutritionist' : 'patient';
    const confirmed = window.confirm(
      `Permanently delete ${accountType} ${account.name} (${account.email}) and all related data? This cannot be undone.`
    );
    if (!confirmed) return;

    setDeletingAccount(true);
    setMsg('');
    setNotice('');
    try {
      const response = await deleteAccount(account.id);
      setNutritionists((current) => current.filter((item) => item.id !== account.id));
      setPatients((current) => current.filter((item) => item.id !== account.id));
      setNotice(response.data.message);

      try {
        const [summaryResponse] = await Promise.all([
          fetchDashboardSummary(period),
          loadNutritionists(),
          loadPatients(),
          loadFeedbacks()
        ]);
        setSummary(summaryResponse.data);
      } catch (refreshError) {
        console.error('Refresh after account deletion failed', refreshError.response?.data || refreshError.message);
      }
    } catch (error) {
      console.error('Delete account error', error.response?.data || error.message);
      setMsg(error.response?.data?.message || 'Failed to delete account');
    } finally {
      setDeletingAccount(false);
    }
  };

  return (
    <div className="container mx-auto p-6 bg-gray-50 min-h-screen">
      <h1 className="text-4xl font-bold mb-8 text-center text-blue-800">Hospital Admin Dashboard</h1>
      {msg && <p className="text-red-500 mb-4 text-center">{msg}</p>}
      {notice && <p className="text-green-700 mb-4 text-center">{notice}</p>}

      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h2 className="text-xl font-semibold text-gray-800">Account activity</h2>
        <label className="flex items-center gap-2 text-sm text-gray-700">
          Login totals for
          <select
            value={period}
            onChange={(event) => setPeriod(event.target.value)}
            className="rounded border border-gray-300 bg-white px-3 py-2"
          >
            <option value="day">Last 24 hours</option>
            <option value="week">Last 7 days</option>
            <option value="month">Last 30 days</option>
          </select>
        </label>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        <div className="bg-white shadow-lg rounded-lg p-6 text-center border-l-4 border-green-500">
          <h2 className="text-2xl font-semibold text-gray-700">Total Clients</h2>
          <p className="text-4xl font-bold text-green-600 mt-2">{summary.totalUsers}</p>
        </div>
        <div className="bg-white shadow-lg rounded-lg p-6 text-center border-l-4 border-blue-500">
          <h2 className="text-2xl font-semibold text-gray-700">Total Nutritionists</h2>
          <p className="text-4xl font-bold text-blue-600 mt-2">{summary.totalNutrenists}</p>
        </div>
        <div className="bg-white shadow-lg rounded-lg p-6 text-center border-l-4 border-purple-500">
          <h2 className="text-2xl font-semibold text-gray-700">Total Admins</h2>
          <p className="text-4xl font-bold text-purple-600 mt-2">{summary.totalAdmins}</p>
        </div>
        <div className="bg-white shadow-lg rounded-lg p-6 text-center border-l-4 border-emerald-500">
          <h2 className="text-2xl font-semibold text-gray-700">Patients Online</h2>
          <p className="text-4xl font-bold text-emerald-600 mt-2">{summary.onlineUsers}</p>
          <p className="mt-1 text-xs text-gray-500">Active within the last 90 seconds</p>
        </div>
        <div className="bg-white shadow-lg rounded-lg p-6 text-center border-l-4 border-cyan-500">
          <h2 className="text-2xl font-semibold text-gray-700">Nutritionists Online</h2>
          <p className="text-4xl font-bold text-cyan-600 mt-2">{summary.onlineNutrenists}</p>
          <p className="mt-1 text-xs text-gray-500">Active within the last 90 seconds</p>
        </div>
        <div className="bg-white shadow-lg rounded-lg p-6 text-center border-l-4 border-amber-500">
          <h2 className="text-2xl font-semibold text-gray-700">Logins in Period</h2>
          <p className="mt-2 text-sm text-gray-700">Patients: <strong>{summary.loginsByRole.totalUsers}</strong></p>
          <p className="text-sm text-gray-700">Nutritionists: <strong>{summary.loginsByRole.totalNutrenists}</strong></p>
          <p className="mt-1 text-xs text-gray-500">Successful logins in the selected period</p>
        </div>
      </div>

      <div className="grid gap-6 mb-8 lg:grid-cols-2">
        <div className="bg-white shadow-lg rounded-lg p-6">
          <h2 className="text-2xl font-semibold mb-4 text-gray-800">Nutritionist Directory</h2>
          <div className="overflow-x-auto">
            <table className="w-full table-auto border-collapse">
              <thead>
                <tr className="bg-gray-100">
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">Name</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">Email</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">Rating</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">Feedbacks</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">Clients</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">Actions</th>
                </tr>
              </thead>
              <tbody>
                {nutritionists.map((nut) => (
                  <tr key={nut.id} className="border-b border-gray-200 hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm text-gray-900">{nut.name}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">{nut.email}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">{nut.averageRating || 'N/A'}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">{nut.totalFeedbacks}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">{nut.patientCount}</td>
                    <td className="px-4 py-3 text-sm">
                      <div className="flex flex-wrap items-center gap-3">
                        <Link className="text-blue-600 hover:underline" to={`/admin/nutritionist/${nut.id}`}>View profile</Link>
                        <button
                          type="button"
                          onClick={() => handleDeleteAccount({ ...nut, role: 'nutrenist' })}
                          disabled={deletingAccount}
                          className="font-semibold text-red-600 hover:text-red-800 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {nutritionists.length === 0 && (
                  <tr>
                    <td colSpan="6" className="px-4 py-6 text-center text-sm text-gray-500">No nutritionists found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white shadow-lg rounded-lg p-6">
          <h2 className="text-2xl font-semibold mb-4 text-gray-800">Patient Directory</h2>
          <div className="overflow-x-auto">
            <table className="w-full table-auto border-collapse">
              <thead>
                <tr className="bg-gray-100">
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">Name</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">Email</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">Diet Plan</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">Joined</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">Actions</th>
                </tr>
              </thead>
              <tbody>
                {patients.map((patient) => (
                  <tr key={patient.id} className="border-b border-gray-200 hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm text-gray-900">{patient.name}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">{patient.email}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">
                      {patient.hasDietPlan ? (
                        <span className="text-green-600 font-semibold">Yes</span>
                      ) : (
                        <span className="text-yellow-600">No</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900">{new Date(patient.joinedAt).toLocaleDateString()}</td>
                    <td className="px-4 py-3 text-sm">
                      <button
                        type="button"
                        onClick={() => handleDeleteAccount({ ...patient, role: 'user' })}
                        disabled={deletingAccount}
                        className="font-semibold text-red-600 hover:text-red-800 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {patients.length === 0 && (
            <p className="px-4 py-6 text-center text-sm text-gray-500">No patients found.</p>
          )}
        </div>
      </div>

      <div className="bg-white shadow-lg rounded-lg p-6">
        <h2 className="text-2xl font-semibold mb-4 text-gray-800">Latest Nutritionist Feedback</h2>
        <div className="space-y-4">
          {feedbacks.slice(0, 8).map((feedback) => (
            <div key={feedback._id} className="rounded-xl border border-gray-200 p-4 bg-gray-50">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <span className="font-semibold text-gray-800">{feedback.nutritionistId?.name || 'Nutritionist'}</span>
                <span className="text-sm text-gray-500">{feedback.rating}/5</span>
              </div>
              <p className="text-sm text-gray-700 mb-2">{feedback.comment || 'No comment provided'}</p>
              <div className="text-xs text-gray-500 flex flex-wrap gap-3">
                <span>Client: {feedback.userId?.name || 'Unknown'}</span>
                <span>{new Date(feedback.timestamp).toLocaleString()}</span>
              </div>
            </div>
          ))}
          {feedbacks.length === 0 && <p className="text-gray-600">No feedback data is available yet.</p>}
        </div>
      </div>

      <div className="bg-white shadow-lg rounded-lg p-6 mt-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-semibold text-gray-800">Login Activity</h2>
          <div className="flex flex-wrap gap-3">
            <label className="flex items-center gap-2 text-sm text-gray-700">
              Period
              <select
                value={logPeriod}
                onChange={(event) => setLogPeriod(event.target.value)}
                className="rounded border border-gray-300 bg-white px-3 py-2"
              >
                <option value="day">Last 24 hours</option>
                <option value="week">Last 7 days</option>
                <option value="month">Last 30 days</option>
                <option value="all">All time</option>
              </select>
            </label>
            <label className="flex items-center gap-2 text-sm text-gray-700">
              Account type
              <select
                value={logRole}
                onChange={(event) => setLogRole(event.target.value)}
                className="rounded border border-gray-300 bg-white px-3 py-2"
              >
                <option value="all">All</option>
                <option value="user">Patients</option>
                <option value="nutrenist">Nutritionists</option>
                <option value="admin">Admins</option>
              </select>
            </label>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full table-auto border-collapse">
            <thead>
              <tr className="bg-gray-100">
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">User</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">Role</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">Action</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log, index) => (
                <tr key={index} className="border-b border-gray-200 hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm text-gray-900">{log.userId ? `${log.userId.name} (${log.userId.email})` : 'Unknown'}</td>
                  <td className="px-4 py-3 text-sm text-gray-900">
                    {log.userId?.role === 'nutrenist' ? 'Nutritionist' : log.userId?.role === 'user' ? 'Patient' : log.userId?.role || 'Unknown'}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-900">{log.action}</td>
                  <td className="px-4 py-3 text-sm text-gray-900">{new Date(log.timestamp).toLocaleString()}</td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr>
                  <td colSpan="4" className="px-4 py-6 text-center text-sm text-gray-500">
                    No login activity found for these filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}