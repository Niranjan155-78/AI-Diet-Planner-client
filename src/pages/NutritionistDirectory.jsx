import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { apiUrl } from "../config/api";
import CallWindow from "../components/CallWindow";
import { connectCallSocket } from "../Services/callSocket";
import { fetchAvailableNutritionists } from "../Services/nutrenistService";

const BASE_URL = apiUrl("/api/admin");

export default function NutritionistDirectory() {
  const navigate = useNavigate();
  const [nutritionists, setNutritionists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedNutritionist, setSelectedNutritionist] = useState(null);
  const [showContactModal, setShowContactModal] = useState(false);
  const [contactMethod, setContactMethod] = useState("chat");
  const [message, setMessage] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [callState, setCallState] = useState(null);
  const [incomingCall, setIncomingCall] = useState(null);
  const incomingCallSocket = useRef(null);

  useEffect(() => {
    fetchNutritionists();
  }, []);

  useEffect(() => {
    const socket = connectCallSocket();
    incomingCallSocket.current = socket;
    const handleIncomingCall = (call) => {
      setStatusMessage("");
      setIncomingCall(call);
    };
    const handleCallFinished = ({ callId }) => {
      setIncomingCall((current) =>
        current?.callId === callId ? null : current,
      );
      setCallState((current) =>
        current?.callId === callId ? null : current,
      );
    };
    const handleCallError = ({ message }) => {
      setStatusMessage(message || "Unable to connect the call.");
    };

    socket.on("call:incoming", handleIncomingCall);
    socket.on("call:ended", handleCallFinished);
    socket.on("call:declined", handleCallFinished);
    socket.on("call:unanswered", handleCallFinished);
    socket.on("call:answered-elsewhere", handleCallFinished);
    socket.on("call:error", handleCallError);

    return () => {
      socket.off("call:incoming", handleIncomingCall);
      socket.off("call:ended", handleCallFinished);
      socket.off("call:declined", handleCallFinished);
      socket.off("call:unanswered", handleCallFinished);
      socket.off("call:answered-elsewhere", handleCallFinished);
      socket.off("call:error", handleCallError);
      socket.disconnect();
      incomingCallSocket.current = null;
    };
  }, []);

  const fetchNutritionists = async () => {
    try {
      const res = await fetchAvailableNutritionists();
      setNutritionists(res.data);
    } catch (err) {
      console.error("Error fetching nutritionists:", err);
    } finally {
      setLoading(false);
    }
  };

  const filteredNutritionists = nutritionists.filter(
    (nut) =>
      nut.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (nut.specialization &&
        nut.specialization.toLowerCase().includes(searchTerm.toLowerCase())),
  );

  const handleContactNutritionist = (nutritionist) => {
    setSelectedNutritionist(nutritionist);
    const preferences = Array.isArray(nutritionist.contactPreference)
      ? nutritionist.contactPreference
      : [];
    const preferredMethod = ["chat", "message", "call"].find((method) =>
      preferences.includes(method),
    );
    setContactMethod(preferredMethod || "");
    setShowContactModal(true);
  };

  const handleSendMessage = async () => {
    if (contactMethod === "chat") {
      navigate(`/chat/${selectedNutritionist.id}`);
      setShowContactModal(false);
      setSelectedNutritionist(null);
      setMessage("");
      return;
    }

    if (contactMethod === "call") {
      const token = localStorage.getItem("token");
      if (!token) {
        setStatusMessage("Please sign in before calling a nutritionist.");
        setShowContactModal(false);
        return;
      }

      const nutritionist = selectedNutritionist;
      const socket = connectCallSocket();
      setCallState({
        socket,
        peerName: nutritionist.name,
        status: "connecting",
        isCaller: true,
      });
      let requestStarted = false;
      const onConnect = () => {
        if (requestStarted) return;
        requestStarted = true;
        socket.emit("call:request", { nutritionistId: nutritionist.id });
      };
      socket.on("connect", onConnect);
      socket.on("call:ringing", ({ callId }) => {
        setCallState({
          callId,
          socket,
          peerName: nutritionist.name,
          status: "ringing",
          isCaller: true,
        });
      });
      socket.on("call:accepted", ({ callId }) => {
        setCallState((current) =>
          current?.callId === callId ? { ...current, status: "active" } : current,
        );
      });
      socket.on("call:declined", ({ message }) => {
        socket.disconnect();
        setCallState(null);
        setStatusMessage(message || "The nutritionist declined the call.");
      });
      socket.on("call:unanswered", ({ message }) => {
        socket.disconnect();
        setCallState(null);
        setStatusMessage(message || "The nutritionist did not answer.");
      });
      socket.on("call:error", ({ message }) => {
        socket.disconnect();
        setCallState(null);
        setStatusMessage(message || "Unable to start the call.");
      });
      socket.on("connect_error", (error) => {
        socket.disconnect();
        setCallState(null);
        setStatusMessage(error.message || "Unable to connect to the call service.");
      });
      if (socket.connected) onConnect();
      setShowContactModal(false);
      setSelectedNutritionist(null);
      return;
    }

    if (!message.trim()) {
      alert("Please enter a message");
      return;
    }

    try {
      // Here you would send the contact request to your backend
      const userId = localStorage.getItem("userId");

      // For now, we'll just show a success message
      // In production, you'd save this to your database
      const result = await axios.post(
        `${BASE_URL}/contact-nutritionist`,
        {
          userId,
          nutritionistId: selectedNutritionist.id,
          message,
          contactMethod,
          scheduledAt: scheduledAt || undefined,
        },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        },
      );

      setStatusMessage(
        result.data?.message ||
          `Contact request sent to ${selectedNutritionist.name} via ${contactMethod}!`,
      );
      setShowContactModal(false);
      setMessage("");
      setSelectedNutritionist(null);
    } catch (err) {
      console.error("Error contacting nutritionist:", err);
      setStatusMessage("Unable to send request. Please try again.");
    }
  };

  const closeCall = useCallback(() => {
    setCallState((current) => {
      if (current?.socket !== incomingCallSocket.current) {
        current?.socket.disconnect();
      }
      return null;
    });
  }, []);

  const acceptIncomingCall = () => {
    const socket = incomingCallSocket.current;
    if (!incomingCall || !socket) return;
    socket.emit("call:accept", { callId: incomingCall.callId });
    setCallState({
      ...incomingCall,
      socket,
      peerName: incomingCall.callerName,
      status: "active",
      isCaller: false,
    });
    setIncomingCall(null);
  };

  const declineIncomingCall = () => {
    if (incomingCall && incomingCallSocket.current) {
      incomingCallSocket.current.emit("call:decline", {
        callId: incomingCall.callId,
      });
    }
    setIncomingCall(null);
  };

  const cancelCall = () => {
    if (callState?.callId) {
      callState.socket.emit("call:end", { callId: callState.callId });
    }
    closeCall();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-green-50 flex items-center justify-center">
        <div className="text-2xl text-gray-600">Loading nutritionists...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-green-50 p-4">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">
            Find a Nutritionist
          </h1>
          <p className="text-gray-600 mb-6">
            Connect with qualified nutrition experts
          </p>

          {/* Search Bar */}
          <input
            type="text"
            placeholder="Search by name or specialization..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Nutritionists Grid */}
        {filteredNutritionists.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-600 text-lg">
              No nutritionists found matching your criteria.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredNutritionists.map((nutritionist) => (
              <div
                key={nutritionist.id}
                className="bg-white rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition"
              >
                <div className="p-6">
                  {/* Header */}
                  <div className="flex items-start mb-4">
                    <div className="w-14 h-14 bg-gradient-to-br from-blue-400 to-green-400 rounded-full flex items-center justify-center text-white text-2xl">
                      🩺
                    </div>
                    <div className="ml-4 flex-1">
                      <h3 className="text-xl font-bold text-gray-800">
                        {nutritionist.name}
                      </h3>
                      <p className="text-sm text-gray-600">
                        {nutritionist.degree}
                      </p>
                    </div>
                  </div>

                  {/* Specialization */}
                  {nutritionist.specialization && (
                    <div className="mb-4">
                      <p className="text-sm text-gray-600">
                        <strong>Specialization:</strong>{" "}
                        {nutritionist.specialization}
                      </p>
                    </div>
                  )}

                  {/* Rating */}
                  <div className="mb-4 flex items-center">
                    <div className="flex text-yellow-400">
                      {[...Array(5)].map((_, i) => (
                        <span
                          key={i}
                          className={
                            i < Math.round(nutritionist.averageRating)
                              ? "text-yellow-400"
                              : "text-gray-300"
                          }
                        >
                          ★
                        </span>
                      ))}
                    </div>
                    <span className="ml-2 text-sm text-gray-600">
                      {nutritionist.averageRating} ({nutritionist.totalRatings}{" "}
                      ratings)
                    </span>
                  </div>

                  {/* Contact Methods */}
                  <div className="mb-4">
                    <p className="text-sm text-gray-600 mb-2">
                      <strong>Preferred contact:</strong>
                    </p>
                    <div className="flex gap-2 flex-wrap">
                      {nutritionist.contactPreference.includes("chat") && (
                        <span className="bg-blue-100 text-blue-800 text-xs px-3 py-1 rounded-full">
                          💬 Chat
                        </span>
                      )}
                      {nutritionist.contactPreference.includes("message") && (
                        <span className="bg-green-100 text-green-800 text-xs px-3 py-1 rounded-full">
                          📧 Message
                        </span>
                      )}
                      {nutritionist.contactPreference.includes("call") && (
                        <span className="bg-orange-100 text-orange-800 text-xs px-3 py-1 rounded-full">
                          📞 Call
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Phone (partially hidden for privacy) */}
                  <div className="mb-6 pb-6 border-b border-gray-200">
                    <p className="text-sm text-gray-600">
                      <strong>Contact:</strong> {nutritionist.phone.slice(0, 3)}
                      ****{nutritionist.phone.slice(-3)}
                    </p>
                  </div>

                  {/* Action Buttons */}
                  <div className="space-y-2">
                    <button
                      onClick={() => handleContactNutritionist(nutritionist)}
                      className="w-full bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 rounded-lg transition"
                    >
                      Contact Now
                    </button>
                    <button
                      onClick={() =>
                        navigate(`/nutritionist/${nutritionist.id}`)
                      }
                      className="w-full bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold py-2 rounded-lg transition"
                    >
                      View Profile
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Back Button */}
        <div className="mt-8">
          <button
            onClick={() => navigate(-1)}
            className="bg-gray-500 hover:bg-gray-600 text-white font-bold py-3 px-6 rounded-lg transition"
          >
            ← Go Back
          </button>
        </div>
        {statusMessage && (
          <div className="mt-6 rounded-3xl bg-green-50 border border-green-200 p-5 text-green-800">
            {statusMessage}
          </div>
        )}
      </div>

      {/* Contact Modal */}
      {showContactModal && selectedNutritionist && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-lg max-w-md w-full p-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-2">
              Contact {selectedNutritionist.name}
            </h2>
            <p className="text-gray-600 mb-6">
              Choose how you would like to contact this nutritionist
            </p>

            {/* Contact Method Selection */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Contact Method
              </label>
              <div className="space-y-2">
                {["chat", "message", "call"].map(
                  (method) =>
                    selectedNutritionist.contactPreference.includes(method) && (
                      <label key={method} className="flex items-center">
                        <input
                          type="radio"
                          name="contactMethod"
                          value={method}
                          checked={contactMethod === method}
                          onChange={(e) => setContactMethod(e.target.value)}
                          className="w-4 h-4 text-blue-500"
                        />
                        <span className="ml-2 text-gray-700 capitalize">
                          {method === "chat" && "💬 Chat"}
                          {method === "message" && "📧 Message"}
                          {method === "call" && "📞 Call"}
                        </span>
                      </label>
                    ),
                )}
              </div>
            </div>

            {contactMethod === "message" && (
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Message
                </label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe your health concerns or what you're looking to achieve..."
                  className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 h-24"
                />
                <label className="mt-4 block text-sm font-medium text-gray-700 mb-2">
                  Preferred appointment time
                </label>
                <input
                  type="datetime-local"
                  value={scheduledAt}
                  min={new Date(Date.now() + 60 * 60 * 1000).toISOString().slice(0, 16)}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            )}

            {/* Buttons */}
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowContactModal(false);
                  setSelectedNutritionist(null);
                  setMessage("");
                }}
                className="flex-1 bg-gray-400 hover:bg-gray-500 text-white font-bold py-2 rounded-lg transition"
              >
                Cancel
              </button>
              <button
                onClick={handleSendMessage}
                disabled={!contactMethod}
                className="flex-1 bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 rounded-lg transition"
              >
                {contactMethod === "call"
                  ? "Call Nutritionist"
                  : contactMethod === "chat"
                    ? "Open Chat"
                    : "Send Message"}
              </button>
            </div>
          </div>
        </div>
      )}
      {(callState?.status === "connecting" || callState?.status === "ringing") && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-gray-950/80 p-4">
          <div className="w-full max-w-sm rounded-xl bg-white p-6 text-center shadow-xl">
            <h2 className="text-xl font-bold text-gray-800">
              Calling {callState.peerName}
            </h2>
            <p className="my-4 text-gray-600">
              {callState.status === "ringing"
                ? "Waiting for the nutritionist to answer..."
                : "Connecting call..."}
            </p>
            <button
              type="button"
              onClick={cancelCall}
              disabled={!callState.callId}
              className="rounded-lg bg-red-600 px-5 py-2 font-semibold text-white hover:bg-red-700 disabled:opacity-50"
            >
              Cancel call
            </button>
          </div>
        </div>
      )}
      {incomingCall && (
        <div
          role="alert"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-gray-950/80 p-4"
        >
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
      {callState?.status === "active" && (
        <CallWindow
          socket={callState.socket}
          callId={callState.callId}
          peerName={callState.peerName}
          isCaller={callState.isCaller}
          onClose={closeCall}
        />
      )}
    </div>
  );
}
