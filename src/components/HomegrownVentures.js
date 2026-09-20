"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { VscArrowRight } from "react-icons/vsc";
import HighlightText from "./HighlightText";
import ScrollCrayonLine from "./ScrollCrayonLine";
import { getCloudinaryUrl } from "@/utils/cloudinary";

export default function HomegrownVentures() {
  const ventures = [
    {
      id: "knduct",
      name: "Knduct",
      category: "Live Ticketing & Nightlife",
      badge: "✦ Prop Platform",
      tagline: "Event Passes, Concerts & City Social Discovery",
      summary: "Modern event ticketing and social discovery infrastructure built in-house to discover, book, and attend live music concerts, club nights, and curated entertainment experiences.",
      stats: [
        { label: "Active Users", value: "25K+" },
        { label: "Sold-Out Shows", value: "42+" },
        { label: "Pass Impressions", value: "1.8M+" }
      ],
      slug: "/portfolio/knduct",
      accent: "var(--yellow)",
      cardBg: "#111114",
      textColor: "#FFFFFF",
      subtextColor: "rgba(255, 255, 255, 0.72)",
      borderColor: "var(--ink)",
      logo: getCloudinaryUrl("/logos/knduct.png"),
      tags: ["Ticketing Engine", "Event Marketing", "Mobile Passes", "3D Visuals"],
      media: {
        poster: getCloudinaryUrl("/projects/knduct/birsingh-concert.png"),
        story: getCloudinaryUrl("/projects/knduct/BIRSINGH916[1].png")
      }
    },
    {
      id: "pigeon",
      name: "Pigeon",
      category: "Hyperlocal Logistics",
      badge: "✦ Prop Platform",
      tagline: "Rapid Dispatch, Merchant App & Fleet Mobility",
      summary: "Last-mile courier logistics and fleet management platform powering same-day merchant deliveries, route tracking, and automated parcel distribution across urban clusters.",
      stats: [
        { label: "Daily Parcels", value: "3.4K+" },
        { label: "Dispatch Hubs", value: "8" },
        { label: "Avg Delivery", value: "32 Mins" }
      ],
      slug: "/portfolio/pigeon",
      accent: "#10B981",
      cardBg: "#062215",
      textColor: "#FFFFFF",
      subtextColor: "rgba(255, 255, 255, 0.72)",
      borderColor: "var(--ink)",
      logo: getCloudinaryUrl("/logos/pigeon.png"),
      tags: ["Fleet Ecosystem", "On-Demand Delivery", "Merchant App", "Live Dispatch"],
      media: {
        poster: getCloudinaryUrl("/projects/pigeon/45/pigeon 4.5 1.png"),
        story: getCloudinaryUrl("/projects/pigeon/916/pigeon 9.16 1.png")
      }
    }
  ];

  return (
    <section 
      className="homegrown-ventures-section" 
      id="homegrown"
      style={{ 
        position: "relative", 
        padding: "120px 5vw 100px",
        background: "var(--paper)",
        overflow: "hidden" 
      }}
    >
      {/* Decorative Crayon background doodles */}
      <div style={{ position: "absolute", top: "40px", right: "2vw", width: "240px", opacity: 0.14, pointerEvents: "none" }}>
        <ScrollCrayonLine
          path="M10 30 C 80 5, 160 55, 230 20"
          viewBox="0 0 240 60"
          height="60px"
          stroke="var(--yellow)"
          strokeWidth={5}
          delay={0.2}
        />
      </div>

      <div style={{ maxWidth: "1400px", margin: "0 auto", position: "relative", zIndex: 2 }}>
        
        {/* Section Header */}
        <div style={{ textAlign: "center", maxWidth: "860px", margin: "0 auto 64px" }}>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.6 }}
            style={{ 
              display: "inline-flex", 
              alignItems: "center", 
              gap: "8px", 
              padding: "6px 18px", 
              borderRadius: "100px", 
              background: "var(--yellow)", 
              border: "2px solid var(--ink)", 
              boxShadow: "2px 2.5px 0 var(--ink)",
              marginBottom: "20px"
            }}
          >
            <span style={{ fontFamily: "var(--font-headings)", fontWeight: 900, fontSize: "11.5px", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--ink)" }}>
              ✦ Proprietary Products & Ecosystems
            </span>
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            style={{ 
              fontFamily: "var(--font-headings)", 
              fontWeight: 900, 
              fontSize: "clamp(34px, 5.2vw, 68px)", 
              lineHeight: 1.05, 
              textTransform: "uppercase", 
              letterSpacing: "-0.02em", 
              color: "var(--ink)",
              margin: "0 0 20px" 
            }}
          >
            Built In-House. <HighlightText delay={0.4}>Owned By YENOH.</HighlightText>
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            style={{ 
              fontSize: "clamp(16px, 1.35vw, 20px)", 
              color: "var(--ink-70)", 
              lineHeight: 1.6, 
              margin: "0 auto",
              fontWeight: 500
            }}
          >
            We don&apos;t just architect digital dominance for client brands—we build, launch, and operate our own proprietary software and commercial platforms from the ground up.
          </motion.p>
        </div>

        {/* 2 Flagship Venture Cards */}
        <div 
          className="homegrown-grid"
          style={{ 
            display: "grid", 
            gridTemplateColumns: "repeat(2, 1fr)", 
            gap: "36px",
            alignItems: "stretch"
          }}
        >
          {ventures.map((venture, idx) => (
            <motion.div
              key={venture.id}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.8, delay: idx * 0.15 }}
              whileHover={{ y: -6 }}
              className="homegrown-card"
              style={{
                background: venture.cardBg,
                color: venture.textColor,
                borderRadius: "28px",
                border: "2.5px solid var(--ink)",
                boxShadow: "6px 8px 0 var(--ink)",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                padding: "44px 38px",
                position: "relative",
                overflow: "hidden"
              }}
            >
              {/* Top Row: Brand Info + Badge */}
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "28px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                    <div style={{
                      width: "58px",
                      height: "58px",
                      borderRadius: "50%",
                      background: "#FFFFFF",
                      border: "2px solid var(--ink)",
                      boxShadow: "2px 2.5px 0 var(--ink)",
                      overflow: "hidden",
                      flexShrink: 0,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center"
                    }}>
                      <img 
                        src={venture.logo} 
                        alt={`${venture.name} Logo`} 
                        style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} 
                      />
                    </div>
                    <div>
                      <span style={{ 
                        fontFamily: "var(--font-headings)", 
                        fontWeight: 800, 
                        fontSize: "11px", 
                        textTransform: "uppercase", 
                        letterSpacing: "0.14em", 
                        color: venture.accent,
                        display: "block",
                        marginBottom: "3px"
                      }}>
                        {venture.category}
                      </span>
                      <h3 style={{ 
                        fontFamily: "var(--font-headings)", 
                        fontWeight: 900, 
                        fontSize: "30px", 
                        textTransform: "uppercase", 
                        letterSpacing: "-0.01em", 
                        margin: 0,
                        color: "#FFFFFF" 
                      }}>
                        {venture.name}
                      </h3>
                    </div>
                  </div>

                  <span style={{
                    padding: "6px 14px",
                    borderRadius: "100px",
                    background: "rgba(255, 255, 255, 0.1)",
                    border: "1px solid rgba(255, 255, 255, 0.2)",
                    fontFamily: "var(--font-headings)",
                    fontWeight: 800,
                    fontSize: "11px",
                    textTransform: "uppercase",
                    letterSpacing: "0.08em",
                    color: "#FFFFFF"
                  }}>
                    {venture.badge}
                  </span>
                </div>

                <p style={{ 
                  fontFamily: "var(--font-headings)", 
                  fontWeight: 700, 
                  fontSize: "17px", 
                  color: venture.accent, 
                  marginBottom: "12px",
                  lineHeight: 1.35
                }}>
                  {venture.tagline}
                </p>

                <p style={{ 
                  color: venture.subtextColor, 
                  fontSize: "14.5px", 
                  lineHeight: 1.6, 
                  marginBottom: "28px" 
                }}>
                  {venture.summary}
                </p>

                {/* Performance Metrics Pills */}
                <div style={{ 
                  display: "grid", 
                  gridTemplateColumns: "repeat(3, 1fr)", 
                  gap: "12px", 
                  marginBottom: "32px",
                  background: "rgba(255, 255, 255, 0.04)",
                  padding: "16px 18px",
                  borderRadius: "18px",
                  border: "1px solid rgba(255, 255, 255, 0.08)"
                }}>
                  {venture.stats.map((st, i) => (
                    <div key={i} style={{ textAlign: "center" }}>
                      <div style={{ 
                        fontFamily: "var(--font-headings)", 
                        fontWeight: 900, 
                        fontSize: "clamp(18px, 1.8vw, 24px)", 
                        color: venture.accent,
                        lineHeight: 1.15
                      }}>
                        {st.value}
                      </div>
                      <div style={{ 
                        fontFamily: "var(--font-headings)", 
                        fontWeight: 700, 
                        fontSize: "10.5px", 
                        textTransform: "uppercase", 
                        color: "rgba(255, 255, 255, 0.65)",
                        letterSpacing: "0.05em",
                        marginTop: "4px"
                      }}>
                        {st.label}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Visual Showcase: 4:5 Poster + 9:16 Story (Rule 6 compliant custom containers) */}
                <div style={{ 
                  display: "flex", 
                  gap: "16px", 
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: "32px" 
                }}>
                  {/* Poster (4:5) */}
                  <div style={{
                    flex: "0 0 54%",
                    aspectRatio: "4/5",
                    borderRadius: "16px",
                    overflow: "hidden",
                    border: "2px solid rgba(255, 255, 255, 0.2)",
                    boxShadow: "0 10px 24px rgba(0,0,0,0.3)",
                    background: "#000000",
                    position: "relative"
                  }}>
                    <img 
                      src={venture.media.poster} 
                      alt={`${venture.name} Campaign Creative`} 
                      style={{
                        position: "absolute",
                        inset: 0,
                        width: "100%",
                        height: "100%",
                        objectFit: "contain",
                        display: "block"
                      }}
                    />
                  </div>

                  {/* Mobile Story (9:16) */}
                  <div style={{
                    flex: "0 0 38%",
                    aspectRatio: "9/16",
                    borderRadius: "16px",
                    overflow: "hidden",
                    border: "2px solid rgba(255, 255, 255, 0.2)",
                    boxShadow: "0 10px 24px rgba(0,0,0,0.3)",
                    background: "#000000",
                    position: "relative"
                  }}>
                    <img 
                      src={venture.media.story} 
                      alt={`${venture.name} Mobile Story Creative`} 
                      style={{
                        position: "absolute",
                        inset: 0,
                        width: "100%",
                        height: "100%",
                        objectFit: "contain",
                        display: "block"
                      }}
                    />
                  </div>
                </div>

                {/* Deliverables Tags */}
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "32px" }}>
                  {venture.tags.map((t, idx) => (
                    <span 
                      key={idx}
                      style={{
                        padding: "5px 12px",
                        borderRadius: "100px",
                        background: "rgba(255, 255, 255, 0.08)",
                        border: "1px solid rgba(255, 255, 255, 0.14)",
                        fontFamily: "var(--font-headings)",
                        fontWeight: 700,
                        fontSize: "11px",
                        textTransform: "uppercase",
                        letterSpacing: "0.06em",
                        color: "rgba(255, 255, 255, 0.85)"
                      }}
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>

              {/* Bottom Action Button */}
              <Link 
                href={venture.slug}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "10px",
                  padding: "16px 28px",
                  borderRadius: "100px",
                  background: "var(--yellow)",
                  color: "var(--ink)",
                  fontFamily: "var(--font-headings)",
                  fontWeight: 900,
                  fontSize: "13.5px",
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  textDecoration: "none",
                  border: "2px solid var(--ink)",
                  boxShadow: "3px 4px 0 var(--ink)",
                  transition: "transform 0.2s ease, box-shadow 0.2s ease",
                  width: "100%"
                }}
              >
                Explore {venture.name} Case Study <VscArrowRight size={18} />
              </Link>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Responsive media overrides for mobile */}
      <style>{`
        @media (max-width: 900px) {
          .homegrown-grid {
            grid-template-columns: 1fr !important;
            gap: 28px !important;
          }
          .homegrown-card {
            padding: 32px 20px !important;
          }
        }
      `}</style>
    </section>
  );
}
