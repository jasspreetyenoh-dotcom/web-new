"use client";

import Link from "next/link";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import { useRef } from "react";

const MotionLink = motion.create(Link);

export default function Dock({ items = [], panelHeight = 68, baseItemSize = 50, magnification = 70 }) {
  const mouseX = useMotionValue(Infinity);
  const reduceMotion = useReducedMotion();

  return (
    <nav aria-label="Main navigation" className="global-dock-outer" style={{
      position: "fixed", bottom: "max(16px, env(safe-area-inset-bottom))",
      left: "50%", transform: "translateX(-50%)", zIndex: 9000, pointerEvents: "auto",
    }}>
      <div
        className="dock-panel"
        onPointerMove={(event) => {
          if (!reduceMotion && event.pointerType === "mouse") mouseX.set(event.clientX);
        }}
        onPointerLeave={() => mouseX.set(Infinity)}
        style={{
          display: "flex", alignItems: "flex-end", gap: "12px",
          height: panelHeight, padding: "10px 16px",
          backgroundColor: "rgba(250, 249, 246, 0.85)", backdropFilter: "blur(12px)",
          border: "2px solid var(--ink)", borderRadius: "24px",
          boxShadow: "0 10px 40px rgba(30, 30, 30, 0.08)",
        }}
      >
        {items.map((item) => (
          <DockIcon key={item.href} {...item} mouseX={mouseX} baseSize={baseItemSize}
            magnification={magnification} reduceMotion={reduceMotion} />
        ))}
      </div>
      <style jsx global>{`
        .global-dock-outer { margin-bottom: 16px; }
        .yenoh-dock-item:focus-visible {
          outline: 2px solid var(--ink);
          outline-offset: 4px;
        }
        .yenoh-dock-item .dock-item-label {
          position: absolute;
          bottom: 130%;
          left: 50%;
          transform: translateX(-50%);
          background-color: var(--ink);
          color: var(--paper);
          padding: 6px 12px;
          border-radius: 8px;
          font-family: var(--font-headings);
          font-weight: 700;
          font-size: 12px;
          white-space: nowrap;
          pointer-events: none;
          opacity: 0;
        }
        .yenoh-dock-item:hover .dock-item-label, .yenoh-dock-item:focus-visible .dock-item-label {
          opacity: 1;
        }
        @media (max-width: 640px), (pointer: coarse) {
          .global-dock-outer { margin-bottom: 0; }
          .global-dock-outer .dock-panel {
            align-items: center !important;
            gap: clamp(4px, 2vw, 9px) !important;
            padding: 6px 8px !important;
            height: 67px !important;
          }
          .yenoh-dock-item {
            width: clamp(43px, 14vw, 50px) !important;
            height: 51px !important;
            border-radius: 12px !important;
            gap: 4px;
            flex-direction: column;
          }
          .yenoh-dock-item .dock-item-label {
            position: static;
            transform: none;
            background: transparent;
            color: var(--ink);
            font-size: 9px;
            line-height: 1;
            padding: 0;
            opacity: 1;
          }
        }
      `}</style>
    </nav>
  );
}

function DockIcon({ mouseX, icon, label, href, isActive, baseSize, magnification, reduceMotion }) {
  const ref = useRef(null);
  const distance = useTransform(mouseX, (val) => {
    const bounds = ref.current?.getBoundingClientRect() ?? { x: 0, width: 0 };
    return val - bounds.x - bounds.width / 2;
  });
  const sizeTransform = useTransform(distance, [-150, 0, 150], [baseSize, magnification, baseSize]);
  const size = useSpring(sizeTransform, { stiffness: 280, damping: 24 });

  return (
    <MotionLink
      ref={ref}
      href={href}
      aria-label={label}
      aria-current={isActive ? "page" : undefined}
      className="yenoh-dock-item"
      style={{
        width: reduceMotion ? baseSize : size, height: reduceMotion ? baseSize : size,
        display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
        borderRadius: "16px", border: "1.5px solid var(--ink)",
        backgroundColor: isActive ? "var(--yellow-soft)" : "var(--paper)",
        color: "var(--ink)", cursor: "pointer", position: "relative",
        boxShadow: "2px 2px 0px var(--ink)", padding: 0, textDecoration: "none",
      }}
      whileHover={reduceMotion ? undefined : {
        y: -6, backgroundColor: "var(--yellow-soft)", boxShadow: "3px 4px 0px var(--ink)",
      }}
      whileTap={reduceMotion ? undefined : { scale: 0.95 }}
    >
      {icon}
      <span className="dock-item-label" aria-hidden="true">{label}</span>
    </MotionLink>
  );
}
