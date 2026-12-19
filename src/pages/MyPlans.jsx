import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  getDietHistory,
  getNutritionistDietPlans,
  updateDietAdherence,
  updateNutritionistPlanAdherence,
} from "../Services/dietService";

const getLocalDate = () => {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
};

export default function MyPlans() {
  const navigate = useNavigate();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");
  const [adherenceDates, setAdherenceDates] = useState({});
  const [savingAdherence, setSavingAdherence] = useState("");
  const [nutritionistPlans, setNutritionistPlans] = useState([]);
  const [nutritionistPlansError, setNutritionistPlansError] = useState("");

  useEffect(() => {
    const loadHistory = async () => {
      try {
        const [historyResult, nutritionistPlansResult] = await Promise.allSettled([
          getDietHistory(),
          getNutritionistDietPlans(),
        ]);
        if (historyResult.status === "rejected") {
          throw historyResult.reason;
        }
        if (nutritionistPlansResult.status === "fulfilled") {
          const assignedPlans = nutritionistPlansResult.value;
          setNutritionistPlans(Array.isArray(assignedPlans) ? assignedPlans : []);
        } else {
          setNutritionistPlans([]);
          setNutritionistPlansError(
            nutritionistPlansResult.reason.message ||
              "Unable to load nutritionist diet plans.",
          );
        }
        const res = historyResult.value;
        if (res && Array.isArray(res)) {
          setHistory(res);
          setAdherenceDates(
            Object.fromEntries(res.map((entry) => [entry._id, getLocalDate()])),
          );
        } else {
          setHistory([]);
          setMsg(res?.message || "No plans found.");
        }
      } catch (error) {
        console.error("Failed to load diet history:", error);
        setMsg(error.message || "Unable to load your plans.");
      } finally {
        setLoading(false);
      }
    };

    loadHistory();
  }, []);

  const saveAdherence = async (planId, status) => {
    const date = adherenceDates[planId] || getLocalDate();
    if (!planId || !date) {
      setMsg("Please select a date and a valid saved plan.");
      return;
    }
    setSavingAdherence(`${planId}-${status}`);
    setMsg("");
    try {
      const response = await updateDietAdherence(planId, date, status);
      setHistory((current) =>
        current.map((entry) =>
          entry._id === planId
            ? { ...entry, adherence: response.adherence }
            : entry,
        ),
      );
      setMsg("Daily diet-plan adherence saved.");
    } catch (error) {
      console.error("Failed to save diet adherence:", error);
      setMsg(error.message || "Unable to save diet-plan adherence.");
    } finally {
      setSavingAdherence("");
    }
  };

  const saveNutritionistPlanAdherence = async (planId, status) => {
    const date = getLocalDate();
    setSavingAdherence(`${planId}-nutritionist-${status}`);
    setMsg("");
    try {
      const response = await updateNutritionistPlanAdherence(
        planId,
        date,
        status,
      );
      setNutritionistPlans((current) =>
        current.map((plan) =>
          plan._id === planId
            ? { ...plan, adherence: response.adherence }
            : plan,
        ),
      );
      setMsg("Nutritionist diet plan adherence saved.");
    } catch (error) {
      console.error("Failed to save nutritionist plan adherence:", error);
      setMsg(error.message || "Unable to save plan adherence.");
    } finally {
      setSavingAdherence("");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-green-50 p-4">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-10">
          <h1 className="text-4xl font-bold text-gray-800 mb-3">
            My Plans & History
          </h1>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Review your saved diet plans, track progress, and return to the plan
            page at any time.
          </p>
        </div>

        <div className="flex flex-col gap-4 mb-8">
          <button
            onClick={() => navigate("/generate-plan")}
            className="w-full md:w-60 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition"
          >
            Generate a New Plan
          </button>
        </div>

        {nutritionistPlansError && (
          <p
            role="alert"
            className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900"
          >
            {nutritionistPlansError}
          </p>
        )}

        {nutritionistPlans.length > 0 && (
          <section className="mb-8 space-y-4">
            <h2 className="text-2xl font-bold text-gray-800">
              Diet Plans from Your Nutritionist
            </h2>
            {nutritionistPlans.map((plan) => (
              <article
                key={plan._id}
                className="rounded-3xl border border-violet-200 bg-white p-6 shadow-lg"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h3 className="text-xl font-bold text-violet-900">
                      {plan.title || "Nutritionist Diet Plan"}
                    </h3>
                    {plan.nutritionist?.name && (
                      <p className="text-sm text-gray-600">
                        Assigned by {plan.nutritionist.name}
                      </p>
                    )}
                  </div>
                  {plan.dailyCalories != null && (
                    <span className="rounded-full bg-violet-100 px-4 py-2 font-semibold text-violet-800">
                      {plan.dailyCalories} kcal/day
                    </span>
                  )}
                </div>

                {plan.weekly?.length > 0 && (
                  <div className="mt-5 grid gap-3 md:grid-cols-2">
                    {plan.weekly.map((day, index) => (
                      <div
                        key={`${day.day || "day"}-${index}`}
                        className="rounded-2xl bg-violet-50 p-4"
                      >
                        <h4 className="mb-2 font-semibold text-gray-900">
                          {day.day || `Day ${index + 1}`}
                        </h4>
                        {["breakfast", "lunch", "dinner", "snacks"].map(
                          (meal) =>
                            day.meals?.[meal] ? (
                              <p key={meal} className="text-sm text-gray-700">
                                <strong className="capitalize">{meal}:</strong>{" "}
                                {day.meals[meal]}
                              </p>
                            ) : null,
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {plan.notes?.length > 0 && (
                  <div className="mt-4">
                    <h4 className="font-semibold text-gray-900">Notes</h4>
                    <ul className="mt-1 list-inside list-disc text-sm text-gray-700">
                      {plan.notes.map((note, index) => (
                        <li key={`${note}-${index}`}>{note}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {(plan.prefer?.length > 0 || plan.avoid?.length > 0) && (
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {plan.prefer?.length > 0 && (
                      <p className="rounded-xl bg-green-50 p-3 text-sm text-green-800">
                        <strong>Recommended:</strong> {plan.prefer.join(", ")}
                      </p>
                    )}
                    {plan.avoid?.length > 0 && (
                      <p className="rounded-xl bg-red-50 p-3 text-sm text-red-800">
                        <strong>Avoid:</strong> {plan.avoid.join(", ")}
                      </p>
                    )}
                  </div>
                )}

                <div className="mt-5 rounded-2xl border border-violet-200 bg-violet-50 p-4">
                  <p className="mb-3 font-semibold text-violet-900">
                    Did you follow this plan today?
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        saveNutritionistPlanAdherence(plan._id, "followed")
                      }
                      disabled={Boolean(savingAdherence)}
                      className="rounded-lg bg-green-600 px-5 py-2 font-semibold text-white hover:bg-green-700 disabled:opacity-60"
                    >
                      {savingAdherence ===
                      `${plan._id}-nutritionist-followed`
                        ? "Saving..."
                        : "Followed"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        saveNutritionistPlanAdherence(plan._id, "not_followed")
                      }
                      disabled={Boolean(savingAdherence)}
                      className="rounded-lg bg-orange-500 px-5 py-2 font-semibold text-white hover:bg-orange-600 disabled:opacity-60"
                    >
                      {savingAdherence ===
                      `${plan._id}-nutritionist-not_followed`
                        ? "Saving..."
                        : "Did not follow"}
                    </button>
                  </div>
                  {plan.adherence?.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {plan.adherence.slice(0, 7).map((record) => (
                        <span
                          key={record.date}
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            record.status === "followed"
                              ? "bg-green-100 text-green-700"
                              : "bg-orange-100 text-orange-700"
                          }`}
                        >
                          {record.date}:{" "}
                          {record.status === "followed"
                            ? "Followed"
                            : "Not followed"}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            ))}
          </section>
        )}

        {loading ? (
          <div className="text-center text-gray-600">Loading your plans...</div>
        ) : history.length === 0 ? (
          <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-200">
            <h2 className="text-2xl font-semibold text-gray-800 mb-3">
              No saved plans yet
            </h2>
            <p className="text-gray-600 mb-4">
              Start by generating a new diet plan tailored to your goals and
              health profile.
            </p>
            <button
              onClick={() => navigate("/generate-plan")}
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-lg transition"
            >
              Generate Plan
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {history.map((entry) => (
              <div
                key={entry._id}
                className="bg-white rounded-3xl shadow-lg p-6 border border-gray-200"
              >
                <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-3 mb-4">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-800">
                      Plan from {new Date(entry.createdAt).toLocaleDateString()}
                    </h2>
                    <p className="text-gray-500 mt-1">
                      Calories: {entry.plan.dailyCalories}
                    </p>
                  </div>
                  <div className="text-sm text-gray-600">
                    Submitted:{" "}
                    {new Date(entry.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </div>
                </div>

                <div className="mb-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                  <h3 className="mb-3 font-semibold text-emerald-900">
                    Did you follow this diet plan?
                  </h3>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                    <label className="text-sm font-medium text-gray-700">
                      Date
                      <input
                        type="date"
                        value={adherenceDates[entry._id] || getLocalDate()}
                        max={getLocalDate()}
                        onChange={(event) =>
                          setAdherenceDates((current) => ({
                            ...current,
                            [entry._id]: event.target.value,
                          }))
                        }
                        className="mt-1 block rounded-lg border border-gray-300 bg-white p-2"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => saveAdherence(entry._id, "followed")}
                      disabled={Boolean(savingAdherence)}
                      className="rounded-lg bg-green-600 px-5 py-2 font-semibold text-white hover:bg-green-700 disabled:opacity-60"
                    >
                      {savingAdherence === `${entry._id}-followed`
                        ? "Saving..."
                        : "Followed plan"}
                    </button>
                    <button
                      type="button"
                      onClick={() => saveAdherence(entry._id, "not_followed")}
                      disabled={Boolean(savingAdherence)}
                      className="rounded-lg bg-orange-500 px-5 py-2 font-semibold text-white hover:bg-orange-600 disabled:opacity-60"
                    >
                      {savingAdherence === `${entry._id}-not_followed`
                        ? "Saving..."
                        : "Did not follow"}
                    </button>
                  </div>
                  {(entry.adherence || []).length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {(entry.adherence || []).slice(0, 7).map((record) => (
                        <span
                          key={record.date}
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            record.status === "followed"
                              ? "bg-green-100 text-green-700"
                              : "bg-orange-100 text-orange-700"
                          }`}
                        >
                          {record.date}:{" "}
                          {record.status === "followed" ? "Followed" : "Not followed"}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                  <div className="bg-blue-50 p-4 rounded-2xl">
                    <p className="text-sm text-gray-600">Preferred Foods</p>
                    <ul className="mt-3 text-gray-800 list-disc list-inside">
                      {(entry.plan.prefer || [])
                        .slice(0, 3)
                        .map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                    </ul>
                  </div>
                  <div className="bg-red-50 p-4 rounded-2xl">
                    <p className="text-sm text-gray-600">Avoid Foods</p>
                    <ul className="mt-3 text-gray-800 list-disc list-inside">
                      {(entry.plan.avoid || []).slice(0, 3).map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="bg-green-50 p-4 rounded-2xl">
                    <p className="text-sm text-gray-600">Notes</p>
                    <ul className="mt-3 text-gray-800 list-disc list-inside">
                      {(entry.plan.notes || []).slice(0, 3).map((note, idx) => (
                        <li key={idx}>{note}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {(entry.plan.weekly || []).map((day, idx) => (
                    <div
                      key={idx}
                      className="bg-gray-50 p-4 rounded-2xl border border-gray-100"
                    >
                      <h3 className="font-semibold text-gray-800 mb-2">
                        {day.day || `Day ${idx + 1}`}
                      </h3>
                      <p className="text-sm text-gray-600">
                        <strong>Breakfast:</strong>{" "}
                        {day.meals?.breakfast || "-"}
                      </p>
                      <p className="text-sm text-gray-600">
                        <strong>Lunch:</strong> {day.meals?.lunch || "-"}
                      </p>
                      <p className="text-sm text-gray-600">
                        <strong>Dinner:</strong> {day.meals?.dinner || "-"}
                      </p>
                      <p className="text-sm text-gray-600">
                        <strong>Snacks:</strong> {day.meals?.snacks || "-"}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {msg && (
          <div className="mt-6 rounded-2xl bg-yellow-50 p-4 text-gray-700 border border-yellow-200">
            {msg}
          </div>
        )}
      </div>
    </div>
  );
}
