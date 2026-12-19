import { io } from "socket.io-client";
import { API_URL } from "../config/api";

export function connectCallSocket() {
  const token = localStorage.getItem("token");
  return io(API_URL, {
    auth: { token },
  });
}
