import React, { useEffect, useState } from "react";
import axios from "axios";
import { io } from "socket.io-client";
import { Link } from "react-router-dom";
import { API_URL } from "../config/api";

export default function NutritionistInbox() {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const token = localStorage.getItem("token");
    const loadConversations = async () => {
      try {
        const response = await axios.get(
          `${API_URL}/api/messages/conversations`,
          { headers: { Authorization: `Bearer ${token}` } },
        );
        if (active) {
          setConversations(response.data);
          setError("");
        }
      } catch (requestError) {
        if (active) {
          setError(
            requestError.response?.data?.message ||
              "Unable to load your conversations.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadConversations();
    const socket = io(API_URL, { auth: { token } });
    socket.on("message:new", loadConversations);
    socket.on("connect_error", (socketError) => {
      if (active) {
        setError(socketError.message || "Unable to connect to chat.");
      }
    });

    return () => {
      active = false;
      socket.disconnect();
    };
  }, []);

  return (
    <main className="mx-auto min-h-[calc(100vh-5rem)] max-w-3xl p-4">
      <h1 className="mb-6 text-3xl font-bold text-gray-800">Messages</h1>
      {error && (
        <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-red-700">
          {error}
        </p>
      )}
      {loading ? (
        <p className="text-gray-600">Loading conversations...</p>
      ) : conversations.length === 0 ? (
        <p className="rounded-xl border bg-white p-6 text-gray-600">
          Conversations will appear here when a user sends you a message.
        </p>
      ) : (
        <ul className="divide-y rounded-xl border bg-white">
          {conversations.map(({ partner, lastMessage }) => (
            <li key={partner.id}>
              <Link
                to={`/chat/${partner.id}`}
                className="block p-4 hover:bg-blue-50"
              >
                <div className="flex items-center justify-between gap-4">
                  <strong className="text-gray-900">{partner.name}</strong>
                  <time className="shrink-0 text-xs text-gray-500">
                    {new Date(lastMessage.createdAt).toLocaleString()}
                  </time>
                </div>
                <p className="mt-1 truncate text-sm text-gray-600">
                  {lastMessage.text}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
