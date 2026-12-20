"use client";

import { useEffect, useState } from "react";

const ROLES = [
  "Video Editor",
  "Graphic Designer",
  "Content Creator",
  "Social Media Manager",
  "Photographer / Videographer",
  "Ads (Meta / Google)",
  "Web Developer",
  "Copywriter",
  "Other",
];
const WORK_TYPES = ["Full-time", "Part-time", "Internship", "Freelance"];
const EXPERIENCE = ["Fresher", "Less than 1 year", "1–3 years", "3+ years"];

const EMPTY = { name: "", email: "", phone: "", city: "", roles: [], workType: "", experience: "", portfolio: "", about: "", website: "" };

// "Join as Creative" handwritten text link + application form.
// The form is sent through the same enquiry pipeline (Google Sheet, emails,
// admin page), marked "Join as Creative" so the team can tell it apart.
export default function JoinCreative({ visible = true }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  // Shareable link: yenoh.in/#join opens the form directly.
  useEffect(() => {
    const check = () => { if (window.location.hash === "#join") openForm(); };
    check();
    window.addEventListener("hashchange", check);
    return () => window.removeEventListener("hashchange", check);
  }, []);

  useEffect(() => {
    if (!open) return;
    document.body.classList.add("modal-open");
    const onKey = (e) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.classList.remove("modal-open");
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function close() {
    setOpen(false);
    if (window.location.hash === "#join") history.replaceState(null, "", window.location.pathname + window.location.search);
  }

  // Opening again after a sent application starts a fresh form.
  function openForm() {
    setDone((wasDone) => { if (wasDone) setForm(EMPTY); return false; });
    setError("");
    setOpen(true);
  }

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const toggleRole = (role) =>
    setForm((f) => ({ ...f, roles: f.roles.includes(role) ? f.roles.filter((r) => r !== role) : [...f.roles, role] }));

  async function submit(e) {
    e.preventDefault();
    if (sending) return;
    setError("");
    if (!form.roles.length) return setError("Pick at least one role.");
    if (!form.workType) return setError("Choose how you want to work with us.");
    setSending(true);
    const message = [
      "JOIN AS CREATIVE — application",
      "Roles: " + form.roles.join(", "),
      "Work type: " + form.workType,
      "Experience: " + (form.experience || "—"),
      "City: " + (form.city.trim() || "—"),
      "Portfolio: " + (form.portfolio.trim() || "—"),
      "",
      form.about.trim(),
    ].join("\n");
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          phone: form.phone,
          company: ("Join as Creative — " + form.roles.join(", ")).slice(0, 160),
          projectTypes: ["Join as Creative", form.workType],
          budget: "",
          message,
          website: form.website,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) setDone(true);
      else setError(data.error || "Couldn't send. Please try again.");
    } catch {
      setError("Network error. Please try again, or email grow@yenoh.in.");
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <div className="join-creative-wrap" style={{ opacity: visible ? 1 : 0, pointerEvents: visible ? "auto" : "none" }}>
        <button type="button" className="join-creative-link" onClick={openForm}>
          Join as Creative →
          <svg className="join-creative-line" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">
            <path d="M3 6 C 30 3, 65 8, 97 4" />
          </svg>
        </button>
      </div>

      {open && (
        <div className="jc-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
          <div className="jc-card" role="dialog" aria-modal="true" aria-labelledby="jc-title">
            <button type="button" className="jc-close" onClick={close} aria-label="Close">×</button>

            {done ? (
              <div className="jc-done">
                <div className="jc-done-icon">✓</div>
                <h2 id="jc-title">Thanks, {form.name.split(" ")[0] || "creative"}!</h2>
                <p>We got your application. If your work fits what we need, we'll message you on WhatsApp or email.</p>
                <button type="button" className="btn-sm" onClick={close}>Close</button>
              </div>
            ) : (
              <form onSubmit={submit} noValidate={false}>
                <p className="jc-kicker">We're hiring creatives</p>
                <h2 id="jc-title">Join as Creative</h2>
                <p className="jc-sub">Editors, designers, creators and marketers — tell us about you and show us your work.</p>

                <input type="text" name="website" value={form.website} onChange={set("website")} tabIndex={-1} autoComplete="off" className="jc-hp" aria-hidden="true" />

                <div className="jc-row">
                  <label>Full name *<input required maxLength={120} value={form.name} onChange={set("name")} autoComplete="name" /></label>
                  <label>Email *<input required type="email" maxLength={254} value={form.email} onChange={set("email")} autoComplete="email" /></label>
                </div>
                <div className="jc-row">
                  <label>WhatsApp number *<input required type="tel" maxLength={40} value={form.phone} onChange={set("phone")} autoComplete="tel" placeholder="+91" /></label>
                  <label>City<input maxLength={60} value={form.city} onChange={set("city")} placeholder="e.g. Amritsar" /></label>
                </div>

                <fieldset className="jc-field">
                  <legend>What do you do? *</legend>
                  <div className="jc-chips">
                    {ROLES.map((r) => (
                      <button type="button" key={r} className={"jc-chip" + (form.roles.includes(r) ? " on" : "")} aria-pressed={form.roles.includes(r)} onClick={() => toggleRole(r)}>{r}</button>
                    ))}
                  </div>
                </fieldset>

                <fieldset className="jc-field">
                  <legend>How do you want to work? *</legend>
                  <div className="jc-chips">
                    {WORK_TYPES.map((w) => (
                      <button type="button" key={w} className={"jc-chip" + (form.workType === w ? " on" : "")} aria-pressed={form.workType === w} onClick={() => setForm((f) => ({ ...f, workType: w }))}>{w}</button>
                    ))}
                  </div>
                </fieldset>

                <div className="jc-row">
                  <label>Experience
                    <select value={form.experience} onChange={set("experience")}>
                      <option value="">Choose</option>
                      {EXPERIENCE.map((x) => <option key={x}>{x}</option>)}
                    </select>
                  </label>
                  <label>Portfolio / Instagram / Drive link<input type="url" maxLength={300} value={form.portfolio} onChange={set("portfolio")} placeholder="https://" /></label>
                </div>

                <label className="jc-full">Tell us about yourself *
                  <textarea required rows={4} maxLength={3000} value={form.about} onChange={set("about")} placeholder="Your skills, tools you use, and why you want to join Yenoh." />
                </label>

                {error && <p className="jc-error" role="alert">{error}</p>}

                <button type="submit" className="btn jc-submit" disabled={sending}>
                  {sending ? "Sending…" : "Send application →"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
