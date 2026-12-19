import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";

export default function LandingPage() {
  const navigate = useNavigate();

  useEffect(() => {
    const handleKeyPress = (e) => {
      // Secret admin access: Ctrl+Shift+A
      if (e.ctrlKey && e.shiftKey && e.key === "A") {
        navigate("/admin-login");
      }
    };

    window.addEventListener("keydown", handleKeyPress);
    return () => window.removeEventListener("keydown", handleKeyPress);
  }, [navigate]);

  return (
    <main className="relative min-h-screen overflow-hidden bg-slate-950 text-white">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(16,185,129,0.25),_transparent_35%),radial-gradient(circle_at_bottom_right,_rgba(59,130,246,0.25),_transparent_35%)]" />
      <div
        className="absolute inset-0 opacity-20"
        style={{ backgroundImage: "url(/assets/landing-hero.jpeg)", backgroundSize: "cover", backgroundPosition: "center" }}
      />
      <div className="relative mx-auto flex min-h-screen max-w-6xl items-center px-6 py-16">
        <div className="max-w-3xl">
          <div className="mb-6 inline-flex rounded-full border border-emerald-300/30 bg-emerald-300/10 px-4 py-2 text-sm font-semibold text-emerald-200">
            Personalized nutrition, powered by AI
          </div>
          <h1 className="text-5xl font-bold leading-tight md:text-7xl">
            Build healthier habits with a plan designed for you.
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-slate-200 md:text-xl">
            Generate personalized meal plans, track calories, and connect with verified nutrition professionals.
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <button
              onClick={() => navigate("/auth-entry")}
              className="rounded-xl bg-emerald-500 px-7 py-4 text-lg font-bold text-slate-950 shadow-xl shadow-emerald-950/30 transition hover:-translate-y-0.5 hover:bg-emerald-400"
            >
              Create your plan
            </button>
            <button
              onClick={() => navigate("/nutritionist-directory")}
              className="rounded-xl border border-white/25 bg-white/10 px-7 py-4 text-lg font-bold backdrop-blur transition hover:bg-white/15"
            >
              Find a nutritionist
            </button>
          </div>
          <p className="mt-5 text-xs text-slate-400">
            AI plans provide educational guidance and are not a substitute for professional medical advice.
          </p>
        </div>
      </div>
    </main>
  );
}
