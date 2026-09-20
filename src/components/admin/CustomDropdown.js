"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { VscChevronDown, VscCheck, VscSearch } from "react-icons/vsc";

/**
 * Premium, ultra-clean studio dropdown component.
 * Features:
 * - Robust & secure: strict input sanitization, form-safe (prevents accidental submission), touch-friendly
 * - Full WAI-ARIA keyboard navigation (Arrows, Enter, Space, Escape, Home, End)
 * - Auto-scrolls highlighted item into view
 * - Built-in quick search filter for long option lists (>= 8 items)
 * - Sleek studio aesthetics with glassmorphic popover, refined borders, and zero gimmicks
 */
export default function CustomDropdown({
  value,
  onChange,
  options = [],
  placeholder = "Select...",
  width = "auto",
  size = "md", // "sm" | "md" | "lg"
  variant = "default", // "default" | "status" | "ghost"
  searchable = false, // enable search filter
  disabled = false,
  style = {}
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const containerRef = useRef(null);
  const listRef = useRef(null);
  const searchInputRef = useRef(null);

  // Normalize options safely
  const normalizedOptions = (options || []).map((opt) => {
    if (typeof opt === "string" || typeof opt === "number") {
      return { value: String(opt), label: String(opt) };
    }
    if (opt && typeof opt === "object") {
      return {
        value: opt.value !== undefined ? String(opt.value) : "",
        label: opt.label !== undefined ? String(opt.label) : String(opt.value || "")
      };
    }
    return { value: "", label: "" };
  });

  // Filter options if search is active
  const filteredOptions = normalizedOptions.filter((opt) =>
    opt.label.toLowerCase().includes(searchQuery.toLowerCase().trim())
  );

  const selectedOption = normalizedOptions.find((opt) => opt.value === String(value));

  // Determine if search should be shown (explicitly requested or >= 8 items)
  const showSearch = searchable || normalizedOptions.length >= 8;

  // Status badge styling helper
  const getStatusColor = (val) => {
    switch (val) {
      case "new":
        return { bg: "#ECFDF5", text: "#065F46", border: "#A7F3D0", dot: "#10B981" };
      case "contacted":
        return { bg: "#FFFBEB", text: "#92400E", border: "#FDE68A", dot: "#F59E0B" };
      case "in_discussion":
        return { bg: "#F0F9FF", text: "#0369A1", border: "#BAE6FD", dot: "#0EA5E9" };
      case "closed":
        return { bg: "#EEF2FF", text: "#3730A3", border: "#C7D2FE", dot: "#6366F1" };
      default:
        return { bg: "#F8FAFC", text: "#334155", border: "#CBD5E1", dot: "#64748B" };
    }
  };

  const statusStyle = variant === "status" && selectedOption ? getStatusColor(selectedOption.value) : null;

  // Close dropdown and reset state
  const handleClose = useCallback(() => {
    setIsOpen(false);
    setSearchQuery("");
    setHighlightedIndex(-1);
  }, []);

  // Click outside listener
  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        handleClose();
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("touchstart", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [isOpen, handleClose]);

  // Focus search input when dropdown opens
  useEffect(() => {
    if (isOpen && showSearch && searchInputRef.current) {
      const timer = setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isOpen, showSearch]);

  // Auto-scroll highlighted option into view
  useEffect(() => {
    if (isOpen && highlightedIndex >= 0 && listRef.current) {
      const items = listRef.current.querySelectorAll("[role='option']");
      if (items[highlightedIndex]) {
        items[highlightedIndex].scrollIntoView({ block: "nearest", behavior: "smooth" });
      }
    }
  }, [isOpen, highlightedIndex]);

  // Keyboard navigation handler
  const handleKeyDown = (e) => {
    if (disabled) return;

    if (!isOpen) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        setIsOpen(true);
        const currentIndex = filteredOptions.findIndex((opt) => opt.value === String(value));
        setHighlightedIndex(currentIndex >= 0 ? currentIndex : 0);
      }
      return;
    }

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setHighlightedIndex((prev) => (prev < filteredOptions.length - 1 ? prev + 1 : 0));
        break;
      case "ArrowUp":
        e.preventDefault();
        setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : filteredOptions.length - 1));
        break;
      case "Home":
        e.preventDefault();
        setHighlightedIndex(0);
        break;
      case "End":
        e.preventDefault();
        setHighlightedIndex(filteredOptions.length - 1);
        break;
      case "Enter":
      case " ":
        if (showSearch && e.target === searchInputRef.current && e.key === " ") {
          // Allow typing space in search input
          return;
        }
        e.preventDefault();
        if (highlightedIndex >= 0 && highlightedIndex < filteredOptions.length) {
          const selected = filteredOptions[highlightedIndex];
          if (selected && onChange) {
            onChange(selected.value);
          }
          handleClose();
        }
        break;
      case "Escape":
      case "Tab":
        handleClose();
        break;
      default:
        break;
    }
  };

  const isFullWidth = width === "100%";

  return (
    <div
      ref={containerRef}
      onKeyDown={handleKeyDown}
      style={{
        position: "relative",
        width: isFullWidth ? "100%" : width,
        display: isFullWidth ? "block" : "inline-block",
        ...style
      }}
    >
      {/* Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (!disabled) {
            if (!isOpen) {
              const curIdx = filteredOptions.findIndex((opt) => opt.value === String(value));
              setHighlightedIndex(curIdx >= 0 ? curIdx : 0);
            }
            setIsOpen(!isOpen);
          }
        }}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "10px",
          padding:
            size === "sm"
              ? "7px 12px"
              : size === "lg"
              ? "12px 18px"
              : "9px 14px",
          borderRadius: variant === "status" ? "100px" : "12px",
          background: statusStyle ? statusStyle.bg : "#FFFFFF",
          border: `1.5px solid ${
            statusStyle
              ? statusStyle.border
              : isOpen
              ? "var(--ink)"
              : "rgba(15, 23, 42, 0.12)"
          }`,
          color: statusStyle ? statusStyle.text : "var(--ink)",
          fontFamily: "var(--font-headings)",
          fontWeight: 700,
          fontSize: size === "sm" ? "12px" : "13.5px",
          cursor: disabled ? "not-allowed" : "pointer",
          opacity: disabled ? 0.6 : 1,
          transition: "all 0.18s cubic-bezier(0.16, 1, 0.3, 1)",
          boxShadow: isOpen
            ? "0 0 0 3px rgba(15, 23, 42, 0.08), 0 4px 12px rgba(0,0,0,0.05)"
            : "0 1px 2px rgba(0,0,0,0.04)",
          outline: "none"
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap"
          }}
        >
          {statusStyle && (
            <span
              style={{
                width: "7px",
                height: "7px",
                borderRadius: "50%",
                background: statusStyle.dot,
                flexShrink: 0,
                boxShadow: `0 0 0 2px ${statusStyle.bg}`
              }}
            />
          )}
          <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </div>

        <motion.div
          animate={{ rotate: isOpen ? 180 : 0 }}
          transition={{ duration: 0.2 }}
          style={{
            display: "flex",
            alignItems: "center",
            flexShrink: 0,
            opacity: 0.5,
            color: "currentColor"
          }}
        >
          <VscChevronDown size={size === "sm" ? 13 : 15} />
        </motion.div>
      </button>

      {/* Floating Popover Menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
            style={{
              position: "absolute",
              top: "calc(100% + 6px)",
              left: 0,
              width: isFullWidth ? "100%" : "max-content",
              minWidth: "100%",
              maxWidth: isFullWidth ? "100%" : "340px",
              background: "#FFFFFF",
              borderRadius: "14px",
              border: "1.5px solid rgba(15, 23, 42, 0.1)",
              boxShadow:
                "0 20px 45px -10px rgba(15, 23, 42, 0.18), 0 4px 14px rgba(0,0,0,0.05)",
              padding: "6px",
              zIndex: 1000,
              overflow: "hidden"
            }}
          >
            {/* Quick Search Bar for Large Lists */}
            {showSearch && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "6px 10px",
                  marginBottom: "4px",
                  background: "#F8FAFC",
                  borderRadius: "8px",
                  border: "1px solid #E2E8F0"
                }}
              >
                <VscSearch size={13} style={{ color: "#64748B", flexShrink: 0 }} />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setHighlightedIndex(0);
                  }}
                  placeholder="Type to filter..."
                  style={{
                    width: "100%",
                    background: "transparent",
                    border: "none",
                    outline: "none",
                    fontFamily: "var(--font-body)",
                    fontSize: "12px",
                    color: "var(--ink)"
                  }}
                  onClick={(e) => e.stopPropagation()}
                />
              </div>
            )}

            {/* Scrollable Options Container */}
            <div
              ref={listRef}
              role="listbox"
              style={{
                maxHeight: "240px",
                overflowY: "auto",
                overscrollBehavior: "contain",
                display: "flex",
                flexDirection: "column",
                gap: "2px"
              }}
            >
              {filteredOptions.length === 0 ? (
                <div
                  style={{
                    padding: "12px",
                    textAlign: "center",
                    fontSize: "12px",
                    color: "#94A3B8",
                    fontFamily: "var(--font-body)"
                  }}
                >
                  No matching options found
                </div>
              ) : (
                filteredOptions.map((opt, idx) => {
                  const isSelected = opt.value === String(value);
                  const isHighlighted = idx === highlightedIndex;
                  const optStatus = variant === "status" ? getStatusColor(opt.value) : null;

                  return (
                    <button
                      key={opt.value || idx}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        if (onChange) {
                          onChange(opt.value);
                        }
                        handleClose();
                      }}
                      onMouseEnter={() => setHighlightedIndex(idx)}
                      style={{
                        width: "100%",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "10px",
                        padding: "8px 12px",
                        borderRadius: "8px",
                        background: isSelected
                          ? "rgba(15, 23, 42, 0.06)"
                          : isHighlighted
                          ? "rgba(15, 23, 42, 0.03)"
                          : "transparent",
                        border: "none",
                        color: "var(--ink)",
                        fontFamily: "var(--font-headings)",
                        fontWeight: isSelected ? 800 : 600,
                        fontSize: "13px",
                        cursor: "pointer",
                        textAlign: "left",
                        transition: "background 0.12s ease",
                        outline: "none"
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap"
                        }}
                      >
                        {optStatus && (
                          <span
                            style={{
                              width: "7px",
                              height: "7px",
                              borderRadius: "50%",
                              background: optStatus.dot,
                              flexShrink: 0
                            }}
                          />
                        )}
                        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {opt.label}
                        </span>
                      </div>

                      {isSelected && (
                        <VscCheck
                          size={14}
                          style={{ color: "var(--ink)", flexShrink: 0, strokeWidth: 1 }}
                        />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
