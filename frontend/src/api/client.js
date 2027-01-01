import axios from "axios";

const TOKEN_KEY = "token";
const API_URL = import.meta.env.VITE_API_URL;

export const session = {
  get: () => localStorage.getItem(TOKEN_KEY),
  save: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

const http = axios.create({ baseURL: `${API_URL}/api` });

http.interceptors.request.use((config) => {
  const token = session.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

http.interceptors.response.use(
  ({ data }) => data,
  (error) => {
    const sessionEnded = error.response?.status === 401 && session.get();
    if (sessionEnded) {
      session.clear();
      window.location.assign("/login");
    }
    throw new Error(error.response?.data?.error ?? "The server cannot be reached. Try again.");
  },
);

export const api = {
  register: (details) => http.post("/register", details),
  login: (credentials) => http.post("/login", credentials),
  me: () => http.get("/me"),
  contract: () => http.get("/contract"),
  registerVoter: (details) => http.post("/voter-registration", details),
  voters: () => http.get("/admin/voters"),
  voterCards: () => http.get("/admin/voter-cards"),
  addVoterCard: (card) => http.post("/admin/voter-cards", card),
  uploadLogo: (file) => {
    const form = new FormData();
    form.append("logo", file);
    return http.post("/admin/party-logos", form);
  },
};

/** Logos are saved as an https address (Cloudinary) or as a path on the API. */
export const logoUrl = (logo) => (logo.startsWith("/") ? `${API_URL}${logo}` : logo);
