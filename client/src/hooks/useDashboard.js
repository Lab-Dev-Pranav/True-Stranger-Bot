import { useEffect, useState } from "react";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000/api";

export const useDashboard = () => {
  const [data, setData] = useState({
    health: null,
    summary: null,
    loading: true,
    error: null,
  });

  useEffect(() => {
    let ignore = false;

    const load = async () => {
      try {
        const cacheBust = `ts=${Date.now()}`;
        const [healthResponse, summaryResponse] = await Promise.all([
          fetch(`${API_BASE_URL}/health?${cacheBust}`, { cache: "no-store" }),
          fetch(`${API_BASE_URL}/dashboard/summary?${cacheBust}`, { cache: "no-store" }),
        ]);

        if (!healthResponse.ok || !summaryResponse.ok) {
          throw new Error("Dashboard API request failed");
        }

        const [health, summary] = await Promise.all([healthResponse.json(), summaryResponse.json()]);

        if (!ignore) {
          setData({
            health,
            summary,
            loading: false,
            error: null,
          });
        }
      } catch (error) {
        if (!ignore) {
          setData((current) => ({
            ...current,
            loading: false,
            error: error.message || "Failed to load dashboard data",
          }));
        }
      }
    };

    load();
    const intervalId = window.setInterval(load, 3000);
    window.addEventListener("focus", load);
    document.addEventListener("visibilitychange", load);

    return () => {
      ignore = true;
      window.clearInterval(intervalId);
      window.removeEventListener("focus", load);
      document.removeEventListener("visibilitychange", load);
    };
  }, []);

  return data;
};
