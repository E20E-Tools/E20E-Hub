"use client";

import { createElement, useEffect, type CSSProperties, type ReactNode } from "react";

type Props = {
  character?: string;
  pose?: string;
  className?: string;
  style?: CSSProperties;
  paused?: boolean;
  rotateLabel?: string;
  children: ReactNode;
};

/** Keep the original content available until WebGL has drawn the first frame. */
export function Companion({ character = "Archi", pose, className, style, paused, rotateLabel, children }: Props) {
  useEffect(() => {
    if (customElements.get("ea-companion") || document.querySelector("script[data-ea-cast]")) return;
    const script = document.createElement("script");
    script.src = "/family/robots-3d.js";
    script.async = true;
    script.setAttribute("data-ea-cast", "1");
    script.onerror = () => script.remove();
    document.head.appendChild(script);
  }, []);

  return createElement("ea-companion", {
    character, pose, className, style: { display: "block", ...style },
    paused: paused ? "yes" : undefined,
    rotate: rotateLabel ? "yes" : undefined,
    tabIndex: rotateLabel ? 0 : undefined,
    role: rotateLabel ? "group" : undefined,
    "aria-label": rotateLabel,
    "aria-hidden": rotateLabel ? undefined : "true",
  }, children);
}
