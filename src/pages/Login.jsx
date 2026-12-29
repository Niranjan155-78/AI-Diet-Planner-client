import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { loginUser } from "../Services/authService";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [msg, setMsg] = useState(location.state?.message || "");

  const submit = async (e) => {
    e.preventDefault();
    try {
      const res = await loginUser(form);
      // authService.loginUser returns `res.data` already, so store values directly
      localStorage.setItem("token", res.token);
      localStorage.setItem("role", res.user.role);
      localStorage.setItem("userId", res.user._id);
      localStorage.setItem("userName", res.user.name);

      // Show welcome alert
      alert(`Welcome ${res.user.name}! 👋`);

      navigate(res.user.role === "nutrenist" ? "/nutrenist" : "/dashboard");
    } catch (err) {
      console.error(err);
      setMsg(
        err.response?.data?.message ||
          (err.request
            ? "Unable to reach the server. Please try again."
            : "Login failed. Please try again."),
      );
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center">
      <form
        onSubmit={submit}
        className="bg-white p-6 rounded shadow-md w-full max-w-md"
      >
        <h2 className="text-2xl font-bold mb-4">Login</h2>
        <input
          type="email"
          placeholder="Email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          className="w-full mb-3 p-2 border rounded"
        />
        <input
          type="password"
          placeholder="Password"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          className="w-full mb-3 p-2 border rounded"
        />
        <button className="w-full bg-blue-500 text-white py-2 rounded hover:bg-blue-600">
          Login
        </button>
        <p className="mt-3 text-right">
          <Link to="/forgot-password" className="text-blue-600 hover:underline">
            Forgot password?
          </Link>
        </p>
        {msg && (
          <p
            className={`${location.state?.message ? "text-green-600" : "text-red-500"} mt-2`}
          >
            {msg}
          </p>
        )}
      </form>
    </div>
  );
}
