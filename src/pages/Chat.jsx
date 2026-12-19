import React, { useEffect, useRef, useState } from "react";
import axios from "axios";
import { io } from "socket.io-client";
import { Link, useParams } from "react-router-dom";
import { API_URL } from "../config/api";

const mergeMessages = (current, incoming) => {
  const messagesById = new Map(current.map((message) => [message.id, message]));
  incoming.forEach((message) => messagesById.set(message.id, message));
  return Array.from(messagesById.values()).sort(
    (first, second) =>
      new Date(first.createdAt).getTime() - new Date(second.createdAt).getTime(),
  );
};

export default function Chat() {
  const { partnerId } = useParams();
  const socketRef = useRef(null);
  const [partner, setPartner] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState("");
  const userId = localStorage.getItem("userId");
  const returnPath =
    localStorage.getItem("role") === "nutrenist"
      ? "/nutritionist-chat"
      : "/nutritionist-directory";

  useEffect(() => {
    let active = true;
    const token = localStorage.getItem("token");
    const receivedDuringLoad = [];
    const loadHistory = async () => {
      try {
        const response = await axios.get(
          `${API_URL}/api/messages/${encodeURIComponent(partnerId)}`,
          { headers: { Authorization: `Bearer ${token}` } },
        );
        if (!active) return;

        setPartner(response.data.partner);
        setMessages((current) =>
          mergeMessages(current, [...response.data.messages, ...receivedDuringLoad]),
        );
        setError("");
        return true;
      } catch (requestError) {
        if (!active) return;
        setError(
          requestError.response?.data?.message || "Unable to load this chat.",
        );
        return false;
      } finally {
        if (active) setLoading(false);
      }
    };

    setLoading(true);
    setError("");
    setPartner(null);
    setMessages([]);
    loadHistory().then((historyLoaded) => {
      if (!active || !historyLoaded) return;

      const socket = io(API_URL, { auth: { token } });
      socketRef.current = socket;
      socket.on("connect", () => {
        if (!active) return;
        setConnected(true);
        loadHistory();
      });
      socket.on("disconnect", () => {
        if (active) setConnected(false);
      });
      socket.on("connect_error", (socketError) => {
        if (!active) return;
        setConnected(false);
        setError(socketError.message || "Unable to connect to chat.");
      });
      socket.on("message:new", (message) => {
        if (
          message.senderId !== partnerId &&
          message.recipientId !== partnerId
        ) {
          return;
        }
        receivedDuringLoad.push(message);
        setMessages((current) => mergeMessages(current, [message]));
      });
    });

    return () => {
      active = false;
      socketRef.current?.disconnect();
      socketRef.current = null;
    };
  }, [partnerId]);

  const sendMessage = (event) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;
    if (!socketRef.current?.connected) {
      setError("Chat is reconnecting. Please try sending again shortly.");
      return;
    }

    setSending(true);
    setError("");
    socketRef.current.timeout(10000).emit(
      "message:send",
      { toId: partnerId, text },
      (timeoutError, response) => {
        setSending(false);
        if (timeoutError) {
          setError("Message timed out. Please try again.");
          return;
        }
        if (response?.error) {
          setError(response.error);
          return;
        }

        setDraft("");
        setMessages((current) => mergeMessages(current, [response.message]));
      },
    );
  };

  return (
    <main className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-3xl flex-col p-4">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            {partner ? `Chat with ${partner.name}` : "Nutritionist chat"}
          </h1>
          <p className="text-sm text-gray-600">
            {connected ? "Connected" : "Connecting..."}
          </p>
        </div>
        <Link className="text-blue-700 hover:underline" to={returnPath}>
          Back
        </Link>
      </div>

      {error && (
        <p role="alert" className="mb-3 rounded-lg bg-red-50 p-3 text-red-700">
          {error}
        </p>
      )}

      <section
        aria-label="Chat messages"
        className="flex-1 space-y-3 overflow-y-auto rounded-xl border bg-white p-4"
      >
        {loading ? (
          <p className="text-gray-500">Loading messages...</p>
        ) : messages.length === 0 ? (
          <p className="text-gray-500">Start the conversation with a message.</p>
        ) : (
          messages.map((message) => {
            const ownMessage = message.senderId === userId;
            return (
              <div
                key={message.id}
                className={`flex ${ownMessage ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2 ${
                    ownMessage
                      ? "bg-blue-600 text-white"
                      : "bg-gray-100 text-gray-900"
                  }`}
                >
                  <p className="whitespace-pre-wrap break-words">{message.text}</p>
                  <time className="mt-1 block text-right text-xs opacity-70">
                    {new Date(message.createdAt).toLocaleString()}
                  </time>
                </div>
              </div>
            );
          })
        )}
      </section>

      <form onSubmit={sendMessage} className="mt-3 flex gap-2">
        <input
          aria-label="Message"
          maxLength={2000}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Write a message..."
          className="min-w-0 flex-1 rounded-lg border border-gray-300 p-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button
          type="submit"
          disabled={!connected || sending || !draft.trim()}
          className="rounded-lg bg-blue-600 px-5 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {sending ? "Sending..." : "Send"}
        </button>
      </form>
    </main>
  );
}
