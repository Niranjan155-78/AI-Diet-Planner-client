import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  fetchDietFollowers,
  fetchConversations,
  fetchFeedback,
  savePatientDietPlan,
} from "../Services/nutrenistService";
import CallWindow from "../components/CallWindow";
import { connectCallSocket } from "../Services/callSocket";
import {
  FaExclamationTriangle,
  FaStar,
  FaUsers,
  FaComments,
} from "react-icons/fa";

export default function Nutrenist() {
  const [dietFollowers, setDietFollowers] = useState([]);
  const [contactRequests, setContactRequests] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [feedbacks, setFeedbacks] = useState([]);
  const [msg, setMsg] = useState("");
  const [loadingPatients, setLoadingPatients] = useState(true);
  const [callSocket, setCallSocket] = useState(null);
  const [callConnected, setCallConnected] = useState(false);
  const [incomingCall, setIncomingCall] = useState(null);
  const [activeCall, setActiveCall] = useState(null);
  const [outgoingCall, setOutgoingCall] = useState(null);
  const pendingCallRef = useRef(null);
  const [planDrafts, setPlanDrafts] = useState({});
  const [savingPlanId, setSavingPlanId] = useState("");

  useEffect(() => {
    const socket = connectCallSocket();
    const handleConnect = () => setCallConnected(true);
    const handleDisconnect = () => setCallConnected(false);
    const handleIncomingCall = (call) => setIncomingCall(call);
    const handleNewMessage = (message) => {
      if (String(message.senderId) !== localStorage.getItem("userId")) {
        loadConversations();
      }
    };
    const handleContactRequest = (request) => {
      setContactRequests((current) => [
        request,
        ...current.filter((item) => item.id !== request.id),
      ]);
      loadDietFollowers();
    };
    const handleCallEnded = ({ callId }) => {
      setIncomingCall((current) => current?.callId === callId ? null : current);
      setActiveCall((current) => current?.callId === callId ? null : current);
      if (pendingCallRef.current?.callId === callId) {
        pendingCallRef.current = null;
        setOutgoingCall(null);
      }
    };
    const handleCallRinging = ({ callId, peerName }) => {
      if (!pendingCallRef.current) return;
      const call = {
        ...pendingCallRef.current,
        callId,
        peerName: peerName || pendingCallRef.current.peerName,
        status: "ringing",
      };
      pendingCallRef.current = call;
      setOutgoingCall(call);
    };
    const handleCallAccepted = ({ callId }) => {
      const call = pendingCallRef.current;
      if (!call || call.callId !== callId) return;
      pendingCallRef.current = null;
      setOutgoingCall(null);
      setActiveCall({ ...call, socket, isCaller: true });
    };
    const handleCallError = ({ message }) => {
      if (pendingCallRef.current) {
        pendingCallRef.current = null;
        setOutgoingCall(null);
      }
      setMsg(message || "Unable to connect the call.");
    };
    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("call:incoming", handleIncomingCall);
    socket.on("message:new", handleNewMessage);
    socket.on("contact:request", handleContactRequest);
    socket.on("call:ringing", handleCallRinging);
    socket.on("call:accepted", handleCallAccepted);
    socket.on("call:ended", handleCallEnded);
    socket.on("call:unanswered", handleCallEnded);
    socket.on("call:declined", handleCallEnded);
    socket.on("call:answered-elsewhere", handleCallEnded);
    socket.on("call:error", handleCallError);
    if (socket.connected) setCallConnected(true);
    setCallSocket(socket);

    const userName = localStorage.getItem("userName");
    if (userName) {
      const welcomed = sessionStorage.getItem("nutritionistWelcomeShown");
      if (!welcomed) {
        setTimeout(() => {
          alert(
            `Welcome ${userName}! 👋 You're now logged in as a Nutritionist.`,
          );
          sessionStorage.setItem("nutritionistWelcomeShown", "true");
        }, 500);
      }
    }
    loadDietFollowers();
    loadConversations();
    loadFeedback();
    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("call:incoming", handleIncomingCall);
      socket.off("message:new", handleNewMessage);
      socket.off("contact:request", handleContactRequest);
      socket.off("call:ringing", handleCallRinging);
      socket.off("call:accepted", handleCallAccepted);
      socket.off("call:ended", handleCallEnded);
      socket.off("call:unanswered", handleCallEnded);
      socket.off("call:declined", handleCallEnded);
      socket.off("call:answered-elsewhere", handleCallEnded);
      socket.off("call:error", handleCallError);
      socket.disconnect();
    };
  }, []);

  const acceptCall = () => {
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

  const declineCall = () => {
    if (incomingCall && callSocket) {
      callSocket.emit("call:decline", { callId: incomingCall.callId });
    }
    setIncomingCall(null);
  };

  const closeCall = useCallback(() => setActiveCall(null), []);

  const updatePlanDraft = (patientId, field, value) => {
    setPlanDrafts((current) => ({
      ...current,
      [patientId]: {
        ...(current[patientId] || {}),
        [field]: value,
      },
    }));
  };

  const savePatientPlan = async (event, patientId) => {
    event.preventDefault();
    const draft = planDrafts[patientId];
    if (!draft) return;

    setSavingPlanId(patientId);
    setMsg("");
    try {
      const weekly = (draft.weeklyText || "")
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line, index) => {
          const [dayLabel, ...parts] = line.split("|");
          const meals = {};
          parts.forEach((part) => {
            const match = part.match(/^\s*(breakfast|lunch|dinner|snacks)\s*:\s*(.*)$/i);
            if (match) meals[match[1].toLowerCase()] = match[2].trim();
          });
          return {
            day: dayLabel.trim() || `Day ${index + 1}`,
            meals,
          };
        });
      const response = await savePatientDietPlan(patientId, {
        title: draft.title,
        dailyCalories: draft.dailyCalories,
        weekly,
        notes: draft.notes
          .split("\n")
          .map((item) => item.trim())
          .filter(Boolean),
        prefer: draft.prefer
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        avoid: draft.avoid
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
      });
      setMsg(response.data.message || "Diet plan assigned successfully.");
      await loadDietFollowers();
    } catch (error) {
      console.error("Save patient diet plan error:", error);
      setMsg(
        error.response?.data?.message ||
          "Unable to assign the diet plan.",
      );
    } finally {
      setSavingPlanId("");
    }
  };

  const startPatientCall = (patient) => {
    if (!callSocket?.connected) {
      setMsg("Call service is reconnecting. Please try again shortly.");
      return;
    }
    if (activeCall || outgoingCall) return;

    setMsg("");
    const pendingCall = { patientId: patient._id, peerName: patient.name };
    pendingCallRef.current = pendingCall;
    setOutgoingCall({ ...pendingCall, status: "connecting" });
    callSocket.emit("call:request", { patientId: patient._id });
  };

  const cancelOutgoingCall = () => {
    if (outgoingCall?.callId && callSocket) {
      callSocket.emit("call:end", { callId: outgoingCall.callId });
    }
    pendingCallRef.current = null;
    setOutgoingCall(null);
  };

  const loadDietFollowers = async () => {
    try {
      const res = await fetchDietFollowers();
      setDietFollowers(res.data);
      setPlanDrafts((current) => {
        const next = { ...current };
        res.data.forEach((patient) => {
          if (next[patient._id]) return;
          const assigned = patient.nutritionistPlan;
          next[patient._id] = {
            title: assigned?.title || "Nutritionist Diet Plan",
            dailyCalories: assigned?.dailyCalories ?? "",
            weeklyText: Array.isArray(assigned?.weekly)
              ? assigned.weekly.map((day) => {
                  const meals = day.meals || {};
                  return `${day.day || "Day"} | Breakfast: ${meals.breakfast || "-"} | Lunch: ${meals.lunch || "-"} | Dinner: ${meals.dinner || "-"} | Snacks: ${meals.snacks || "-"}`;
                }).join("\n")
              : "",
            notes: assigned?.notes?.join("\n") || "",
            prefer: assigned?.prefer?.join(", ") || "",
            avoid: assigned?.avoid?.join(", ") || "",
          };
        });
        return next;
      });
      setContactRequests(
        res.data
          .flatMap((patient) =>
            (patient.contactRequests || []).map((request) => ({
              ...request,
              patientId: String(patient._id),
              patientName: patient.name,
            })),
          )
          .sort(
            (first, second) =>
              new Date(second.timestamp).getTime() -
              new Date(first.timestamp).getTime(),
          ),
      );
    } catch (err) {
      console.error(
        "loadDietFollowers error",
        err.response?.data || err.message,
      );
      setMsg(err.response?.data?.message || "Failed to load patient contacts");
    } finally {
      setLoadingPatients(false);
    }
  };

  const loadFeedback = async () => {
    try {
      const res = await fetchFeedback();
      setFeedbacks(res.data);
    } catch (err) {
      console.error("loadFeedback error", err.response?.data || err.message);
      setMsg(err.response?.data?.message || "Failed to load feedback");
    }
  };

  const loadConversations = async () => {
    try {
      const res = await fetchConversations();
      setConversations(res.data);
    } catch (err) {
      console.error(
        "loadConversations error",
        err.response?.data || err.message,
      );
      setMsg(err.response?.data?.message || "Failed to load recent messages");
    } finally {
      setLoadingConversations(false);
    }
  };

  const averageRating =
    feedbacks.length > 0
      ? (
          feedbacks.reduce((sum, feedback) => sum + (feedback.rating || 0), 0) /
          feedbacks.length
        ).toFixed(1)
      : "0.0";

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      {outgoingCall && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-gray-950/80 p-4">
          <div className="w-full max-w-sm rounded-xl bg-white p-6 text-center shadow-xl">
            <h2 className="text-xl font-bold text-gray-800">
              Calling {outgoingCall.peerName}
            </h2>
            <p className="my-4 text-gray-600">
              {outgoingCall.status === "ringing"
                ? "Waiting for the patient to answer..."
                : "Connecting call..."}
            </p>
            <button
              type="button"
              onClick={cancelOutgoingCall}
              disabled={!outgoingCall.callId}
              className="rounded-lg bg-red-600 px-5 py-2 font-semibold text-white hover:bg-red-700 disabled:opacity-50"
            >
              Cancel call
            </button>
          </div>
        </div>
      )}
      {incomingCall && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-gray-950/80 p-4">
          <div className="w-full max-w-sm rounded-xl bg-white p-6 text-center shadow-xl">
            <h2 className="text-xl font-bold text-gray-800">Incoming patient call</h2>
            <p className="my-4 text-gray-600">
              {incomingCall.callerName} would like to start an audio/video call.
            </p>
            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={declineCall}
                className="rounded-lg bg-gray-500 px-5 py-2 font-semibold text-white hover:bg-gray-600"
              >
                Decline
              </button>
              <button
                type="button"
                onClick={acceptCall}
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
      <div className="max-w-6xl mx-auto px-4">
        <h2 className="text-3xl font-bold text-gray-800 mb-2 mt-12">
          Nutritionist Dashboard
        </h2>
        <p className="text-gray-600 mb-8">
          Manage your patients, guidelines, and professional interactions
        </p>

        {msg && (
          <p className="bg-red-100 text-red-700 p-4 rounded mb-6">{msg}</p>
        )}

        {/* Nutritionist Guidelines Section */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8 border-l-4 border-red-500">
          <div className="flex items-center gap-3 mb-4">
            <FaExclamationTriangle className="text-red-500 text-xl" />
            <h3 className="text-2xl font-bold text-gray-800">
              Professional Guidelines & Rules
            </h3>
          </div>
          <div className="bg-red-50 p-4 rounded text-gray-800 space-y-3">
            <div className="flex items-start gap-3">
              <span className="text-red-600 font-bold">⚠️</span>
              <p>
                <strong>No Personal Interactions:</strong> Maintain strict
                professional boundaries. Do not engage in personal
                conversations, dating, socializing, or any non-professional
                interactions with patients.
              </p>
            </div>
            <div className="flex items-start gap-3">
              <span className="text-red-600 font-bold">⚠️</span>
              <p>
                <strong>No Private Messaging:</strong> Avoid private chats
                outside the platform. All patient communications should be
                conducted through the official app channels for transparency and
                safety.
              </p>
            </div>
            <div className="flex items-start gap-3">
              <span className="text-red-600 font-bold">⚠️</span>
              <p>
                <strong>Professional Conduct Only:</strong> All discussions must
                be nutrition and health-related. Keep interactions focused on
                diet plans, health improvements, and wellness guidance.
              </p>
            </div>
            <div className="flex items-start gap-3">
              <span className="text-red-600 font-bold">⚠️</span>
              <p>
                <strong>Respectful Communication:</strong> Treat all patients
                with respect and courtesy. Any violations of professional
                conduct may result in account suspension or termination.
              </p>
            </div>
          </div>
        </div>

        {/* Stats Section */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-md p-6 border-t-4 border-blue-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-semibold">
                  Total Patients
                </p>
                <p className="text-3xl font-bold text-gray-900">
                  {dietFollowers.length}
                </p>
              </div>
              <FaUsers className="text-blue-500 text-3xl opacity-20" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6 border-t-4 border-green-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-semibold">
                  Feedback Received
                </p>
                <p className="text-3xl font-bold text-gray-900">
                  {feedbacks.length}
                </p>
              </div>
              <FaComments className="text-green-500 text-3xl opacity-20" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6 border-t-4 border-yellow-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-semibold">
                  Average Rating
                </p>
                <p className="text-3xl font-bold text-gray-900">
                  {averageRating} ⭐
                </p>
              </div>
              <FaStar className="text-yellow-500 text-3xl opacity-20" />
            </div>
          </div>
        </div>

        {contactRequests.length > 0 && (
          <section aria-label="Pending patient messages" className="mb-8 space-y-3">
            {contactRequests.map((request) => (
              <div
                key={request.id}
                role="alert"
                className="flex items-start gap-4 rounded-xl border border-amber-300 bg-amber-50 p-5 shadow-sm"
              >
                <FaComments className="mt-1 shrink-0 text-xl text-amber-600" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-amber-950">
                    New message from {request.patientName}
                  </p>
                  <p className="mt-1 whitespace-pre-wrap break-words text-gray-800">
                    {request.message}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-600">
                    <span>Received {new Date(request.timestamp).toLocaleString()}</span>
                    {request.scheduledAt && (
                      <span>
                        Requested time:{" "}
                        {new Date(request.scheduledAt).toLocaleString()}
                      </span>
                    )}
                    <Link
                      to={`/chat/${request.patientId}`}
                      className="font-semibold text-blue-700 hover:underline"
                    >
                      Reply in chat
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </section>
        )}

        <section
          aria-label="Recent patient messages"
          aria-live="polite"
          className="mb-8 rounded-xl bg-white p-6 shadow-md"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h3 className="flex items-center gap-2 text-xl font-semibold">
              <FaComments className="text-blue-600" /> Recent Messages
            </h3>
            <Link
              to="/nutritionist-chat"
              className="font-semibold text-blue-700 hover:text-blue-900 hover:underline"
            >
              Open inbox
            </Link>
          </div>
          {loadingConversations ? (
            <p className="text-gray-500">Loading messages...</p>
          ) : conversations.length === 0 ? (
            <p className="text-gray-500">
              Patient chat messages will appear here.
            </p>
          ) : (
            <div className="space-y-3">
              {conversations.slice(0, 3).map(({ partner, lastMessage }) => (
                <Link
                  key={partner.id}
                  to={`/chat/${partner.id}`}
                  className="block rounded-lg border border-blue-100 bg-blue-50/70 p-4 transition hover:border-blue-300 hover:bg-blue-50"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-gray-900">
                      {partner.name}
                    </span>
                    <time className="text-xs text-gray-500">
                      {new Date(lastMessage.createdAt).toLocaleString()}
                    </time>
                  </div>
                  <p className="mt-1 truncate text-sm text-gray-700">
                    {lastMessage.text}
                  </p>
                  <span className="mt-2 inline-block text-sm font-semibold text-blue-700">
                    Reply in chat
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Patient Contact History */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-xl font-semibold flex items-center gap-2">
              <FaUsers className="text-blue-500" /> My Patients
            </h3>
            <Link
              to="/nutritionist-chat"
              className="font-semibold text-blue-700 hover:text-blue-900 hover:underline"
            >
              Open inbox
            </Link>
          </div>
          {loadingPatients ? (
            <p className="text-gray-500">Loading your patients...</p>
          ) : dietFollowers.length === 0 ? (
            <p className="text-gray-500">
              No patients are connected to your account yet. Patients appear
              here after sending you a contact request, starting a chat, or
              completing an accepted call.
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {dietFollowers.map((patient) => {
                const plan = patient.latestPlan;
                const profile = plan?.patientProfile;
                const assignedPlan = patient.nutritionistPlan;
                const planDraft = planDrafts[patient._id] || {
                  title: assignedPlan?.title || "Nutritionist Diet Plan",
                  dailyCalories: assignedPlan?.dailyCalories ?? "",
                  weeklyText: Array.isArray(assignedPlan?.weekly)
                    ? assignedPlan.weekly.map((day) => {
                        const meals = day.meals || {};
                        return `${day.day || "Day"} | Breakfast: ${meals.breakfast || "-"} | Lunch: ${meals.lunch || "-"} | Dinner: ${meals.dinner || "-"} | Snacks: ${meals.snacks || "-"}`;
                      }).join("\n")
                    : "",
                  notes: assignedPlan?.notes?.join("\n") || "",
                  prefer: assignedPlan?.prefer?.join(", ") || "",
                  avoid: assignedPlan?.avoid?.join(", ") || "",
                };

                return (
                  <article
                    key={patient._id}
                    className="rounded-xl border border-gray-200 p-5 transition hover:border-blue-300 hover:shadow-md"
                  >
                    <h4 className="font-semibold text-gray-900">{patient.name}</h4>
                    <a
                      className="text-sm text-blue-700 hover:underline"
                      href={`mailto:${patient.email}`}
                    >
                      {patient.email}
                    </a>
                    <p className="mt-3 text-sm text-gray-600">
                      {plan
                        ? `Latest plan: ${plan.dailyCalories ?? "—"} calories${plan.goal ? ` · ${plan.goal}` : ""}`
                        : "No diet plan saved yet"}
                    </p>
                    {plan?.createdAt && (
                      <p className="mt-1 text-xs text-gray-500">
                        Plan updated:{" "}
                        {new Date(plan.createdAt).toLocaleDateString()}
                      </p>
                    )}
                    {patient.lastContactAt && (
                      <p className="mt-1 text-xs text-gray-500">
                        Last contact:{" "}
                        {new Date(patient.lastContactAt).toLocaleDateString()}
                      </p>
                    )}

                    {plan && (
                      <details className="mt-4 rounded-lg bg-blue-50 p-4">
                        <summary className="cursor-pointer font-semibold text-blue-800">
                          View patient diet plan
                        </summary>
                        <div className="mt-4 space-y-4 text-sm text-gray-700">
                          {profile && (
                            <div>
                              <h5 className="font-semibold text-gray-900">
                                Patient details
                              </h5>
                              <p>
                                {[
                                  profile.age && `${profile.age} years`,
                                  profile.gender,
                                  profile.weight && `${profile.weight} kg`,
                                  profile.height && `${profile.height} cm`,
                                  profile.activity,
                                ]
                                  .filter(Boolean)
                                  .join(" · ") || "No profile details provided"}
                              </p>
                              {profile.conditions?.length > 0 && (
                                <p>
                                  Health conditions: {profile.conditions.join(", ")}
                                </p>
                              )}
                            </div>
                          )}

                          {Object.keys(plan.macros || {}).length > 0 && (
                            <div>
                              <h5 className="font-semibold text-gray-900">
                                Daily macros
                              </h5>
                              <p>
                                {Object.entries(plan.macros)
                                  .map(([name, value]) => `${name}: ${value}g`)
                                  .join(" · ")}
                              </p>
                            </div>
                          )}

                          {plan.weekly?.length > 0 && (
                            <div>
                              <h5 className="mb-2 font-semibold text-gray-900">
                                Weekly meals
                              </h5>
                              <div className="space-y-3">
                                {plan.weekly.map((day, index) => (
                                  <div
                                    key={`${day.day || "day"}-${index}`}
                                    className="rounded-lg bg-white p-3"
                                  >
                                    <h6 className="mb-1 font-semibold">
                                      {day.day || `Day ${index + 1}`}
                                    </h6>
                                    {["breakfast", "lunch", "dinner", "snacks"].map(
                                      (meal) => {
                                        const mealDescription =
                                          day.meals?.[meal] || day[meal];
                                        return mealDescription ? (
                                          <p key={meal}>
                                            <span className="capitalize">{meal}:</span>{" "}
                                            {mealDescription}
                                          </p>
                                        ) : null;
                                      },
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {plan.notes?.length > 0 && (
                            <div>
                              <h5 className="font-semibold text-gray-900">
                                Nutrition notes
                              </h5>
                              <ul className="list-inside list-disc">
                                {plan.notes.map((note, index) => (
                                  <li key={`${note}-${index}`}>{note}</li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {plan.prefer?.length > 0 && (
                            <p>
                              <strong>Preferred foods:</strong>{" "}
                              {plan.prefer.join(", ")}
                            </p>
                          )}
                          {plan.avoid?.length > 0 && (
                            <p>
                              <strong>Foods to avoid:</strong> {plan.avoid.join(", ")}
                            </p>
                          )}
                          {plan.workoutPlan?.length > 0 && (
                            <p>
                              <strong>Activity suggestions:</strong>{" "}
                              {plan.workoutPlan.join(", ")}
                            </p>
                          )}
                        </div>
                      </details>
                    )}

                    <details className="mt-4 rounded-lg bg-violet-50 p-4">
                      <summary className="cursor-pointer font-semibold text-violet-900">
                        {assignedPlan ? "Edit nutritionist diet plan" : "Create nutritionist diet plan"}
                      </summary>
                      <form
                        onSubmit={(event) => savePatientPlan(event, patient._id)}
                        className="mt-4 space-y-3 text-sm"
                      >
                        <label className="block font-medium text-gray-700">
                          Plan title
                          <input
                            type="text"
                            value={planDraft.title}
                            onChange={(event) =>
                              updatePlanDraft(patient._id, "title", event.target.value)
                            }
                            className="mt-1 w-full rounded-lg border border-gray-300 p-2"
                          />
                        </label>
                        <label className="block font-medium text-gray-700">
                          Daily calories
                          <input
                            type="number"
                            min="0"
                            value={planDraft.dailyCalories}
                            onChange={(event) =>
                              updatePlanDraft(patient._id, "dailyCalories", event.target.value)
                            }
                            className="mt-1 w-full rounded-lg border border-gray-300 p-2"
                          />
                        </label>
                        <label className="block font-medium text-gray-700">
                          Weekly meals
                          <textarea
                            rows={7}
                            value={planDraft.weeklyText}
                            onChange={(event) =>
                              updatePlanDraft(patient._id, "weeklyText", event.target.value)
                            }
                            placeholder={"Monday | Breakfast: Oats | Lunch: Rice | Dinner: Soup | Snacks: Fruit"}
                            className="mt-1 w-full rounded-lg border border-gray-300 p-2"
                          />
                        </label>
                        <label className="block font-medium text-gray-700">
                          Notes (one per line)
                          <textarea
                            rows={3}
                            value={planDraft.notes}
                            onChange={(event) =>
                              updatePlanDraft(patient._id, "notes", event.target.value)
                            }
                            className="mt-1 w-full rounded-lg border border-gray-300 p-2"
                          />
                        </label>
                        <label className="block font-medium text-gray-700">
                          Recommended foods (comma separated)
                          <input
                            type="text"
                            value={planDraft.prefer}
                            onChange={(event) =>
                              updatePlanDraft(patient._id, "prefer", event.target.value)
                            }
                            className="mt-1 w-full rounded-lg border border-gray-300 p-2"
                          />
                        </label>
                        <label className="block font-medium text-gray-700">
                          Foods to avoid (comma separated)
                          <input
                            type="text"
                            value={planDraft.avoid}
                            onChange={(event) =>
                              updatePlanDraft(patient._id, "avoid", event.target.value)
                            }
                            className="mt-1 w-full rounded-lg border border-gray-300 p-2"
                          />
                        </label>
                        <button
                          type="submit"
                          disabled={savingPlanId === patient._id}
                          className="rounded-lg bg-violet-600 px-5 py-2 font-semibold text-white hover:bg-violet-700 disabled:opacity-60"
                        >
                          {savingPlanId === patient._id
                            ? "Saving..."
                            : "Assign diet plan"}
                        </button>
                      </form>
                    </details>

                    <details className="mt-4 rounded-lg bg-emerald-50 p-4">
                      <summary className="cursor-pointer font-semibold text-emerald-900">
                        Meal and calorie progress (last 7 days)
                      </summary>
                      <div className="mt-3 space-y-3 text-sm text-gray-700">
                        <p>
                          {patient.calorieProgress?.loggedMealCount ?? 0} meal
                          entries · {patient.calorieProgress?.totalCalories ?? 0} kcal
                          logged
                          {plan?.dailyCalories != null &&
                            ` · plan target: ${plan.dailyCalories} kcal/day`}
                        </p>
                        {patient.calorieProgress?.days?.map((day) => (
                          <div
                            key={day.date}
                            className="rounded-lg bg-white p-3"
                          >
                            <div className="flex flex-wrap justify-between gap-2">
                              <strong>
                                {new Date(`${day.date}T12:00:00`).toLocaleDateString(
                                  undefined,
                                  { weekday: "short", month: "short", day: "numeric" },
                                )}
                              </strong>
                              <span>
                                {day.totalCalories} kcal · {day.meals.length} logged
                              </span>
                            </div>
                            {day.meals.length > 0 ? (
                              <ul className="mt-2 list-inside list-disc">
                                {day.meals.map((entry, index) => (
                                  <li key={`${day.date}-${index}`}>
                                    {entry.meal} ·{" "}
                                    {entry.status === "skipped"
                                      ? "Did not eat"
                                      : `${entry.calories} kcal`}
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <p className="mt-2 text-gray-500">
                                No meals logged; intake is not confirmed.
                              </p>
                            )}
                          </div>
                        ))}
                        <p className="text-xs text-gray-500">
                          These are patient-reported logs. A missing entry does not
                          necessarily mean a meal was skipped.
                        </p>
                      </div>
                    </details>

                    <details className="mt-4 rounded-lg bg-emerald-50 p-4">
                      <summary className="cursor-pointer font-semibold text-emerald-900">
                        Diet plan adherence
                      </summary>
                      <div className="mt-3 space-y-4 text-sm text-gray-700">
                        <div>
                          <h5 className="mb-2 font-semibold text-gray-900">
                            Your assigned plan
                          </h5>
                          {!assignedPlan ? (
                            <p className="text-gray-500">
                              You have not assigned a diet plan to this client.
                            </p>
                          ) : assignedPlan.adherence?.length ? (
                            <div className="space-y-2">
                              {assignedPlan.adherence.slice(0, 7).map((record) => (
                                <div
                                  key={`assigned-${record.date}`}
                                  className="flex items-center justify-between rounded-lg bg-white p-3"
                                >
                                  <span>
                                    {new Date(`${record.date}T12:00:00`).toLocaleDateString()}
                                  </span>
                                  <span
                                    className={`font-semibold ${
                                      record.status === "followed"
                                        ? "text-green-700"
                                        : "text-orange-700"
                                    }`}
                                  >
                                    {record.status === "followed"
                                      ? "Followed plan"
                                      : "Did not follow plan"}
                                  </span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-gray-500">
                              The client has not reported adherence to this plan.
                            </p>
                          )}
                        </div>
                        <div>
                          <h5 className="mb-2 font-semibold text-gray-900">
                            Client&apos;s generated plan
                          </h5>
                          {plan?.adherence?.length ? (
                            <div className="space-y-2">
                              {plan.adherence.slice(0, 7).map((record) => (
                                <div
                                  key={`generated-${record.date}`}
                                  className="flex items-center justify-between rounded-lg bg-white p-3"
                                >
                                  <span>
                                    {new Date(`${record.date}T12:00:00`).toLocaleDateString()}
                                  </span>
                                  <span
                                    className={`font-semibold ${
                                      record.status === "followed"
                                        ? "text-green-700"
                                        : "text-orange-700"
                                    }`}
                                  >
                                    {record.status === "followed"
                                      ? "Followed plan"
                                      : "Did not follow plan"}
                                  </span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-gray-500">
                              No adherence reports for a generated plan.
                            </p>
                          )}
                        </div>
                        <p className="text-xs text-gray-500">
                          Adherence is reported by the client in My Plans; it is
                          not automatically detected.
                        </p>
                      </div>
                    </details>

                    <Link
                      to={`/chat/${patient._id}`}
                      className="mt-4 inline-flex rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                    >
                      Open conversation
                    </Link>
                    <button
                      type="button"
                      onClick={() => startPatientCall(patient)}
                      disabled={!callConnected || Boolean(activeCall || outgoingCall)}
                      className="ml-2 mt-4 inline-flex rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Video call
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Patient Feedback and Ratings */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <FaComments className="text-green-500" /> Patient Feedback & Ratings
          </h3>
          {feedbacks.length === 0 && (
            <p className="text-gray-500">
              No feedback yet. Patient ratings and comments will appear here.
            </p>
          )}
          {feedbacks.map((feedback) => (
            <div
              key={feedback._id}
              className="border-b border-gray-200 py-4 last:border-b-0 hover:bg-gray-50 p-4 rounded transition"
            >
              <p className="font-semibold text-gray-900">
                {feedback.patientName || feedback.userId?.name || "Anonymous"}
              </p>
              <p className="my-2 text-sm text-yellow-500" aria-label={`${feedback.rating} out of 5 stars`}>
                {"⭐".repeat(feedback.rating)} {feedback.rating}/5
              </p>
              <p className="text-gray-700 mt-2">
                {feedback.comment || "No comment provided"}
              </p>
              <p className="text-xs text-gray-500 mt-2">
                {new Date(feedback.timestamp || feedback.createdAt).toLocaleString()}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
