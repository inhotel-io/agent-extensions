import type { A2ARequest } from "./types";

/** replace=true means the text is the full response so far (set), false means it's a delta (append) */
export type StreamChunkHandler = (text: string, replace: boolean) => void;
export type StreamDoneHandler = () => void;
export type StreamErrorHandler = (err: Error) => void;

/**
 * Send an A2A message/stream JSON-RPC request and stream the response via SSE.
 * The chatBaseUrl comes from widget settings (card.url).
 */
export async function streamA2AMessage(
  chatBaseUrl: string,
  payload: A2ARequest,
  onChunk: StreamChunkHandler,
  onDone: StreamDoneHandler,
  onError: StreamErrorHandler,
  signal?: AbortSignal
): Promise<void> {
  let response: Response;

  try {
    response = await fetch(chatBaseUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "text/event-stream",
      },
      body: JSON.stringify(payload),
      signal,
    });
  } catch (err) {
    onError(err instanceof Error ? err : new Error("Network error"));
    return;
  }

  if (!response.ok) {
    onError(new Error(`Server error ${response.status}`));
    return;
  }

  const reader = response.body?.getReader();
  if (!reader) {
    onError(new Error("No response body"));
    return;
  }

  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        const data = line.slice(5).trim();
        if (!data || data === "[DONE]") continue;

        let event: Record<string, unknown>;
        try {
          event = JSON.parse(data);
        } catch {
          continue;
        }

        const result = event.result as Record<string, unknown> | undefined;
        if (!result) continue;

        // status-update: working state — used only for completion signal, not display
        // (working-state text may contain raw JSON fragments that cause visible noise)
        if (result.kind === "status-update") {
          if (result.final === true) {
            onDone();
            return;
          }
        }

        // artifact-update: definitive final text (always a replacement)
        if (result.kind === "artifact-update") {
          const artifact = result.artifact as Record<string, unknown> | undefined;
          const parts = artifact?.parts as Array<Record<string, unknown>> | undefined;
          const text = parts?.[0]?.text as string | undefined;
          if (text) onChunk(text, true);
        }
      }
    }
  } catch (err) {
    if ((err as Error).name !== "AbortError") {
      onError(err instanceof Error ? err : new Error("Stream read error"));
    }
    return;
  } finally {
    reader.releaseLock();
  }

  onDone();
}
