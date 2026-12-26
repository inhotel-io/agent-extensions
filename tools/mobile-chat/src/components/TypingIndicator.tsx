export default function TypingIndicator() {
  return (
    <div className="flex items-end gap-2 px-4 py-1.5 msg-turn-gap" aria-label="Assistant is typing">
      <div
        className="flex items-center gap-1 rounded-2xl rounded-bl-sm px-4 py-3"
        style={{ background: "var(--neutral-020)" }}
      >
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="typing-dot block h-2 w-2 rounded-full"
            style={{
              background: "var(--neutral-600)",
              animation: `typing-bounce 1.2s ease-in-out ${i * 0.2}s infinite`,
            }}
          />
        ))}
      </div>
    </div>
  );
}
