"use client";

import { useEffect, useRef, useState } from "react";
import Matter from "matter-js";

const DEFAULT_ITEMS = [
  { 
    text: "Immigration", 
    bg: "var(--yellow)", 
    color: "var(--ink)", 
    radius: "100px", 
    chamfer: 26,
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
      </svg>
    )
  },
  { 
    text: "Education", 
    bg: "#2A2A2A", 
    color: "var(--yellow)", 
    radius: "20px", 
    chamfer: 18,
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>
      </svg>
    )
  },
  { 
    text: "Restaurants & Cafés", 
    bg: "#FF4B4B", 
    color: "#ffffff", 
    radius: "34px 8px 34px 8px", 
    chamfer: 14,
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 8h1a4 4 0 0 1 0 8h-1"/><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/><line x1="6" y1="1" x2="6" y2="4"/><line x1="10" y1="1" x2="10" y2="4"/><line x1="14" y1="1" x2="14" y2="4"/>
      </svg>
    )
  },
  { 
    text: "Political Communication", 
    bg: "var(--paper)", 
    color: "var(--ink)", 
    border: "2px solid var(--ink)", 
    radius: "32px 32px 6px 32px", 
    chamfer: 18,
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
      </svg>
    )
  },
  { 
    text: "Software & SaaS", 
    bg: "#2A2A2A", 
    color: "var(--yellow)", 
    radius: "100px", 
    chamfer: 26,
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>
      </svg>
    )
  },
  { 
    text: "Media & Content", 
    bg: "var(--yellow)", 
    color: "var(--ink)", 
    radius: "8px 34px 8px 34px", 
    chamfer: 14,
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="5 3 19 12 5 21 5 3"/>
      </svg>
    )
  },
  { 
    text: "Personal Brands", 
    bg: "var(--paper)", 
    color: "var(--ink)", 
    border: "2px solid var(--ink)", 
    radius: "22px", 
    chamfer: 18,
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
      </svg>
    )
  },
  { 
    text: "Local Businesses", 
    bg: "#FF4B4B", 
    color: "#ffffff", 
    radius: "32px 32px 6px 32px", 
    chamfer: 18,
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>
      </svg>
    )
  },
  { 
    text: "Professional Services", 
    bg: "#2A2A2A", 
    color: "var(--yellow)", 
    radius: "100px", 
    chamfer: 26,
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
      </svg>
    )
  },
  { 
    text: "Retail & Hospitality", 
    bg: "var(--yellow)", 
    color: "var(--ink)", 
    radius: "34px 8px 34px 8px", 
    chamfer: 14,
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/>
      </svg>
    )
  }
];

export default function WaterGravityPills({ items = DEFAULT_ITEMS, height = 480 }) {
  const containerRef = useRef(null);
  const pillRefs = useRef([]);
  const [positions, setPositions] = useState([]);
  const [isReady, setIsReady] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    const width = container.clientWidth || 360;
    const containerHeight = container.clientHeight || height || 480;
    // 1. Create Engine & World with gentle water fluid gravity
    const { Engine, World, Bodies, Mouse, MouseConstraint, Events, Body } = Matter;
    const engine = Engine.create();

    // Gentle fluid water gravity force
    engine.gravity.x = 0;
    engine.gravity.y = 0.28;

    engine.positionIterations = 10;
    engine.velocityIterations = 10;

    const isMobile = width < 640;
    const bottomNavPadding = isMobile ? 8 : 85;

    // 2. Boundaries (with mobile floor clearance)
    const wallOptions = { isStatic: true, friction: 0.8, restitution: 0.35 };
    const wallThickness = 60;

    const ground = Bodies.rectangle(
      width / 2,
      containerHeight - bottomNavPadding + wallThickness / 2,
      width * 2,
      wallThickness,
      wallOptions
    );
    const leftWall = Bodies.rectangle(
      -wallThickness / 2 + 2,
      containerHeight / 2,
      wallThickness,
      containerHeight * 2,
      wallOptions
    );
    const rightWall = Bodies.rectangle(
      width + wallThickness / 2 - 2,
      containerHeight / 2,
      wallThickness,
      containerHeight * 2,
      wallOptions
    );
    const ceiling = Bodies.rectangle(
      width / 2,
      -wallThickness / 2 + 2,
      width * 2,
      wallThickness,
      wallOptions
    );

    World.add(engine.world, [ground, leftWall, rightWall, ceiling]);

    // 3. Create bodies with shape chamfers and initial staggered placement
    const bodies = [];
    const initialPos = [];

    const cols = isMobile ? 2 : 3;

    pillRefs.current.forEach((el, i) => {
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const pWidth = Math.max(rect.width, isMobile ? 60 : 110);
      const pHeight = Math.max(rect.height, isMobile ? 28 : 56);

      const itemConfig = items[i] || {};
      const chamferRadius = itemConfig.chamfer || Math.min(pHeight / 2, 18);

      const col = i % cols;
      const row = Math.floor(i / cols);
      const colWidth = width / (cols + 1);
      const startX = colWidth * (col + 1) + (Math.random() * 20 - 10);
      const startY = 40 + row * 60;

      const body = Bodies.rectangle(startX, startY, pWidth, pHeight, {
        chamfer: { radius: chamferRadius },
        restitution: 0.45,   // Soft elastic fluid rebound
        friction: 0.45,      // Smooth aquatic stacking capability
        frictionAir: 0.038,  // Viscous water resistance
        density: 0.001,      // Buoyant density
        slop: 0.05,
        inertia: Infinity,   // LOCK ROTATION strictly upright
        inverseInertia: 0,
        angle: 0
      });

      body.pillIndex = i;
      body.pillDimensions = { width: pWidth, height: pHeight };
      bodies.push(body);
      initialPos.push({ x: startX - pWidth / 2, y: startY - pHeight / 2, angle: 0 });
    });

    World.add(engine.world, bodies);
    setPositions(initialPos);
    setIsReady(true);

    // 4. Mouse Constraint for fluid, rubbery aquatic interactive dragging
    const mouse = Mouse.create(container);
    const mouseConstraint = MouseConstraint.create(engine, {
      mouse: mouse,
      constraint: {
        stiffness: 0.15, // Rubbery fluid drag constraint
        damping: 0.1,
        render: { visible: false }
      }
    });

    World.add(engine.world, mouseConstraint);

    Events.on(mouseConstraint, "startdrag", (evt) => {
      setIsDragging(evt.body ? evt.body.pillIndex : true);
    });

    Events.on(mouseConstraint, "enddrag", (evt) => {
      setIsDragging(false);
      if (evt.body) {
        Body.setAngularVelocity(evt.body, 0);
      }
    });

    // 5. Water Buoyancy simulation loop with strict 100% upright angle & boundaries
    let frameId;
    let time = 0;

    Events.on(engine, "beforeUpdate", () => {
      time += 0.02;
      bodies.forEach((b, idx) => {
        // Enforce 100% Upright angle strictly
        Body.setAngle(b, 0);
        Body.setAngularVelocity(b, 0);

        // Water wave buoyant force effect when not being dragged
        if (!mouseConstraint.body || mouseConstraint.body !== b) {
          const waveX = Math.sin(time + idx * 0.7) * 0.00007 * b.mass;
          const waveY = Math.cos(time * 0.8 + idx * 0.5) * 0.00004 * b.mass;
          Body.applyForce(b, b.position, { x: waveX, y: waveY });
        }

        // Strict Boundary Enforcement inside container
        const minX = b.pillDimensions.width / 2 + 8;
        const maxX = width - b.pillDimensions.width / 2 - 8;
        const minY = b.pillDimensions.height / 2 + 8;
        const maxY = containerHeight - bottomNavPadding - b.pillDimensions.height / 2;

        let posX = b.position.x;
        let posY = b.position.y;

        if (posX < minX) posX = minX;
        if (posX > maxX) posX = maxX;
        if (posY < minY) posY = minY;
        if (posY > maxY) posY = maxY;

        if (posX !== b.position.x || posY !== b.position.y) {
          Body.setPosition(b, { x: posX, y: posY });
          if (posY === maxY && b.velocity.y > 0) {
            Body.setVelocity(b, { x: b.velocity.x * 0.8, y: 0 });
          }
        }
      });
    });

    // 6. Sub-stepping animation loop for fluid smoothness
    const updateLoop = () => {
      Engine.update(engine, 1000 / 60 / 2);
      Engine.update(engine, 1000 / 60 / 2);

      const nextPositions = bodies.map((b) => ({
        x: b.position.x - b.pillDimensions.width / 2,
        y: b.position.y - b.pillDimensions.height / 2,
        angle: 0
      }));
      setPositions(nextPositions);

      frameId = requestAnimationFrame(updateLoop);
    };

    frameId = requestAnimationFrame(updateLoop);

    return () => {
      cancelAnimationFrame(frameId);
      Events.off(engine);
      Events.off(mouseConstraint);
      World.clear(engine.world, false);
      Engine.clear(engine);
    };
  }, [items, height]);

  return (
    <div
      ref={containerRef}
      className="water-pills-container"
      style={{
        position: "relative",
        width: "100%",
        overflow: "hidden",
        borderRadius: "28px",
        background: "linear-gradient(180deg, rgba(246, 192, 0, 0.04) 0%, rgba(20,20,20,0.06) 100%)",
        border: "2px dashed var(--ink-20, rgba(0,0,0,0.15))",
        userSelect: "none",
        touchAction: "none"
      }}
    >
      <style jsx>{`
        .water-pills-container {
          height: ${height}px;
        }
        .industry-pill {
          padding: 18px 30px;
          font-size: 13px;
          transition: transform 0.15s ease, box-shadow 0.15s ease;
        }
        .industry-pill:hover {
          box-shadow: 0 14px 28px -4px rgba(0,0,0,0.2) !important;
        }
        .industry-pill.active-drag {
          box-shadow: 0 20px 40px -4px rgba(0,0,0,0.28) !important;
          z-index: 20 !important;
        }
        .industry-pill-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1), filter 0.25s ease;
          transform-origin: center;
        }
        .industry-pill:hover .industry-pill-icon {
          transform: scale(1.3) rotate(-8deg);
          filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.22));
        }
        .industry-pill.active-drag .industry-pill-icon {
          transform: scale(1.38) rotate(10deg);
          filter: drop-shadow(0 3px 8px rgba(0, 0, 0, 0.3));
        }
        @media (min-width: 1024px) {
          .water-pills-container {
            height: 480px !important;
          }
          .industry-pill {
            padding: 20px 34px !important;
            font-size: 13px !important;
            gap: 12px !important;
          }
        }
        @media (max-width: 640px) {
          .water-pills-container {
            height: 520px !important;
          }
          .industry-pill {
            padding: 8px 14px !important;
            font-size: 10px !important;
            gap: 6px !important;
          }
          .industry-pill-icon svg {
            width: 12px !important;
            height: 12px !important;
          }
        }
      `}</style>

      {/* Visual background grid pattern */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: "radial-gradient(var(--ink) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
          opacity: 0.05,
          pointerEvents: "none"
        }}
      />

      {/* HTML Pills synced to Matter.js bodies */}
      {items.map((item, i) => {
        const pos = positions[i];
        const hasPos = isReady && pos;
        const text = typeof item === "string" ? item : item.text;
        const bg = typeof item === "string" ? "var(--yellow)" : (item.bg || "var(--yellow)");
        const color = typeof item === "string" ? "var(--ink)" : (item.color || "var(--ink)");
        const border = typeof item === "object" && item.border ? item.border : "none";
        const borderRadius = typeof item === "object" && item.radius ? item.radius : "100px";
        const icon = typeof item === "object" && item.icon ? item.icon : null;
        const isItemBeingDragged = isDragging === i;

        return (
          <div
            key={i}
            ref={(el) => (pillRefs.current[i] = el)}
            className={`industry-pill ${isItemBeingDragged ? "active-drag" : ""}`}
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              display: "inline-flex",
              alignItems: "center",
              gap: "10px",
              background: bg,
              color: color,
              border: border,
              borderRadius: borderRadius,
              fontFamily: "var(--font-headings)",
              fontWeight: 800,
              textTransform: "uppercase",
              letterSpacing: "0.04em",
              boxShadow: isItemBeingDragged
                ? "0 20px 40px -4px rgba(0,0,0,0.28)"
                : "0 10px 24px -4px rgba(0,0,0,0.14)",
              cursor: isItemBeingDragged ? "grabbing" : "grab",
              whiteSpace: "nowrap",
              willChange: "transform",
              zIndex: isItemBeingDragged ? 20 : 1,
              transform: hasPos
                ? `translate3d(${pos.x}px, ${pos.y}px, 0px) scale(${isItemBeingDragged ? 1.05 : 1})`
                : "translate3d(-999px, -999px, 0px)",
              opacity: hasPos ? 1 : 0,
              transition: isReady ? "box-shadow 0.15s ease, z-index 0.15s ease" : "opacity 0.3s ease"
            }}
          >
            {icon && <span className="industry-pill-icon">{icon}</span>}
            {text}
          </div>
        );
      })}
    </div>
  );
}
