import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  getLastPlan,
  getNutritionistDietPlans,
} from "../Services/dietService";
import {
  FaCalendarAlt,
  FaChartLine,
  FaBookOpen,
  FaHeart,
  FaUtensils,
  FaStar,
} from "react-icons/fa";
import CallWindow from "../components/CallWindow";
import { connectCallSocket } from "../Services/callSocket";
import { submitFeedback } from "../Services/feedbackService";
import { fetchNutritionists } from "../Services/nutrenistService";

export default function Dashboard() {
  const navigate = useNavigate();
  const isUser = localStorage.getItem("role") === "user";
  const [lastPlan, setLastPlan] = useState(null);
  const [nutritionistPlan, setNutritionistPlan] = useState(null);
  const [nutritionistPlanLoading, setNutritionistPlanLoading] = useState(true);
  const [nutritionistPlanError, setNutritionistPlanError] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [nutritionists, setNutritionists] = useState([]);
  const [nutritionistsLoading, setNutritionistsLoading] = useState(false);
  const [selectedNutritionist, setSelectedNutritionist] = useState("");
  const [feedbackRating, setFeedbackRating] = useState(0);
  const [feedbackComment, setFeedbackComment] = useState("");
  const [feedbackSubmitting, setFeedbackSubmitting] = useState(false);
  const [feedbackStatus, setFeedbackStatus] = useState("");
  const [feedbackError, setFeedbackError] = useState("");
  const [callSocket, setCallSocket] = useState(null);
  const [incomingCall, setIncomingCall] = useState(null);
  const [activeCall, setActiveCall] = useState(null);
  const [callError, setCallError] = useState("");

  useEffect(() => {
    const userName = localStorage.getItem("userName");
    if (userName) {
      const welcomed = sessionStorage.getItem("welcomeShown");
      if (!welcomed) {
        setTimeout(() => {
          alert(`Welcome ${userName}! 👋 Ready to reach your wellness goals?`);
          sessionStorage.setItem("welcomeShown", "true");
        }, 500);
      }
    }
  }, []);

  useEffect(() => {
    const loadLastPlan = async () => {
      try {
        const plan = await getLastPlan();
        if (plan && !plan.message) {
          setLastPlan(plan);
        }
      } catch (err) {
        console.error("Failed to load last plan:", err);
        setError(err.message || "Unable to load your most recent plan.");
      } finally {
        setLoading(false);
      }
    };

    loadLastPlan();
  }, []);

  useEffect(() => {
    if (!isUser) {
      setNutritionistPlanLoading(false);
      return;
    }

    const loadNutritionistPlan = async () => {
      try {
        const plans = await getNutritionistDietPlans();
        setNutritionistPlan(Array.isArray(plans) ? plans[0] || null : null);
      } catch (err) {
        console.error("Failed to load nutritionist diet plan:", err);
        setNutritionistPlanError(
          err.message || "Unable to load your nutritionist's diet plan.",
        );
      } finally {
        setNutritionistPlanLoading(false);
      }
    };

    loadNutritionistPlan();
  }, [isUser]);

  useEffect(() => {
    if (!isUser) return;

    const loadNutritionists = async () => {
      setNutritionistsLoading(true);
      try {
        const response = await fetchNutritionists();
        setNutritionists(response.data);
      } catch (err) {
        console.error("Failed to load nutritionists for feedback:", err);
        setFeedbackError(
          err.response?.data?.message || "Unable to load nutritionists.",
        );
      } finally {
        setNutritionistsLoading(false);
      }
    };

    loadNutritionists();
  }, [isUser]);

  useEffect(() => {
    if (!isUser) return;

    const socket = connectCallSocket();
    const handleIncomingCall = (call) => {
      setCallError("");
      setIncomingCall(call);
    };
    const handleCallEnded = ({ callId }) => {
      setIncomingCall((current) =>
        current?.callId === callId ? null : current,
      );
      setActiveCall((current) => (current?.callId === callId ? null : current));
    };
    const handleCallError = ({ message }) => {
      setCallError(message || "Unable to connect the call.");
    };

    socket.on("call:incoming", handleIncomingCall);
    socket.on("call:ended", handleCallEnded);
    socket.on("call:declined", handleCallEnded);
    socket.on("call:unanswered", handleCallEnded);
    socket.on("call:answered-elsewhere", handleCallEnded);
    socket.on("call:error", handleCallError);
    setCallSocket(socket);

    return () => {
      socket.off("call:incoming", handleIncomingCall);
      socket.off("call:ended", handleCallEnded);
      socket.off("call:declined", handleCallEnded);
      socket.off("call:unanswered", handleCallEnded);
      socket.off("call:answered-elsewhere", handleCallEnded);
      socket.off("call:error", handleCallError);
      socket.disconnect();
    };
  }, [isUser]);

  const acceptIncomingCall = () => {
    if (!incomingCall || !callSocket) return;
    callSocket.emit("call:accept", { callId: incomingCall.callId });
    setActiveCall({
      ...incomingCall,
      socket: callSocket,
      peerName: incomingCall.callerName,
      isCaller: false,
    });
    setIncomingCall(null);
  };

  const declineIncomingCall = () => {
    if (incomingCall && callSocket) {
      callSocket.emit("call:decline", { callId: incomingCall.callId });
    }
    setIncomingCall(null);
  };

  const closeCall = useCallback(() => setActiveCall(null), []);

  const handleFeedbackSubmit = async (event) => {
    event.preventDefault();
    setFeedbackStatus("");
    setFeedbackError("");

    if (!selectedNutritionist || feedbackRating < 1) {
      setFeedbackError("Select a nutritionist and choose a rating from 1 to 5 stars.");
      return;
    }

    setFeedbackSubmitting(true);
    try {
      const response = await submitFeedback(
        selectedNutritionist,
        feedbackRating,
        feedbackComment.trim(),
      );
      setFeedbackStatus(response.data?.message || "Feedback submitted successfully.");
      setFeedbackRating(0);
      setFeedbackComment("");
    } catch (err) {
      console.error("Failed to submit nutritionist feedback:", err);
      setFeedbackError(
        err.response?.data?.message || "Unable to submit feedback. Please try again.",
      );
    } finally {
      setFeedbackSubmitting(false);
    }
  };

  return (
    <div
      className="relative min-h-screen bg-slate-50 py-8 px-4"
      style={{
        backgroundImage:
          "radial-gradient(ellipse at 10% 12%, rgba(52, 211, 153, 0.3), transparent 34%), radial-gradient(ellipse at 90% 25%, rgba(56, 189, 248, 0.28), transparent 36%), radial-gradient(ellipse at 48% 96%, rgba(167, 139, 250, 0.22), transparent 38%), linear-gradient(135deg, #f8fafc 0%, #ecfdf5 48%, #eff6ff 100%), radial-gradient(rgba(15, 118, 110, 0.09) 1px, transparent 1px)",
        backgroundSize: "auto, auto, auto, auto, 26px 26px",
      }}
    >
      {callError && (
        <p
          role="alert"
          className="fixed left-4 top-20 z-[70] rounded-lg bg-red-100 p-3 text-red-700 shadow-lg"
        >
          {callError}
        </p>
      )}
      {incomingCall && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-gray-950/80 p-4">
          <div className="w-full max-w-sm rounded-xl bg-white p-6 text-center shadow-xl">
            <h2 className="text-xl font-bold text-gray-800">
              Incoming nutritionist call
            </h2>
            <p className="my-4 text-gray-600">
              {incomingCall.callerName} would like to start an audio/video call.
            </p>
            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={declineIncomingCall}
                className="rounded-lg bg-gray-500 px-5 py-2 font-semibold text-white hover:bg-gray-600"
              >
                Decline
              </button>
              <button
                type="button"
                onClick={acceptIncomingCall}
                className="rounded-lg bg-green-600 px-5 py-2 font-semibold text-white hover:bg-green-700"
              >
                Accept
              </button>
            </div>
          </div>
        </div>
      )}
      {activeCall && (
        <CallWindow
          socket={activeCall.socket}
          callId={activeCall.callId}
          peerName={activeCall.peerName}
          isCaller={activeCall.isCaller}
          onClose={closeCall}
        />
      )}
      <div className="relative z-10 max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-r from-blue-600 to-purple-600 rounded-full mb-5 shadow-lg">
            <FaUtensils className="text-white text-3xl" />
          </div>
          <h1 className="text-5xl font-bold text-gray-900 mb-4">
            Health Dashboard
          </h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            One place to generate your plan, review history, connect with a
            nutritionist, and improve your habits.
          </p>
        </div>

        <section
          aria-label="Daily motivation"
          className="relative mb-8 overflow-hidden rounded-3xl border border-white/70 bg-white/65 p-6 shadow-lg backdrop-blur-xl"
        >
          <div
            aria-hidden="true"
            className="absolute -right-8 -top-12 h-36 w-36 rounded-full bg-emerald-200/60 blur-2xl"
          />
          <div className="relative flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
              <FaHeart aria-hidden="true" className="text-xl" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">
                A reminder for today
              </p>
              <p className="mt-1 text-lg font-semibold text-slate-800">
                Small healthy choices today build a stronger tomorrow.
              </p>
            </div>
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-2 mb-10">
          <div className="bg-white rounded-3xl shadow-2xl p-8 border border-gray-200 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:border-blue-200">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">
              Generate a New Plan
            </h2>
            <p className="text-gray-600 mb-6">
              Start from a clean page to enter your current health details and
              receive a fresh diet plan.
            </p>
            <button
              onClick={() => navigate("/generate-plan")}
              className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-semibold transition"
            >
              <FaCalendarAlt /> Generate Plan
            </button>
          </div>

          <div className="bg-white rounded-3xl shadow-2xl p-8 border border-gray-200 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:border-green-200">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">
              My Plans & History
            </h2>
            <p className="text-gray-600 mb-6">
              See your saved plans, compare progress, and keep the latest plan
              in one place.
            </p>
            <button
              onClick={() => navigate("/my-plans")}
              className="inline-flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-xl font-semibold transition"
            >
              <FaBookOpen /> View History
            </button>
          </div>

          <div className="bg-white rounded-3xl shadow-2xl p-8 border border-gray-200 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:border-teal-200">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">
              Contact Nutritionist
            </h2>
            <p className="text-gray-600 mb-6">
              If your plan shows a health warning or you want one-on-one
              guidance, reach out to a nutritionist.
            </p>
            <button
              onClick={() => navigate("/nutritionist-directory")}
              className="inline-flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 text-white px-6 py-3 rounded-xl font-semibold transition"
            >
              <FaHeart /> Find Nutritionist
            </button>
          </div>

          <div className="bg-white rounded-3xl shadow-2xl p-8 border border-gray-200 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:border-purple-200">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">
              Improve Your Routine
            </h2>
            <p className="text-gray-600 mb-6">
              Save your current weight, get simple healthy-habit ideas, and
              learn what to do with your diet plan.
            </p>
            <button
              onClick={() => navigate("/improvement")}
              className="inline-flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-xl font-semibold transition"
            >
              <FaChartLine /> Open Routine Guide
            </button>
          </div>
        </div>

        {isUser && (
          <section className="mb-8 rounded-3xl border border-violet-200 bg-white p-8 shadow-2xl">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-bold uppercase tracking-wide text-violet-700">
                  Nutritionist assigned
                </p>
                <h2 className="mt-1 text-2xl font-semibold text-gray-900">
                  {nutritionistPlan?.title || "Your Nutritionist Diet Plan"}
                </h2>
                {nutritionistPlan?.nutritionist?.name && (
                  <p className="mt-1 text-gray-600">
                    From {nutritionistPlan.nutritionist.name}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => navigate("/my-plans")}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 font-semibold text-white transition hover:bg-violet-700"
              >
                <FaBookOpen /> View full plan
              </button>
            </div>

            {nutritionistPlanLoading ? (
              <p className="mt-5 text-gray-600">Loading your nutritionist's plan...</p>
            ) : nutritionistPlanError ? (
              <p role="alert" className="mt-5 rounded-xl bg-amber-50 p-4 text-amber-800">
                {nutritionistPlanError}
              </p>
            ) : nutritionistPlan ? (
              <>
                {nutritionistPlan.dailyCalories != null && (
                  <p className="mt-4 font-medium text-violet-800">
                    Daily target: {nutritionistPlan.dailyCalories} kcal
                  </p>
                )}
                {nutritionistPlan.weekly?.length > 0 && (
                  <div className="mt-5 grid gap-3 md:grid-cols-2">
                    {nutritionistPlan.weekly.slice(0, 4).map((day, index) => (
                      <div
                        key={`${day.day || "day"}-${index}`}
                        className="rounded-2xl bg-violet-50 p-4"
                      >
                        <h3 className="mb-2 font-semibold text-gray-900">
                          {day.day || `Day ${index + 1}`}
                        </h3>
                        {["breakfast", "lunch", "dinner", "snacks"].map(
                          (meal) =>
                            day.meals?.[meal] ? (
                              <p key={meal} className="text-sm text-gray-700">
                                <span className="capitalize">{meal}:</span>{" "}
                                {day.meals[meal]}
                              </p>
                            ) : null,
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <p className="mt-5 text-gray-600">
                No nutritionist diet plan has been assigned yet. When your
                nutritionist assigns one, you can see it here and in My Plans.
              </p>
            )}
          </section>
        )}

        <div className="bg-white rounded-3xl shadow-2xl p-8 border border-gray-200 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:border-blue-200">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-gray-900">
                Recent Plan Summary
              </h2>
              <p className="text-gray-600 mt-2">
                Your latest saved plan gives you a quick overview of calories,
                note warnings, and recommendations.
              </p>
            </div>
            <button
              onClick={() => navigate("/my-plans")}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-semibold transition"
            >
              View My Plans
            </button>
          </div>

          {loading ? (
            <div className="mt-8 text-gray-600">Loading latest plan...</div>
          ) : error ? (
            <div className="mt-8 rounded-2xl bg-yellow-50 border border-yellow-200 p-6 text-yellow-700">
              {error}
            </div>
          ) : lastPlan ? (
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              <div className="bg-blue-50 rounded-2xl p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
                <p className="text-sm text-gray-600">Daily Calories</p>
                <p className="text-3xl font-bold text-blue-700">
                  {lastPlan.dailyCalories}
                </p>
              </div>
              <div className="bg-green-50 rounded-2xl p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
                <p className="text-sm text-gray-600">Recommended Foods</p>
                <p className="text-lg font-semibold text-green-700">
                  {(lastPlan.prefer || []).slice(0, 2).join(", ") || "No data"}
                </p>
              </div>
              <div className="bg-red-50 rounded-2xl p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
                <p className="text-sm text-gray-600">Avoid</p>
                <p className="text-lg font-semibold text-red-700">
                  {(lastPlan.avoid || []).slice(0, 2).join(", ") || "No data"}
                </p>
              </div>
            </div>
          ) : (
            <div className="mt-8 rounded-2xl bg-slate-50 p-6 text-gray-700">
              No recent plan found. Generate your first personalized plan to get
              started.
            </div>
          )}
        </div>

        {isUser && (
          <section className="mt-8 rounded-3xl border border-gray-200 bg-white p-8 shadow-2xl transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:border-yellow-200">
            <div className="mb-6">
              <h2 className="text-2xl font-semibold text-gray-900">
                Share Nutritionist Feedback
              </h2>
              <p className="mt-2 text-gray-600">
                Rate your experience and leave a comment for your nutritionist.
              </p>
            </div>

            {feedbackStatus && (
              <p role="status" className="mb-4 rounded-xl bg-green-50 p-4 text-green-700">
                {feedbackStatus}
              </p>
            )}
            {feedbackError && (
              <p role="alert" className="mb-4 rounded-xl bg-red-50 p-4 text-red-700">
                {feedbackError}
              </p>
            )}

            {nutritionistsLoading ? (
              <p className="text-gray-600">Loading nutritionists...</p>
            ) : nutritionists.length === 0 ? (
              <p className="text-gray-600">
                No nutritionists are available for feedback right now.
              </p>
            ) : (
              <form onSubmit={handleFeedbackSubmit} className="max-w-2xl space-y-5">
                <div>
                  <label
                    htmlFor="feedback-nutritionist"
                    className="mb-2 block font-medium text-gray-700"
                  >
                    Nutritionist
                  </label>
                  <select
                    id="feedback-nutritionist"
                    value={selectedNutritionist}
                    onChange={(event) => setSelectedNutritionist(event.target.value)}
                    className="w-full rounded-xl border border-gray-300 p-3 focus:border-yellow-500 focus:outline-none focus:ring-2 focus:ring-yellow-200"
                    required
                  >
                    <option value="">Select a nutritionist</option>
                    {nutritionists.map((nutritionist) => (
                      <option key={nutritionist._id} value={nutritionist._id}>
                        {nutritionist.name}
                      </option>
                    ))}
                  </select>
                </div>

                <fieldset>
                  <legend className="mb-2 block font-medium text-gray-700">
                    Your rating
                  </legend>
                  <div className="flex gap-2" role="group" aria-label="Rating from 1 to 5 stars">
                    {[1, 2, 3, 4, 5].map((rating) => (
                      <button
                        key={rating}
                        type="button"
                        onClick={() => setFeedbackRating(rating)}
                        aria-label={`${rating} ${rating === 1 ? "star" : "stars"}`}
                        aria-pressed={feedbackRating === rating}
                        className={`rounded p-1 text-2xl transition-colors ${
                          rating <= feedbackRating
                            ? "text-yellow-500"
                            : "text-gray-300 hover:text-yellow-400"
                        }`}
                      >
                        <FaStar />
                      </button>
                    ))}
                  </div>
                </fieldset>

                <div>
                  <label
                    htmlFor="nutritionist-feedback-comment"
                    className="mb-2 block font-medium text-gray-700"
                  >
                    Comment <span className="font-normal text-gray-500">(optional)</span>
                  </label>
                  <textarea
                    id="nutritionist-feedback-comment"
                    value={feedbackComment}
                    onChange={(event) => setFeedbackComment(event.target.value)}
                    maxLength={1000}
                    rows={4}
                    placeholder="Share what went well or how your experience could improve."
                    className="w-full rounded-xl border border-gray-300 p-3 focus:border-yellow-500 focus:outline-none focus:ring-2 focus:ring-yellow-200"
                  />
                </div>

                <button
                  type="submit"
                  disabled={feedbackSubmitting || !selectedNutritionist || feedbackRating < 1}
                  className="rounded-xl bg-yellow-500 px-6 py-3 font-semibold text-white transition hover:bg-yellow-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {feedbackSubmitting ? "Submitting..." : "Submit Feedback"}
                </button>
              </form>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
