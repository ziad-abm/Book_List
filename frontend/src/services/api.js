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

export default api;
