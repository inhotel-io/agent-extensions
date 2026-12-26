"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

interface Props {
  hotelName: string;
  hotelLogo: string | null;
  assistantName: string;
  assistantAvatar: string | null;
  backgroundImageUrl: string | null;
  entityType: string | null;
  role: string | null;
  organizationName: string | null;
  agentCardName: string | null;
  collapsed: boolean;
}

/**
 * Map a screen-relative point (as fraction 0–1) to source-image coordinates,
 * accounting for `object-fit: cover` centering and cropping.
 */
function screenToImageCoords(
  imgW: number, imgH: number,
  containerW: number, containerH: number,
  screenFracX: number, screenFracY: number
): { x: number; y: number } {
  const scale = Math.max(containerW / imgW, containerH / imgH);
  const dispW = imgW * scale;
  const dispH = imgH * scale;
  const offsetX = (dispW - containerW) / 2;
  const offsetY = (dispH - containerH) / 2;
  return {
    x: Math.floor((screenFracX * containerW + offsetX) / scale),
    y: Math.floor((screenFracY * containerH + offsetY) / scale),
  };
}

/**
 * Sample average brightness of a region within an image.
 * Returns 0–255 (0 = black, 255 = white).
 */
function sampleBrightness(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number
): number {
  const data = ctx.getImageData(x, y, w, h).data;
  let sum = 0;
  const step = 4 * 4; // sample every 4th pixel for speed
  let count = 0;
  for (let i = 0; i < data.length; i += step) {
    sum += data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
    count++;
  }
  return count > 0 ? sum / count : 128;
}

function detectBrightness(
  img: HTMLImageElement,
  container: HTMLElement,
  setNameLight: (v: boolean) => void,
  setAvatarLight: (v: boolean) => void,
) {
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const cw = container.offsetWidth;
  const ch = container.offsetHeight;
  if (!iw || !ih || !cw || !ch) return;

  const canvas = document.createElement("canvas");
  canvas.width = iw;
  canvas.height = ih;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  try {
    ctx.drawImage(img, 0, 0);
    const THRESHOLD = 145;

    // Name sits at bottom-left of the displayed area (~0-25% x, ~75-100% y)
    const nameTL = screenToImageCoords(iw, ih, cw, ch, 0, 0.75);
    const nameBR = screenToImageCoords(iw, ih, cw, ch, 0.25, 1);
    const nameW = Math.max(1, nameBR.x - nameTL.x);
    const nameH = Math.max(1, nameBR.y - nameTL.y);
    const nameBrightness = sampleBrightness(ctx, nameTL.x, nameTL.y, nameW, nameH);
    setNameLight(nameBrightness > THRESHOLD);

    // Avatar sits center (~25-75% x, ~15-85% y)
    const avTL = screenToImageCoords(iw, ih, cw, ch, 0.25, 0.15);
    const avBR = screenToImageCoords(iw, ih, cw, ch, 0.75, 0.85);
    const avW = Math.max(1, avBR.x - avTL.x);
    const avH = Math.max(1, avBR.y - avTL.y);
    const avatarBrightness = sampleBrightness(ctx, avTL.x, avTL.y, avW, avH);
    setAvatarLight(avatarBrightness > THRESHOLD);
  } catch {
    // Canvas tainted (CORS) — leave defaults
  }
}

export default function ChatHeader({
  assistantName,
  assistantAvatar,
  backgroundImageUrl,
  entityType,
  role,
  organizationName,
  agentCardName,
  collapsed,
}: Props) {
  const shortName = (agentCardName || assistantName || "").split(/ [–-] /)[0].trim();
  const heroRef = useRef<HTMLDivElement>(null);
  const bgImgRef = useRef<HTMLImageElement | null>(null);
  const [nameLight, setNameLight] = useState(false);
  const [avatarLight, setAvatarLight] = useState(false);

  // Detect brightness using the rendered DOM <img> (same-origin via _next/image)
  useEffect(() => {
    if (!backgroundImageUrl || !heroRef.current) return;
    const container = heroRef.current;
    const img = container.querySelector("img") as HTMLImageElement | null;
    if (!img) return;
    bgImgRef.current = img;

    if (img.complete && img.naturalWidth > 0) {
      detectBrightness(img, container, setNameLight, setAvatarLight);
    } else {
      img.addEventListener("load", () => detectBrightness(img, container, setNameLight, setAvatarLight), { once: true });
    }
  }, [backgroundImageUrl]);

  return (
    <header
      className={`chat-header shrink-0${collapsed ? " chat-header--collapsed" : ""}`}
      aria-label="Hotel assistant"
    >
      {/* ── Hero: collapses to 0 height via grid-template-rows ── */}
      <div className="chat-hero">
        <div ref={heroRef} className="chat-hero-inner">
          {backgroundImageUrl ? (
            <Image
              src={backgroundImageUrl}
              alt=""
              fill
              sizes="100vw"
              className="object-cover"
              placeholder="empty"
              priority
            />
          ) : (
            <div className="chat-hero-fallback" />
          )}

          {/* Display name — bottom-left with blur scrim */}
          <div className={`chat-hero-display-name${nameLight ? " light-name" : ""}`}>
            {assistantName}
          </div>

          {/* Avatar — centered at bottom with circular blur */}
          {assistantAvatar && (
            <div className={`chat-hero-avatar-wrap${avatarLight ? " light-avatar" : ""}`}>
              <Image
                src={assistantAvatar}
                alt={assistantName}
                width={400}
                height={400}
                className="chat-hero-avatar-img"
                placeholder="empty"
                priority
              />
            </div>
          )}
        </div>
      </div>

      {/* ── Title bar: always centered ── */}
      <div className="chat-title-bar">
        <div className="chat-title-text">
          {entityType === "assistant" ? (
            <>
              <p className="chat-title-role">{role}</p>
              <p className="chat-title-org">{organizationName}</p>
            </>
          ) : (
            <>
              <p className="chat-title-role">{shortName}</p>
              {role && <p className="chat-title-org">{role}</p>}
            </>
          )}
        </div>
      </div>
    </header>
  );
}
