import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import toast from "react-hot-toast";
import API from "../services/api";
import {
  connectSocket,
  disconnectSocket,
} from "../services/socket";

const AuthContext = createContext(null);

const STORAGE_KEYS = ["token", "adminToken", "accessToken", "user"];

const clearStorage = (storage) => {
  STORAGE_KEYS.forEach((key) => storage.removeItem(key));
};

const decodeToken = (token) => {
  try {
    const payload = token.split(".")[1];
    const normalized = payload
      .replace(/-/g, "+")
      .replace(/_/g, "/");

    return JSON.parse(atob(normalized));
  } catch {
    return null;
  }
};

const getTokenExpiry = (token) => {
  const payload = decodeToken(token);
  return payload?.exp ? payload.exp * 1000 : null;
};

const isExpired = (token) => {
  const expiry = getTokenExpiry(token);
  return expiry !== null && Date.now() >= expiry;
};

const getSavedSession = () => {
  for (const storage of [localStorage, sessionStorage]) {
    const token =
      storage.getItem("token") ||
      storage.getItem("adminToken") ||
      storage.getItem("accessToken");

    const savedUser = storage.getItem("user");

    if (!token || !savedUser) continue;

    if (isExpired(token)) {
      clearStorage(storage);
      continue;
    }

    try {
      return {
        token,
        user: JSON.parse(savedUser),
      };
    } catch {
      clearStorage(storage);
    }
  }

  return null;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback((redirect = true, showMessage = false) => {
    disconnectSocket();

    clearStorage(localStorage);
    clearStorage(sessionStorage);

    setUser(null);
    setToken(null);

    if (showMessage) {
      toast.error("Your session has ended. Please login again.");
    }

    if (redirect) {
      window.location.replace("/login");
    }
  }, []);

  useEffect(() => {
    const savedSession = getSavedSession();

    if (savedSession) {
      setUser(savedSession.user);
      setToken(savedSession.token);
      connectSocket(savedSession.token);
    } else {
      disconnectSocket();
    }

    setLoading(false);
  }, []);

  // Synchronize logout across browser tabs.
  useEffect(() => {
    const handleStorageChange = (event) => {
      if (event.key === null || STORAGE_KEYS.includes(event.key)) {
        const currentSession = getSavedSession();

        if (!currentSession) {
          disconnectSocket();
          setUser(null);
          setToken(null);
          window.location.replace("/login");
        }
      }
    };

    window.addEventListener("storage", handleStorageChange);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
    };
  }, []);

  const login = useCallback(
    async (email, password, expectedRole, rememberMe = true) => {
      try {
        const response = await API.post("/auth/login", {
          email,
          password,
        });

        const data = response.data;

        const receivedToken =
          data.token ||
          data.accessToken ||
          data.data?.token ||
          data.data?.accessToken;

        const receivedUser =
          data.user ||
          data.data?.user ||
          data.profile ||
          data.data?.profile;

        if (!receivedToken || !receivedUser) {
          throw new Error("Invalid login response.");
        }

        const actualRole = (
          receivedUser.role ||
          receivedUser.userRole ||
          ""
        ).toLowerCase();

        if (
          expectedRole &&
          actualRole !== expectedRole.toLowerCase()
        ) {
          throw new Error(
            `This account is not registered as ${expectedRole}.`
          );
        }

        if (isExpired(receivedToken)) {
          throw new Error("Login session has expired.");
        }

        clearStorage(localStorage);
        clearStorage(sessionStorage);

        const storage = rememberMe ? localStorage : sessionStorage;

        storage.setItem("token", receivedToken);
        storage.setItem("user", JSON.stringify(receivedUser));

        setToken(receivedToken);
        setUser(receivedUser);

        connectSocket(receivedToken);

        return {
          success: true,
          user: receivedUser,
        };
      } catch (error) {
        const message =
          error.response?.data?.message ||
          error.message ||
          "Login failed.";

        toast.error(message);

        return {
          success: false,
          message,
        };
      }
    },
    []
  );

  // Update the active session after password change.
  const updateSessionToken = useCallback((newToken) => {
    if (!newToken || isExpired(newToken)) {
      return false;
    }

    const activeStorage = [localStorage, sessionStorage].find(
      (storage) =>
        storage.getItem("token") ||
        storage.getItem("adminToken") ||
        storage.getItem("accessToken")
    );

    if (!activeStorage) {
      return false;
    }

    activeStorage.setItem("token", newToken);
    activeStorage.removeItem("adminToken");
    activeStorage.removeItem("accessToken");

    setToken(newToken);

    disconnectSocket();
    connectSocket(newToken);

    return true;
  }, []);

  // Automatically end an expired session.
  useEffect(() => {
    if (!token) return;

    const expiry = getTokenExpiry(token);

    if (!expiry) return;

    const remaining = expiry - Date.now();

    if (remaining <= 0) {
      logout(true, true);
      return;
    }

    const timer = setTimeout(() => {
      logout(true, true);
    }, Math.min(remaining, 2147483647));

    return () => clearTimeout(timer);
  }, [token, logout]);

  const value = {
    user,
    token,
    role: user?.role?.toLowerCase() || "",
    loading,
    isAuthenticated: Boolean(user && token),
    login,
    logout,
    updateSessionToken,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
};