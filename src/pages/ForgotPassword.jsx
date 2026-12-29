import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { requestPasswordReset } from '../Services/authService';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setMsg('');
    setError('');
    setSending(true);
    try {
      const response = await requestPasswordReset(email);
      setMsg(response.message);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          'Unable to send a reset link. Please try again.',
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <div className="bg-white p-8 rounded-lg shadow-md w-full max-w-md">
        <h3 className="text-2xl font-bold text-center mb-6">Forgot Password</h3>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <input
              type="email"
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <button
            disabled={sending}
            className="w-full bg-blue-500 text-white py-2 rounded-md hover:bg-blue-600 transition duration-200 disabled:opacity-60"
          >
            {sending ? 'Sending...' : 'Send Reset Link'}
          </button>
        </form>
        <p className="text-center mt-4">
          <Link to="/login" className="text-blue-500 hover:underline">Back to Login</Link>
        </p>
        {msg && <p role="status" className="text-green-600 text-center mt-4">{msg}</p>}
        {error && <p role="alert" className="text-red-600 text-center mt-4">{error}</p>}
      </div>
    </div>
  );
}