import { createContext, useState, useEffect } from "react";

// eslint-disable-next-line react-refresh/only-export-components
export const NotificationContext = createContext(null);

const AUTO_HIDE_MS = 3500;

// DaisyUI alert classes for different notification types
const ALERT_CLASSES = {
  success: "alert-success",
  error: "alert-error",
  info: "alert-info",
};

export function NotificationProvider({ children }) {
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState("info");

  function showToastNotification(message, type = "info") {
    setToastMessage(message);
    setToastType(type);
    setShowToast(true);
  }

  useEffect(() => {
    if (!showToast) return;

    const timer = setTimeout(() => {
      setShowToast(false);
    }, AUTO_HIDE_MS);

    return () => clearTimeout(timer);
  }, [showToast, toastMessage, toastType]);

  const value = {
    showToastNotification
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
      {showToast && (
        <div className="toast toast-top toast-end z-50">
          <div className={`alert ${ALERT_CLASSES[toastType]} flex justify-between gap-4`}>
            <span>{toastMessage}</span>
            <button className="btn btn-xs btn-ghost" onClick={() => setShowToast(false)}>
              X
            </button>
          </div>
        </div>
      )}
    </NotificationContext.Provider>
  );
}
