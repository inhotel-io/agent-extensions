import type { BrandingData } from "./types";

const INHOTEL_API_URL =
  process.env.NEXT_PUBLIC_INHOTEL_API_URL ?? "https://backend.inhotel.io";

/** Parse a hex color into r,g,b for CSS rgba() */
export function hexToRgb(hex: string): string {
  const clean = hex.replace("#", "");
  const num = parseInt(
    clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean,
    16
  );
  return `${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}`;
}

/** Return a very dark tinted version of a hex color (for use as a dark background) */
export function darkTint(hex: string, factor = 0.15): string {
  const [r, g, b] = hexToRgb(hex).split(", ").map(Number);
  return `rgb(${Math.round(r * factor)}, ${Math.round(g * factor)}, ${Math.round(b * factor)})`;
}

/** Return a light pastel version of a hex color by mixing with white (for text on dark backgrounds) */
export function lightTint(hex: string, mix = 0.5): string {
  const [r, g, b] = hexToRgb(hex).split(", ").map(Number);
  return `rgb(${Math.round(r + (255 - r) * mix)}, ${Math.round(g + (255 - g) * mix)}, ${Math.round(b + (255 - b) * mix)})`;
}

/**
 * Fetch widget settings by agent_card_url.
 * Returns branding data + the A2A chat base URL (from the embedded card).
 * Single API call that covers everything needed to render the chat widget.
 */
export async function fetchWidgetSettings(
  agentCardUrl: string
): Promise<{ branding: BrandingData; chatBaseUrl: string; skills: string[] }> {
  const url = new URL(`${INHOTEL_API_URL}/public/get_widget_settings`);
  url.searchParams.set("agent_card_url", agentCardUrl);

  const res = await fetch(url.toString(), { cache: "no-store" });
  if (!res.ok) throw new Error(`Widget settings API error: ${res.status}`);

  const json = await res.json();
  const d = json?.data;
  if (!d) throw new Error("Unexpected widget settings response shape");

  // Extract A2A URL from embedded agent card
  const chatUrl: string = d.card?.url;
  if (!chatUrl) throw new Error("Widget settings missing card.url");

  // Extract inHotel metadata extension from the embedded agent card
  const inhotelMeta = (d.card?.capabilities?.extensions ?? []).find(
    (e: { uri: string }) => e.uri === "https://www.inhotel.io/agents/extensions/inhotel-metadata"
  )?.params ?? {};

const DEFAULT_COLOR = "#292929";
const DEFAULT_BG_IMAGE =
  "https://cdn.prod.website-files.com/657ae60d92ed823479730a3f/689c8048d0b12e107a56a0e8_hotel-room-default.webp";

  const branding: BrandingData = {
    hotel_name: d.hotel_name || d.card?.name || "Hotel",
    hotel_logo: d.hotel_logo || null,
    name: inhotelMeta.displayName || d.card?.name || "Concierge",
    color: d.color || inhotelMeta.color || DEFAULT_COLOR,
    hotel_email: d.hotel_email || null,
    assistant_avatar: d.card?.iconUrl || null,
    background_image_url:
      (d.background_image_url && d.background_image_url.trim()) ||
      (inhotelMeta.background_image_url && inhotelMeta.background_image_url.trim()) ||
      DEFAULT_BG_IMAGE,
    subtitle: d.subtitle || null,
    input_placeholder: d.new_message_placeholder || null,
    greeting: d.greeting || null,
    entity_type: inhotelMeta.entityType || null,
    organization_name: inhotelMeta.organization?.name || null,
    role: inhotelMeta.role || null,
    agent_card_name: d.card?.name || null,
  };

  // Extract skill IDs from agent card
  const skills: string[] = (d.card?.skills ?? [])
    .map((s: { id?: string; name?: string }) => s.id || s.name || "")
    .filter(Boolean);

  return {
    branding,
    chatBaseUrl: chatUrl.replace(/\/$/, ""),
    skills,
  };
}
