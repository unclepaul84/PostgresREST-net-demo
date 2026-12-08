import { useEffect } from "react";
import { useRefresh } from "react-admin";

export function TickerRefresh() {
  const refresh = useRefresh();

  useEffect(() => {
    const timer = window.setInterval(refresh, 2_500);
    return () => window.clearInterval(timer);
  }, [refresh]);

  return null;
}
