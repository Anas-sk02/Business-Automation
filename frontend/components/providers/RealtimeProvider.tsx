"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createClient } from "@/lib/supabase";
import { getInFlightApiCount } from "@/lib/api";
import type { RealtimeEventPayload } from "@/types";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"
).replace(/\/+$/, "");

type Listener = (event: RealtimeEventPayload) => void;
export type RealtimeConnectionState = "connecting" | "live" | "offline";

interface RealtimeContextValue {
  connectionState: RealtimeConnectionState;
  subscribe: (listener: Listener) => () => void;
}

const RealtimeContext = createContext<RealtimeContextValue | null>(null);

function parseSseFrame(rawFrame: string): RealtimeEventPayload | null {
  const lines = rawFrame.split(/\r?\n/);
  let eventName = "";
  const dataLines: string[] = [];

  for (const line of lines) {
    if (!line || line.startsWith(":")) continue;
    if (line.startsWith("event:")) {
      eventName = line.slice(6).trim();
    } else if (line.startsWith("data:")) {
      dataLines.push(line.slice(5).trimStart());
    }
  }

  if (dataLines.length === 0) return null;
  const rawData = dataLines.join("\n");
  try {
    const parsed = JSON.parse(rawData) as Record<string, unknown>;
    if (
      parsed &&
      typeof parsed === "object" &&
      typeof parsed.type === "string" &&
      "data" in parsed
    ) {
      return {
        type: parsed.type,
        data: (parsed.data as Record<string, unknown>) || {},
        timestamp:
          typeof parsed.timestamp === "string" ? parsed.timestamp : undefined,
      };
    }
    return {
      type: eventName || "message",
      data: parsed || {},
    };
  } catch {
    return null;
  }
}

export function RealtimeProvider({ children }: { children: React.ReactNode }) {
  const [connectionState, setConnectionState] =
    useState<RealtimeConnectionState>("connecting");
  const listenersRef = useRef<Set<Listener>>(new Set());

  const subscribe = useCallback((listener: Listener) => {
    listenersRef.current.add(listener);
    return () => {
      listenersRef.current.delete(listener);
    };
  }, []);

  const emitToListeners = useCallback((payload: RealtimeEventPayload) => {
    listenersRef.current.forEach((fn) => {
      try {
        fn(payload);
      } catch {
        // Isolate subscriber callback errors cleanly
      }
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    let activeController: AbortController | null = null;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let retryDelayMs = 2000;

    async function connectStream() {
      if (cancelled) return;
      const supabase = createClient();

      let token: string | undefined;
      try {
        const { data } = await supabase.auth.getSession();
        token = data.session?.access_token;
      } catch {
        token = undefined;
      }

      if (!token) {
        if (!cancelled) {
          setConnectionState("offline");
          retryTimer = setTimeout(connectStream, 5000);
        }
        return;
      }

      activeController = new AbortController();
      if (!cancelled) {
        setConnectionState("connecting");
      }

      try {
        const response = await fetch(`${API_BASE_URL}/api/events/stream`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "text/event-stream",
          },
          signal: activeController.signal,
        });

        if (!response.ok || !response.body) {
          throw new Error(`SSE HTTP ${response.status}`);
        }

        retryDelayMs = 2000;
        if (!cancelled) {
          setConnectionState("live");
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder("utf-8");
        let buffer = "";

        while (!cancelled) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const frames = buffer.split(/\r?\n\r?\n/);
          buffer = frames.pop() || "";

          for (const frame of frames) {
            const parsed = parseSseFrame(frame);
            if (parsed) {
              emitToListeners(parsed);
            }
          }
        }
      } catch {
        // Silent reconnect backoff when offline, unauthenticated, or aborted during test
      }

      if (!cancelled) {
        setConnectionState("offline");
        const delay = retryDelayMs;
        retryDelayMs = Math.min(retryDelayMs * 2, 30000);
        retryTimer = setTimeout(connectStream, delay);
      }
    }

    // Wait until initial document load and in-flight REST requests stay idle for 900ms before opening SSE.
    const scheduleAfterIdle = () => {
      if (cancelled) return;
      if (retryTimer) clearTimeout(retryTimer);
      if (getInFlightApiCount() > 0) return;
      retryTimer = setTimeout(() => {
        if (cancelled) return;
        if (getInFlightApiCount() > 0 || document.readyState !== "complete") {
          scheduleAfterIdle();
          return;
        }
        connectStream();
      }, 900);
    };

    const handleActivity = () => {
      if (activeController) return;
      if (getInFlightApiCount() === 0 && document.readyState === "complete") {
        scheduleAfterIdle();
      } else if (retryTimer) {
        clearTimeout(retryTimer);
        retryTimer = null;
      }
    };

    window.addEventListener("sf:api-activity", handleActivity);
    window.addEventListener("load", handleActivity);

    const supabase = createClient();
    const { data: authListener } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        cancelled = true;
        if (retryTimer) clearTimeout(retryTimer);
        if (activeController) activeController.abort();
        activeController = null;
        setConnectionState("offline");
      }
    });

    scheduleAfterIdle();

    return () => {
      cancelled = true;
      window.removeEventListener("sf:api-activity", handleActivity);
      window.removeEventListener("load", handleActivity);
      authListener?.subscription?.unsubscribe();
      if (retryTimer) clearTimeout(retryTimer);
      if (activeController) activeController.abort();
    };
  }, [emitToListeners]);

  const contextValue = useMemo(
    () => ({ connectionState, subscribe }),
    [connectionState, subscribe]
  );

  return (
    <RealtimeContext.Provider value={contextValue}>
      {children}
    </RealtimeContext.Provider>
  );
}

export function useRealtimeEvent(handler: Listener) {
  const ctx = useContext(RealtimeContext);
  const handlerRef = useRef(handler);

  useEffect(() => {
    handlerRef.current = handler;
  }, [handler]);

  useEffect(() => {
    if (!ctx) return;
    return ctx.subscribe((ev) => handlerRef.current(ev));
  }, [ctx]);
}

export function useRealtimeStatus(): RealtimeConnectionState {
  const ctx = useContext(RealtimeContext);
  return ctx?.connectionState ?? "offline";
}
