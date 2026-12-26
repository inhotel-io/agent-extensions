"use client";

import { useEffect, useRef, useCallback } from "react";
import type { Message } from "@/lib/types";
import ChatBubble from "./ChatBubble";
import TypingIndicator from "./TypingIndicator";

interface Props {
  messages: Message[];
  isTyping: boolean;
  onRetry: (messageId: string) => void;
  onScrollState?: (collapsed: boolean) => void;
}

export default function ChatThread({ messages, isTyping, onRetry, onScrollState }: Props) {
  const threadRef = useRef<HTMLElement>(null);
  const lastScrolledAssistantId = useRef<string | null>(null);
  const autoScrollingRef = useRef(false);
  const autoScrollTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const thread = threadRef.current;
    if (!thread) return;

    const lastMsg = messages[messages.length - 1];
    if (!lastMsg) return;

    autoScrollingRef.current = true;
    clearTimeout(autoScrollTimer.current);

    if (lastMsg.role === "assistant" && lastMsg.id !== lastScrolledAssistantId.current) {
      lastScrolledAssistantId.current = lastMsg.id;
      const el = thread.querySelector<HTMLElement>(`[data-msg-id="${lastMsg.id}"]`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
        autoScrollTimer.current = setTimeout(() => { autoScrollingRef.current = false; }, 800);
        return;
      }
    }

    thread.scrollTo({ top: thread.scrollHeight, behavior: "smooth" });
    autoScrollTimer.current = setTimeout(() => { autoScrollingRef.current = false; }, 800);
  }, [messages, isTyping]);

  // Auto-collapse when content overflows after user has sent a message
  useEffect(() => {
    const thread = threadRef.current;
    if (!thread || !onScrollState) return;
    const hasUserMsg = messages.some(m => m.role === "user");
    if (!hasUserMsg) return;
    const id = requestAnimationFrame(() => {
      if (thread.scrollHeight > thread.clientHeight + 10) {
        onScrollState(true);
      }
    });
    return () => cancelAnimationFrame(id);
  }, [messages, onScrollState]);

  // When the virtual keyboard opens (viewport shrinks), scroll to bottom
  // so the latest message stays visible instead of landing mid-conversation.
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    let prevHeight = vv.height;

    function onResize() {
      const thread = threadRef.current;
      if (!thread) return;
      const currentHeight = vv!.height;
      // Keyboard opened: viewport shrank by more than 100px
      if (prevHeight - currentHeight > 100) {
        requestAnimationFrame(() => {
          thread.scrollTo({ top: thread.scrollHeight, behavior: "smooth" });
        });
      }
      prevHeight = currentHeight;
    }

    vv.addEventListener("resize", onResize);
    return () => vv.removeEventListener("resize", onResize);
  }, []);

  // User scroll: collapse past 200px, expand at top
  const handleScroll = useCallback(() => {
    if (autoScrollingRef.current) return;
    const thread = threadRef.current;
    if (!thread || !onScrollState) return;

    const atTop = thread.scrollTop <= 10;
    const scrolledPast = thread.scrollTop > 200;

    if (atTop) {
      onScrollState(false);
    } else if (scrolledPast) {
      onScrollState(true);
    }
  }, [onScrollState]);

  useEffect(() => {
    const thread = threadRef.current;
    if (!thread || !onScrollState) return;
    thread.addEventListener("scroll", handleScroll, { passive: true });
    return () => thread.removeEventListener("scroll", handleScroll);
  }, [handleScroll, onScrollState]);

  return (
    <main
      ref={threadRef}
      className="chat-thread flex-1 min-h-0 overflow-y-auto pt-4 pb-6"
      role="log"
      aria-live="polite"
      aria-relevant="additions"
      aria-label="Conversation"
    >
      {messages.map((msg, i) => {
        const prevRole = i > 0 ? messages[i - 1].role : null;
        const isTurnChange = prevRole !== null && prevRole !== msg.role;
        return (
          <ChatBubble
            key={msg.id}
            message={msg}
            onRetry={onRetry}
            isTurnChange={isTurnChange}
          />
        );
      })}

      {isTyping && <TypingIndicator />}
    </main>
  );
}
