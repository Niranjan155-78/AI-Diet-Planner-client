import React from "react";
import { useNavigate } from "react-router-dom";

export default function AuthEntry() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-green-50 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-800 mb-4">Welcome to AI Diet Planner</h1>
          <p className="text-gray-600 text-lg">Choose how you'd like to get started</p>
        </div>

        {/* Three Options Container */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Sign In Card */}
          <div className="bg-white rounded-lg shadow-lg p-8 hover:shadow-xl transition-shadow">
            <div className="text-4xl mb-4 text-blue-500">👤</div>
            <h2 className="text-2xl font-bold text-gray-800 mb-4">Sign In</h2>
            <p className="text-gray-600 mb-6">
              Already have an account? Sign in to access your personalized diet plans and progress tracking.
            </p>
            <button
              onClick={() => navigate("/login")}
              className="w-full bg-blue-500 hover:bg-blue-600 text-white font-bold py-3 rounded-lg transition-colors duration-200"
            >
              Sign In
            </button>
          </div>

          {/* Register Card */}
          <div className="bg-white rounded-lg shadow-lg p-8 hover:shadow-xl transition-shadow">
            <div className="text-4xl mb-4 text-green-500">✨</div>
            <h2 className="text-2xl font-bold text-gray-800 mb-4">Register</h2>
            <p className="text-gray-600 mb-6">
              New user? Create an account to save meal plans, track progress, and access nutrition chat.
            </p>
            <button
              onClick={() => navigate("/register")}
              className="w-full bg-green-500 hover:bg-green-600 text-white font-bold py-3 rounded-lg transition-colors duration-200"
            >
              Create Account
            </button>
          </div>

          {/* Guest Card */}
          <div className="bg-white rounded-lg shadow-lg p-8 hover:shadow-xl transition-shadow">
            <div className="text-4xl mb-4 text-purple-500">🚀</div>
            <h2 className="text-2xl font-bold text-gray-800 mb-4">Guest Mode</h2>
            <p className="text-gray-600 mb-6">
              Want to try without signing up? Create a diet plan instantly as a guest user.
            </p>
            <button
              onClick={() => navigate("/guest-diet-plan")}
              className="w-full bg-purple-500 hover:bg-purple-600 text-white font-bold py-3 rounded-lg transition-colors duration-200"
            >
              Create as Guest
            </button>
          </div>

        </div>

        {/* Back Button */}
        <div className="text-center mt-8">
          <button
            onClick={() => navigate("/")}
            className="text-gray-600 hover:text-gray-800 font-medium underline"
          >
            ← Back to Home
          </button>
        </div>
      </div>
    </div>
  );
}
