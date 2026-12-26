"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { v4 as uuidv4 } from "uuid";
import type { BrandingData, Message } from "@/lib/types";
import { hexToRgb, fetchWidgetSettings } from "@/lib/branding";
import { streamA2AMessage } from "@/lib/a2a";
import { ALEX_AGENT_CARD_URL } from "@/lib/constants";
import ChatHeader from "./ChatHeader";
import ChatThread from "./ChatThread";
import ChatInput from "./ChatInput";

interface Props {
  agentCardUrl: string;
  skillName: string;
  sourceChannel: string;
}

type LoadState = "loading" | "ready" | "error";
type ErrorMode = "none" | "invalid-agent-card" | "invalid-skill";

export default function ChatPage({ agentCardUrl, skillName, sourceChannel }: Props) {
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [loadError, setLoadError] = useState("");
  const [branding, setBranding] = useState<BrandingData | null>(null);
  const [chatBaseUrl, setChatBaseUrl] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [heroCollapsed, setHeroCollapsed] = useState(false);
  const [errorMode, setErrorMode] = useState<ErrorMode>("none");

  const contextIdRef = useRef(uuidv4());
  const historyRef = useRef<{ role: "user" | "assistant"; text: string }[]>([]);
  const abortRef = useRef<AbortController | null>(null);

  // Apply brand accent to CSS variables + update favicon + set dynamic page title
  useEffect(() => {
    if (!branding) return;
    if (branding.color) {
      const rgb = hexToRgb(branding.color);
      document.documentElement.style.setProperty("--accent", branding.color);
      document.documentElement.style.setProperty("--accent-rgb", rgb);
      document.documentElement.style.setProperty("--accent-bubble", `rgba(${rgb}, 0.12)`);
    }
    if (branding.assistant_avatar) {
      // Remove all existing icon links and replace with agent avatar
      document.querySelectorAll<HTMLLinkElement>("link[rel*='icon']").forEach(l => l.remove());
      const link = document.createElement("link");
      link.rel = "icon";
      link.type = "image/png";
      link.href = branding.assistant_avatar;
      document.head.appendChild(link);
    }
    // Dynamic page title: "{hotel} - {skill display}" truncated to 50 chars + " | inHotel"
    const displaySkill = skillName
      .replace(/[-_]/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());
    const base = `${branding.hotel_name} - ${displaySkill}`;
    const truncated = base.length > 50 ? base.slice(0, 50) : base;
    document.title = `${truncated} | inHotel`;
  }, [branding, skillName]);

  // iOS + Android keyboard: resize shell to visual viewport when virtual keyboard opens.
  // On iOS Safari, offsetTop changes when the address bar collapses/expands.
  // On Android landscape, offsetTop caused a blank gap — so we only apply it
  // when the viewport is in portrait or when the offset indicates keyboard scroll.
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;

    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

    function syncViewport() {
      document.documentElement.style.setProperty(
        "--vv-height",
        `${vv!.height}px`
      );

      // On iOS, always track offsetTop (address bar + keyboard scroll).
      // On Android, only use offsetTop in portrait to avoid the landscape gap bug.
      const useOffset = isIOS || window.matchMedia("(orientation: portrait)").matches;
      document.documentElement.style.setProperty(
        "--vv-offset-top",
        useOffset ? `${vv!.offsetTop}px` : "0px"
      );
    }
    syncViewport();
    vv.addEventListener("resize", syncViewport);
    vv.addEventListener("scroll", syncViewport);
    return () => {
      vv.removeEventListener("resize", syncViewport);
      vv.removeEventListener("scroll", syncViewport);
    };
  }, []);

  // Bootstrap: load widget settings (includes branding + chatBaseUrl), then send greeting
  useEffect(() => {
    if (!agentCardUrl) {
      setLoadError("Missing agent_card_url");
      setLoadState("error");
      return;
    }

    let cancelled = false;

    async function init() {
      try {
        const { chatBaseUrl: baseUrl, branding: brand, skills } = await fetchWidgetSettings(agentCardUrl);
        if (cancelled) return;
        setBranding(brand);
        setChatBaseUrl(baseUrl);

        // Spec 8: Validate skill_name against agent card skills
        if (skills.length > 0 && !skills.includes(skillName)) {
          setErrorMode("invalid-skill");
          setLoadState("ready");
          return;
        }

        setLoadState("ready");
        // Show static greeting from widget settings (no API call)
        const greeting = brand.greeting || "Hello! How can I help you today?";
        setMessages([{
          id: uuidv4(),
          role: "assistant",
          text: greeting,
          status: "done",
        }]);
        historyRef.current.push({ role: "assistant", text: greeting });
      } catch (err) {
        if (cancelled) return;
        // Spec 7: Try fallback to Alex's agent card for branded error
        try {
          const fallback = await fetchWidgetSettings(ALEX_AGENT_CARD_URL);
          if (cancelled) return;
          setBranding(fallback.branding);
          setErrorMode("invalid-agent-card");
          setLoadState("ready");
        } catch {
          // Alex's card also failed — use generic error
          setLoadError((err as Error).message ?? "Failed to load");
          setLoadState("error");
        }
      }
    }

    init();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agentCardUrl]);

  const sendMessage = useCallback(() => {
    const text = inputValue.trim();
    if (!text || isSending || !chatBaseUrl) return;
    setInputValue("");
    sendMessageInternal(text, chatBaseUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inputValue, isSending, chatBaseUrl]);

  function sendMessageInternal(
    userText: string,
    baseUrl: string,
  ) {
    const messageId = uuidv4();
    const assistantId = uuidv4();

    const userMsg: Message = {
      id: messageId,
      role: "user",
      text: userText,
      status: "done",
    };
    setMessages((prev) => [...prev, userMsg]);
    historyRef.current.push({ role: "user", text: userText });

    // Add assistant placeholder
    const assistantMsg: Message = {
      id: assistantId,
      role: "assistant",
      text: "",
      status: "pending",
    };
    setMessages((prev) => [...prev, assistantMsg]);
    setIsTyping(true);
    setIsSending(true);

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const payload = {
      jsonrpc: "2.0" as const,
      id: uuidv4(),
      method: "message/stream" as const,
      params: {
        stream: true as const,
        message: {
          messageId,
          contextId: contextIdRef.current,
          role: "user" as const,
          parts: [{ kind: "text" as const, text: userText }],
          history: historyRef.current.slice(0, -1).map((h) => ({
            messageId: uuidv4(),
            contextId: contextIdRef.current,
            role: h.role,
            parts: [{ kind: "text" as const, text: h.text }],
          })),
        },
        metadata: {
          sourceChannel,
          sourceTrigger: "inHotel Mobile Chat",
          skill_id: skillName,
        },
      },
    };

    let accumulated = "";

    streamA2AMessage(
      baseUrl,
      payload,
      // onChunk
      (chunk, replace) => {
        accumulated = replace ? chunk : accumulated + chunk;
        setIsTyping(false);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, text: accumulated, status: "streaming" }
              : m
          )
        );
      },
      // onDone
      () => {
        historyRef.current.push({ role: "assistant", text: accumulated });
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, text: accumulated, status: "done" }
              : m
          )
        );
        setIsTyping(false);
        setIsSending(false);
      },
      // onError
      () => {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, text: "Couldn't finish the response. Try again.", status: "error" }
              : m
          )
        );
        setIsTyping(false);
        setIsSending(false);
      },
      controller.signal
    );
  }

  function handleRetry(failedAssistantId: string) {
    // Find the last user message before this assistant message
    setMessages((prev) => {
      const idx = prev.findIndex((m) => m.id === failedAssistantId);
      if (idx < 1) return prev;
      const userMsg = prev[idx - 1];
      if (userMsg.role !== "user") return prev;
      // Remove the failed assistant bubble
      const next = prev.filter((m) => m.id !== failedAssistantId);
      setTimeout(() => sendMessageInternal(userMsg.text, chatBaseUrl), 0);
      return next;
    });
  }

  // Collapse on overflow / scroll down; re-expand on scroll-to-top (only if keyboard closed)
  const handleScrollState = useCallback((collapsed: boolean) => {
    if (!collapsed) {
      // Only re-expand when keyboard is NOT open
      const vv = window.visualViewport;
      if (vv && vv.height < window.innerHeight * 0.85) return;
    }
    setHeroCollapsed(collapsed);
  }, []);

  // Loading overlay
  if (loadState === "loading") {
    return (
      <div
        className="flex h-full flex-col items-center justify-center gap-3"
        style={{ background: "var(--sand-020)" }}
        aria-busy="true"
        aria-label="Loading hotel concierge"
      >
        <div
          className="h-8 w-8 rounded-full border-2 animate-spin"
          style={{ borderColor: "var(--sand-200)", borderTopColor: "var(--sand-600)" }}
          aria-hidden="true"
        />
        <p
          className="text-sm"
          style={{
            color: "var(--sand-800)",
            fontFamily: "var(--font-open-sans), Open Sans, sans-serif",
          }}
        >
          Loading…
        </p>
      </div>
    );
  }

  if (loadState === "error") {
    return (
      <div
        role="alert"
        className="flex h-full flex-col items-center justify-center gap-3 px-8 text-center"
        style={{ background: "var(--sand-020)" }}
      >
        <svg
          width="28" height="28" viewBox="0 0 24 24" fill="none"
          stroke="var(--sand-800)" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
          <line x1="12" y1="9" x2="12" y2="13"/>
          <line x1="12" y1="17" x2="12.01" y2="17"/>
        </svg>
        <p
          className="text-sm"
          style={{
            color: "var(--sand-800)",
            fontFamily: "var(--font-open-sans), Open Sans, sans-serif",
          }}
        >
          {loadError || "Could not connect to your hotel concierge."}
        </p>
      </div>
    );
  }

  const errorMessage =
    errorMode === "invalid-agent-card"
      ? `We couldn\u2019t find the assistant with this agent card URL: ${agentCardUrl}`
      : errorMode === "invalid-skill"
        ? "I am afraid I don\u2019t have this skill."
        : null;

  return (
    <div
      className="chat-shell flex flex-col overflow-hidden"
      style={{ background: "var(--sand-020)" }}
    >
      <ChatHeader
        hotelName={branding?.hotel_name ?? "Hotel Concierge"}
        hotelLogo={branding?.hotel_logo ?? null}
        assistantName={branding?.name ?? ""}
        assistantAvatar={branding?.assistant_avatar ?? null}
        backgroundImageUrl={branding?.background_image_url ?? null}
        entityType={branding?.entity_type ?? null}
        role={branding?.role ?? null}
        organizationName={branding?.organization_name ?? null}
        agentCardName={branding?.agent_card_name ?? null}
        collapsed={heroCollapsed}
      />

      {errorMode !== "none" ? (
        <div
          className="flex flex-1 items-center justify-center px-6"
          style={{ background: "var(--sand-020)" }}
        >
          <div
            className="chat-bubble-assistant"
            style={{ maxWidth: 360, textAlign: "center" }}
          >
            {errorMessage}
          </div>
        </div>
      ) : (
        <>
          <ChatThread
            messages={messages}
            isTyping={isTyping}
            onRetry={handleRetry}
            onScrollState={handleScrollState}
          />

          <ChatInput
            value={inputValue}
            onChange={setInputValue}
            onSend={sendMessage}
            sendDisabled={isSending}
            placeholder={branding?.input_placeholder ?? undefined}
          />
        </>
      )}
    </div>
  );
}
