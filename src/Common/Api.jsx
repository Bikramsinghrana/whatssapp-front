// src/Common/Api.jsx
import axios from "axios";

// ✅ Create centralized axios instance
const api = axios.create({
  baseURL: "http://127.0.0.1:8000/api", // Laravel API base URL
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 10000,
});

// ✅ Automatically attach token from localStorage
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

// ✅ Handle responses & errors globally
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response) {
      console.error("API Error:", error.response.data);
      return Promise.reject(error.response.data);
    } else if (error.request) {
      console.error("No response from server:", error.request);
      return Promise.reject({ message: "Server not responding" });
    } else {
      console.error("Error:", error.message);
      return Promise.reject({ message: error.message });
    }
  }
);

// ✅ Generic API request function
export const apiRequest = async (method, url, data = {}, config = {}) => {
  method = method.toLowerCase();
  switch (method) {
    case "get":
      return api.get(url, { params: data, ...config });
    case "post":
      return api.post(url, data, config);
    case "put":
      return api.put(url, data, config);
    case "delete":
      return api.delete(url, { data, ...config });
    case "patch":
      return api.patch(url, data, config);
    default:
      throw new Error(`Unsupported method: ${method}`);
  }
};

// ✅ Laravel API endpoints
export const register = (data) => apiRequest("post", "/register", data);
export const login = (data) => apiRequest("post", "/login", data);
export const getUsers = () => api.get("/users");
export const getConversation = (userId) => api.get(`/messages/${userId}`);

// ✅ Send message with optional file attachment
export const sendMessage = (data, file) => {
  // Only use FormData if file is explicitly provided and not null/undefined
  if (file !== null && file !== undefined) {
    // If file is attached, use FormData
    const formData = new FormData();
    formData.append("receiver_id", data.receiver_id);
    formData.append("message", data.message || "");
    formData.append("file", file); // Attach file object

    return api.post("/messages", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
  } else {
    // No file, send JSON only (no file parameter at all)
    return api.post("/messages", {
      receiver_id: data.receiver_id,
      message: data.message
    });
  }
};

export const logout = () => api.post("/logout");

// ✅ Update user online status
export const updateOnlineStatus = (isOnline) => api.post("/user/status", { is_online: isOnline });

// ✅ Send heartbeat to keep user online
export const sendHeartbeat = () => api.post("/user/heartbeat");

// ✅ Mark messages as read
export const markMessagesAsRead = (userId) => api.post("/messages/read", { user_id: userId });

// ✅ Mark message as delivered
export const markMessageDelivered = (messageId) => api.put(`/messages/${messageId}/delivered`);

// ✅ Update message delivery status
export const updateMessageStatus = (messageId, status) => api.patch(`/messages/${messageId}/status`, { status });

// ✅ Delete message
export const deleteMessage = (messageId) => api.delete(`/messages/${messageId}`);

// ✅ Fetch attached file as base64 JSON (avoids browser download manager interception)
export const fetchMessageFile = (messageId) =>
  api.get(`/messages/${messageId}/file`, {
    params: { format: "json" },
    timeout: 30000,
  });

export default api;
