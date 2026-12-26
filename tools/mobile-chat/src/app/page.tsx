"use client";

import { useState, useEffect } from "react";
import type { BrandingData } from "@/lib/types";
import { hexToRgb, fetchWidgetSettings } from "@/lib/branding";
import { ALEX_AGENT_CARD_URL, MOBILE_CHAT_LOGO_URL } from "@/lib/constants";
import ChatHeader from "@/components/ChatHeader";

export default function Home() {
  const [branding, setBranding] = useState<BrandingData | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const { branding: brand } = await fetchWidgetSettings(ALEX_AGENT_CARD_URL);
        if (cancelled) return;
        setBranding(brand);
        if (brand.color) {
          const rgb = hexToRgb(brand.color);
          document.documentElement.style.setProperty("--accent", brand.color);
          document.documentElement.style.setProperty("--accent-rgb", rgb);
        }
      } catch {
        // Silently fail — show welcome content without banner
      }
      if (!cancelled) setLoaded(true);
    }
    init();
    return () => { cancelled = true; };
  }, []);

  if (!loaded) {
    return (
      <div
        className="flex h-full flex-col items-center justify-center gap-3"
        style={{ background: "var(--sand-020)" }}
        aria-busy="true"
      >
        <div
          className="h-8 w-8 rounded-full border-2 animate-spin"
          style={{ borderColor: "var(--sand-200)", borderTopColor: "var(--sand-600)" }}
          aria-hidden="true"
        />
      </div>
    );
  }

  return (
    <div
      className="chat-shell flex flex-col overflow-hidden"
      style={{ background: "var(--sand-020)" }}
    >
      {branding && (
        <ChatHeader
          hotelName={branding.hotel_name ?? ""}
          hotelLogo={branding.hotel_logo ?? null}
          assistantName={branding.name ?? ""}
          assistantAvatar={branding.assistant_avatar ?? null}
          backgroundImageUrl={branding.background_image_url ?? null}
          entityType={branding.entity_type ?? null}
          role={branding.role ?? null}
          organizationName={branding.organization_name ?? null}
          agentCardName={branding.agent_card_name ?? null}
          collapsed={false}
        />
      )}

      <div
        className="flex flex-1 flex-col items-center justify-center px-8"
        style={{ background: "var(--sand-020)" }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={MOBILE_CHAT_LOGO_URL}
          alt="Mobile Chat"
          style={{ width: 80, height: 80, marginBottom: "1rem" }}
        />
        <p
          className="text-sm text-center"
          style={{
            fontFamily: "var(--font-open-sans), Open Sans, sans-serif",
            color: "var(--sand-800)",
          }}
        >
          Thank you for your interest in{" "}
          <a
            href="https://www.inhotel.io/products/mobile-chat"
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: "var(--accent)", textDecoration: "underline", textUnderlineOffset: "2px" }}
          >
            inHotel&apos;s Mobile Chat
          </a>!
        </p>
      </div>
    </div>
  );
}
