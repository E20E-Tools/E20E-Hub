"use client";

import { createElement, type CSSProperties, type ReactNode } from "react";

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
  return createElement("ea-companion", {
    "data-ea-3d-src": "/family/robots-3d.js",
    character, pose, className, style: { display: "block", ...style },
    paused: paused ? "yes" : undefined,
    rotate: rotateLabel ? "yes" : undefined,
    tabIndex: rotateLabel ? 0 : undefined,
    role: rotateLabel ? "group" : undefined,
    "aria-label": rotateLabel,
    "aria-hidden": rotateLabel ? undefined : "true",
  }, children);
}
