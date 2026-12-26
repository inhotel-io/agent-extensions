export type MessageRole = "user" | "assistant";
export type MessageStatus = "pending" | "streaming" | "done" | "error";

export interface Message {
  id: string;
  role: MessageRole;
  text: string;
  status: MessageStatus;
}

export interface BrandingData {
  hotel_name: string;
  hotel_logo: string | null;
  name: string;                    // assistant display name
  color: string;                   // hex — used as accent
  hotel_email: string | null;
  assistant_avatar: string | null; // iconUrl from agent card
  background_image_url: string | null;
  subtitle: string | null;
  input_placeholder: string | null;
  greeting: string | null;         // static greeting shown on chat open
  entity_type: string | null;      // "assistant" | "person" | null
  organization_name: string | null; // from agent card metadata
  role: string | null;              // from agent card metadata
  agent_card_name: string | null;   // agent card name
}

export interface A2AMessagePart {
  kind: "text";
  text: string;
}

export interface A2AMessage {
  messageId: string;
  contextId: string;
  role: MessageRole;
  parts: A2AMessagePart[];
  history?: A2AMessage[];
}

export interface A2AStreamParams {
  stream: true;
  message: A2AMessage;
  metadata: {
    sourceChannel: string;
    sourceTrigger: string;
    skill_id: string;
  };
}

export interface A2ARequest {
  jsonrpc: "2.0";
  id: string;
  method: "message/stream";
  params: A2AStreamParams;
}
