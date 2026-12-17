import { createContext, useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  fetchMe,
  loginUser,
  registerUser,
  refreshToken as refreshTokenApi,
} from "../api/auth";
import { setAuthCallbacks } from "../api/client";
import {
  clearStoredTokens,
  getAccessToken,
  getRefreshToken,
  getStoredUser,
  setAccessToken,
  setRefreshToken,
  setStoredUser,
} from "../api/tokenStorage";
import { formatApiErrors } from "../utils/formatErrors";

// eslint-disable-next-line react-refresh/only-export-components
export const AuthContext = createContext(null);

function parseJwtPayload(token) {
  try {
    return JSON.parse(atob(token.split(".")[1])); // token = header.payload.signature (We only need the payload)
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getStoredUser());
  const [refreshToken, setRefreshTokenState] = useState(() =>
    getRefreshToken(),
  );
  const [accessToken, setAccessTokenState] = useState(() => getAccessToken());

  // Clear React state and localStorage when the user logs out or the refresh token expires.
  function clearAuthState() {
    setUser(null);
    setAccessTokenState(null);
    setRefreshTokenState(null);
    clearStoredTokens();
  }

  async function onTokenRefresh() {
    const refresh = getRefreshToken();
    if (!refresh) throw new Error("No refresh token.");

    const res = await refreshTokenApi({ refresh });
    if (!res.ok) throw new Error("Token refresh failed.");

    const data = await res.json();

    setAccessToken(data.access);
    setAccessTokenState(data.access);

    // In the case the backend issues a new refresh token,
    // update it in localStorage and React state.
    if (data.refresh) {
      setRefreshToken(data.refresh);
      setRefreshTokenState(data.refresh);
    }

    return data.access;
  }

  // Connect this AuthProvider to our API helper when the app loads.
  // If an API request fails because the user's token expired, the API helper will
  // call onTokenRefresh to get a new token, or call onLogout to send them back to /login.
  useEffect(() => {
    function onLogout() {
      clearAuthState();
      window.location.href = "/login";
    }

    setAuthCallbacks({ onTokenRefresh, onLogout });
  }, []);

  const loginMutation = useMutation({
    mutationFn: async (credentials) => {
      const res = await loginUser(credentials);

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail ?? "Login failed.");
      }

      const tokens = await res.json();

      // Set access token in localStorage immediately so that fetchMe() can use it
      setAccessToken(tokens.access); 

      const meRes = await fetchMe();
      const me = meRes.ok ? await meRes.json() : null;

      return { tokens, me };
    },
    onSuccess: ({ tokens, me }) => {
      const payload = parseJwtPayload(tokens.access);

      const newUser = payload
        ? {
            id: payload.user_id,
            username: me?.username ?? "",
            role: me?.role ?? "user",
          }
        : null;

      setUser(newUser);

      setAccessTokenState(tokens.access);

      setRefreshToken(tokens.refresh);
      setRefreshTokenState(tokens.refresh);

      if (newUser) setStoredUser(newUser);
    },
  });

  const registerMutation = useMutation({
    mutationFn: async (formData) => {
      const res = await registerUser(formData);

      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err ? formatApiErrors(err) : "Registration failed.");
      }

      return res.json();
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      clearAuthState();
    },
  });

  const value = {
    user,
    tokens: { access: accessToken, refresh: refreshToken },
    login: loginMutation.mutateAsync,
    logout: logoutMutation.mutate,
    refresh: onTokenRefresh,
    isLoggingIn: loginMutation.isPending,
    loginError: loginMutation.error,
    register: registerMutation.mutateAsync,
    isRegistering: registerMutation.isPending,
    registerError: registerMutation.error,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
