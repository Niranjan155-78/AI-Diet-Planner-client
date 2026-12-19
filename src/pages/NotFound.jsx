import React from "react";
import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <main className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
      <div className="max-w-lg text-center">
        <p className="text-sm font-bold uppercase tracking-widest text-blue-600">404</p>
        <h1 className="mt-3 text-4xl font-bold text-slate-900">Page not found</h1>
        <p className="mt-4 text-slate-600">
          The page you requested does not exist or may have moved.
        </p>
        <Link
          to="/"
          className="mt-7 inline-flex rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700"
        >
          Return home
        </Link>
      </div>
    </main>
  );
}
