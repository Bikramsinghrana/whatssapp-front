// src/utils/api.js
import axios from "axios";

// ✅ Create a centralized axios instance
const api = axios.create({
    baseURL: "http://127.0.0.1:8000/api", // <-- Change base URL
    headers: {
        "Content-Type": "application/json",
    },
    timeout: 10000,
});

// ✅ Optional: Add token automatically if using auth
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem("token");
        if (token) config.headers.Authorization = `Bearer ${token}`;
        return config;
    },
    (error) => Promise.reject(error)
);

// ✅ Handle response and error globally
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

// ✅ Generic API function (unified method)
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

export default api;
