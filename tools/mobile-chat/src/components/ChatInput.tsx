"use client";

import { useRef, useEffect } from "react";

interface Props {
  value: string;
  onChange: (v: string) => void;
  onSend: () => void;
  sendDisabled: boolean;
  placeholder?: string;
}

export default function ChatInput({ value, onChange, onSend, sendDisabled, placeholder }: Props) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize textarea to fit content, capped at 120px
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = `${Math.min(ta.scrollHeight, 120)}px`;
  }, [value]);

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!sendDisabled && value.trim()) onSend();
    }
  }

  const canSend = !sendDisabled && value.trim().length > 0;
  const isQueued = sendDisabled && value.trim().length > 0;

  return (
    <div className="chat-input-wrap">
      <div className="chat-input-bar">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder || "Ask me anything…"}
          rows={1}
          className="chat-input-textarea"
          aria-label="Type your message"
          enterKeyHint="send"
          autoComplete="off"
          autoCapitalize="sentences"
        />

        <button
          onClick={onSend}
          disabled={!canSend}
          className={`chat-send-btn ${canSend ? "chat-send-btn--on" : isQueued ? "chat-send-btn--queued" : "chat-send-btn--off"}`}
          aria-label={isQueued ? "Message queued — will send when ready" : "Send message"}
          title={isQueued ? "Will send when ready" : "Send"}
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M3 20V4l19 8L3 20Zm1.5 -2.325L18.1 12 4.5 6.25v4.2L10.55 12 4.5 13.5v4.175Z" strokeWidth="0.5" fill="currentColor" />
          </svg>
        </button>
      </div>
      <div className="chat-input-footer">
        <span className="chat-powered-by">Powered by <a href="https://www.inhotel.io" target="_blank" rel="noopener noreferrer">inHotel</a></span>
      </div>
    </div>
  );
}
