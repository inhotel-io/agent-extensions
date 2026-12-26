"use client";

import { useEffect, useRef } from "react";
import { Streamdown } from "streamdown";
import type { Message } from "@/lib/types";

interface Props {
  message: Message;
  onRetry?: (messageId: string) => void;
  isTurnChange?: boolean;
}

export default function ChatBubble({ message, onRetry, isTurnChange }: Props) {
  const isUser = message.role === "user";
  const isError = message.status === "error";
  const retryRef = useRef<HTMLButtonElement>(null);

  // Move focus to Retry button when error state appears
  useEffect(() => {
    if (isError && retryRef.current) {
      retryRef.current.focus();
    }
  }, [isError]);

  // Don't render empty pending bubble — TypingIndicator handles the waiting state
  if (!isUser && message.status === "pending" && !message.text) return null;

  return (
    <div
      data-msg-id={message.id}
      className={`msg-bubble flex items-end gap-2 px-4 py-1.5 ${isTurnChange ? "msg-turn-gap" : ""} ${isUser ? "flex-row-reverse" : "flex-row"}`}
    >
      <div className="chat-bubble-wrap flex flex-col gap-1 max-w-[80%]">
        <div className={`relative ${isError ? "opacity-70" : ""} ${isUser ? "chat-bubble-user" : "chat-bubble-assistant"}`}>
          {isUser ? (
            <p className="whitespace-pre-wrap break-words m-0">
              {message.text || (message.status === "streaming" ? "" : "…")}
            </p>
          ) : (
            <div className="chat-prose prose prose-sm max-w-none break-words">
              {message.text ? (
                <>
                  <Streamdown>{message.text}</Streamdown>
                  {message.status === "streaming" && (
                    <span className="chat-stream-cursor inline-block w-0.5 h-4 ml-0.5 align-middle rounded-full animate-pulse" />
                  )}
                </>
              ) : (
                <span className="chat-error-label">…</span>
              )}
            </div>
          )}
        </div>

        {isError && (
          <div className="flex items-center gap-3 px-1">
            <span className="chat-error-label text-xs">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                <line x1="12" y1="9" x2="12" y2="13"/>
                <line x1="12" y1="17" x2="12.01" y2="17"/>
              </svg>
              Response didn&apos;t complete
            </span>
            {onRetry && (
              <button
                ref={retryRef}
                onClick={() => onRetry(message.id)}
                className="chat-error-retry text-xs underline underline-offset-2 transition-opacity hover:opacity-70 min-h-[44px] min-w-[44px] flex items-center"
              >
                Retry
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
