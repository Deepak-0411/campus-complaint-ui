import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost/campus-complaint/api", // change to your PHP server path
});

// attach token for admin/worker requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default api;
