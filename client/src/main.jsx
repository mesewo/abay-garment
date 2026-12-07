import React, { useEffect } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import ErrorBoundary from "./components/common/error-boundary.jsx";
import "./index.css";
import { BrowserRouter, useNavigate } from "react-router-dom";
import { Provider } from "react-redux";
import axios from "axios";
import store from "./store/store.js";
import { resetAuth } from "./store/auth-slice/index.js";
import { Toaster } from "./components/ui/toaster.jsx";
import { toast } from "./components/ui/use-toast.js";
import { GoogleOAuthProvider } from "@react-oauth/google";

// Keep development API requests same-origin so session cookies work; Vite
// proxies /api using VITE_API_URL or its localhost default.
const apiUrl = import.meta.env.DEV
  ? ""
  : (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
axios.defaults.baseURL = apiUrl;
axios.defaults.withCredentials = true;
axios.defaults.headers.common["X-Requested-With"] = "XMLHttpRequest";

let navigateFn = null;
const lastToastAt = new Map();
const TOAST_DEDUP_MS = 3000;

function showDedupedToast(key, options) {
  const now = Date.now();
  const previous = lastToastAt.get(key) || 0;
  if (now - previous < TOAST_DEDUP_MS) return;
  lastToastAt.set(key, now);
  toast(options);
}

const AUTH_EXEMPT_401_PATHS = [
  "/api/auth/login",
  "/api/auth/register",
  "/api/auth/check-auth",
];

axios.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isCancel(error) || error?.code === "ERR_CANCELED") {
      return Promise.reject(error);
    }

    const status = error?.response?.status;
    const requestUrl = String(error?.config?.url || "");
    const isAuthExempt = AUTH_EXEMPT_401_PATHS.some((path) =>
      requestUrl.includes(path)
    );

    if (status === 401 && !isAuthExempt) {
      store.dispatch(resetAuth());
      showDedupedToast("401", {
        title: "Session expired",
        description: "Please sign in again to continue.",
        variant: "destructive",
      });
      if (window.location.pathname !== "/auth/login") {
        if (navigateFn) {
          navigateFn("/auth/login", { replace: true });
        } else {
          window.location.assign("/auth/login");
        }
      }
    } else if (status === 403) {
      showDedupedToast("403", {
        title: "No permission",
        description:
          error?.response?.data?.message ||
          "You do not have permission to perform this action.",
        variant: "destructive",
      });
    } else if (!error?.response || status >= 500) {
      showDedupedToast("5xx", {
        title: "Something went wrong",
        description: "Unable to reach the server. Please try again.",
        variant: "destructive",
      });
    }

    return Promise.reject(error);
  }
);

function NavigationBridge() {
  const navigate = useNavigate();
  useEffect(() => {
    navigateFn = navigate;
    return () => {
      if (navigateFn === navigate) navigateFn = null;
    };
  }, [navigate]);
  return null;
}

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";

const app = (
  <BrowserRouter>
    <NavigationBridge />
    <Provider store={store}>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
      <Toaster />
    </Provider>
  </BrowserRouter>
);

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    {googleClientId ? (
      <GoogleOAuthProvider clientId={googleClientId}>{app}</GoogleOAuthProvider>
    ) : (
      app
    )}
  </React.StrictMode>
);
