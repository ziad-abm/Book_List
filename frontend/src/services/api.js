import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api";
export const MEDIA_BASE_URL =
  import.meta.env.VITE_BACKEND_URL || "http://127.0.0.1:8000";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Axios Request Interceptor: Attach JWT Token if available
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Axios Response Interceptor: Handle 401 Unauthorized globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // If unauthorized and not login attempt, clear token
      if (!error.config.url.includes("/auth/login")) {
        localStorage.removeItem("token");
        window.dispatchEvent(new Event("auth-expired"));
      }
    }
    return Promise.reject(error);
  }
);

// --- Auth Endpoints ---

export const loginUser = async (credentials) => {
  const response = await api.post("/auth/login", credentials);
  return response.data;
};

export const registerUser = async (userData) => {
  const response = await api.post("/auth/register", userData);
  return response.data;
};

export const getMeUser = async () => {
  const response = await api.get("/auth/me");
  return response.data;
};

// --- User Management Endpoints (Admin Only) ---

export const getUsers = async () => {
  const response = await api.get("/users/");
  return response.data;
};

export const createUser = async (userData) => {
  const response = await api.post("/users/", userData);
  return response.data;
};

export const getUser = async (id) => {
  const response = await api.get(`/users/${id}/`);
  return response.data;
};

export const updateUser = async (id, userData) => {
  const response = await api.patch(`/users/${id}/`, userData);
  return response.data;
};

export const deleteUser = async (id) => {
  const response = await api.delete(`/users/${id}/`);
  return response.data;
};

// --- Books Endpoints ---

export const getBooks = async (params = {}) => {
  const response = await api.get("/books/", { params });
  return response.data;
};

export const getBook = async (id) => {
  const response = await api.get(`/books/${id}/`);
  return response.data;
};

export const createBook = async (bookData) => {
  const response = await api.post("/books/", bookData);
  return response.data;
};

export const updateBook = async (id, bookData) => {
  const response = await api.patch(`/books/${id}/`, bookData);
  return response.data;
};

export const deleteBook = async (id) => {
  const response = await api.delete(`/books/${id}/`);
  return response.data;
};

export const uploadBookImage = async (id, file) => {
  const formData = new FormData();
  formData.append("image", file);

  const response = await api.post(`/books/${id}/image/`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return response.data;
};

export const deleteBookImage = async (bookId, imageId) => {
  const response = await api.delete(`/books/${bookId}/images/${imageId}/`);
  return response.data;
};


export const importBooks = async (query, limit = 10) => {
  const response = await api.post("/books/import/", null, {
    params: { query, limit },
  });
  return response.data;
};

export const getImportStatus = async (jobId) => {
  const response = await api.get(`/books/import/${jobId}/`);
  return response.data;
};

export const getImageUrl = (imagePath) => {
  if (!imagePath) return null;
  if (imagePath.startsWith("http://") || imagePath.startsWith("https://")) {
    return imagePath;
  }
  return `${MEDIA_BASE_URL}${imagePath.startsWith("/") ? "" : "/"}${imagePath}`;
};

export const askAssistant = async (message) => {
  const response = await api.post("/books/ai/chat", { message });
  return response.data;
};

export default api;


