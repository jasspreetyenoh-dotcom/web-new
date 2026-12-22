"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { isCreativeApplication } from "@/utils/enquirySubmission.mjs";
import { 
  VscLock, 
  VscSearch, 
  VscMail, 
  VscTrash, 
  VscEdit, 
  VscAdd, 
  VscCheck, 
  VscClose, 
  VscSignOut,
  VscArrowRight,
  VscCloudDownload,
  VscCopy,
  VscGlobe
} from "react-icons/vsc";
import CustomDropdown from "@/components/admin/CustomDropdown";

const INQUIRY_STATUS_OPTIONS = [
  { value: "new", label: "New Lead" },
  { value: "contacted", label: "Contacted" },
  { value: "in_discussion", label: "In Discussion" },
  { value: "closed", label: "Closed / Won" }
];

const INQUIRY_FILTER_OPTIONS = [
  { value: "all", label: "All Statuses" },
  { value: "new", label: "New Leads" },
  { value: "contacted", label: "Contacted" },
  { value: "in_discussion", label: "In Discussion" },
  { value: "closed", label: "Closed / Won" }
];

const PROJECT_TYPE_OPTIONS = [
  { value: "all", label: "All Projects" },
  { value: "client", label: "Client Work Only" },
  { value: "homegrown", label: "Homegrown Ventures" }
];

const CATEGORY_OPTIONS = [
  { value: "Brand Identity", label: "Brand Identity & Strategy" },
  { value: "Graphics Designing", label: "Graphics Designing & Creatives" },
  { value: "Web Application", label: "Web Application & Software" },
  { value: "Website Development", label: "Website Development" },
  { value: "Homegrown Venture", label: "Homegrown Venture" },
  { value: "Campaign & Content", label: "Campaign & Content" },
  { value: "Performance Marketing", label: "Performance Marketing" }
];

const SERVICE_CATEGORY_OPTIONS = [
  { value: "Digital Engineering", label: "Digital Engineering" },
  { value: "Branding", label: "Branding & Identity" },
  { value: "Marketing", label: "Marketing & Growth" },
  { value: "Performance", label: "Performance & Ads" },
  { value: "Content", label: "Content & Video" }
];

export default function AdminPage() {
  const [authenticated, setAuthenticated] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [passcode, setPasscode] = useState("");
  const [authError, setAuthError] = useState("");
  const [activeTab, setActiveTab] = useState("inquiries"); // "inquiries" | "projects" | "services"

  // Inquiries State
  const [inquiries, setInquiries] = useState([]);
  const [inquirySearch, setInquirySearch] = useState("");
  const [inquiryStatusFilter, setInquiryStatusFilter] = useState("all");
  const [selectedInquiry, setSelectedInquiry] = useState(null);
  const [loadingInquiries, setLoadingInquiries] = useState(false);
  const [inquiriesWarning, setInquiriesWarning] = useState("");

  // Projects State
  const [projects, setProjects] = useState([]);
  const [projectSearch, setProjectSearch] = useState("");
  const [projectTypeFilter, setProjectTypeFilter] = useState("all");
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [projectForm, setProjectForm] = useState({
    name: "",
    category: "Brand Identity",
    industry: "General",
    summary: "",
    services: "",
    color: "#F6C000",
    logo: "",
    isHomegrown: false,
    metric1Val: "",
    metric1Label: "",
    metric2Val: "",
    metric2Label: ""
  });

  // Services State
  const [services, setServices] = useState([]);
  const [newServiceName, setNewServiceName] = useState("");
  const [newServiceCategory, setNewServiceCategory] = useState("Digital Engineering");

  // Notifications Toast
  const [toastMessage, setToastMessage] = useState("");

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 3000);
  };

  const copyToClipboard = (text, label) => {
    navigator.clipboard.writeText(text);
    showToast(`Copied ${label} to clipboard.`);
  };

  // 1. Verify Authentication on Mount
  useEffect(() => {
    async function checkAuth() {
      try {
        const res = await fetch("/api/admin/auth");
        const data = await res.json();
        if (data.authenticated) {
          setAuthenticated(true);
        }
      } catch (err) {
        console.error("Auth check error:", err);
      } finally {
        setCheckingAuth(false);
      }
    }
    checkAuth();
  }, []);

  // 2. Fetch Data When Authenticated
  useEffect(() => {
    if (authenticated) {
      fetchInquiries();
      fetchProjects();
      fetchServices();
    }
  }, [authenticated]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError("");
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode })
      });
      const data = await res.json();
      if (data.success) {
        setAuthenticated(true);
        showToast("Authenticated. Welcome to Studio Admin.");
      } else {
        setAuthError(data.error || "Incorrect studio passcode.");
      }
    } catch (err) {
      setAuthError("Network error. Please try again.");
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/admin/auth", { method: "DELETE" });
      setAuthenticated(false);
      setPasscode("");
      showToast("Logged out successfully.");
    } catch (err) {
      console.error(err);
    }
  };

  // Inquiries Handlers
  const fetchInquiries = async () => {
    setLoadingInquiries(true);
    setInquiriesWarning("");
    try {
      const res = await fetch("/api/inquiries");
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error();
      setInquiries(data.inquiries);
      if (data.partial) setInquiriesWarning("One enquiry store is unavailable. This list may be incomplete. Refresh to try again.");
    } catch {
      setInquiries([]);
      setInquiriesWarning("Could not load enquiries. Refresh to try again.");
    } finally {
      setLoadingInquiries(false);
    }
  };

  const updateInquiryStatus = async (id, status) => {
    try {
      const res = await fetch("/api/inquiries", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status })
      });
      const data = await res.json();
      if (data.success) {
        setInquiries(prev => prev.map(inq => inq.id === id ? { ...inq, status } : inq));
        if (selectedInquiry?.id === id) {
          setSelectedInquiry(prev => ({ ...prev, status }));
        }
        showToast(`Status updated to ${status.replace("_", " ")}.`);
      } else { showToast("Failed to update status."); }
    } catch (err) {
      showToast("Failed to update status.");
    }
  };

  const deleteInquiry = async (id) => {
    if (!confirm("Are you sure you want to delete this client inquiry?")) return;
    try {
      const res = await fetch(`/api/inquiries?id=${id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        setInquiries(prev => prev.filter(inq => inq.id !== id));
        if (selectedInquiry?.id === id) setSelectedInquiry(null);
        showToast("Inquiry deleted.");
      } else { showToast("Failed to delete inquiry. Refresh to check the list."); }
    } catch (err) {
      showToast("Failed to delete inquiry.");
    }
  };

  const exportInquiriesCSV = () => {
    if (inquiries.length === 0) {
      alert("No inquiries to export.");
      return;
    }
    const headers = ["ID", "Date", "Name", "Email", "Phone", "Company", "Project Types", "Budget", "Message", "Status"];
    const rows = inquiries.map(inq => [
      inq.id,
      new Date(inq.createdAt).toLocaleString(),
      `"${(inq.name || "").replace(/"/g, '""')}"`,
      `"${inq.email || ""}"`,
      `"${inq.phone || ""}"`,
      `"${(inq.company || "").replace(/"/g, '""')}"`,
      `"${(inq.projectTypes || []).join(", ")}"`,
      `"${inq.budget || ""}"`,
      `"${(inq.message || "").replace(/"/g, '""')}"`,
      inq.status || "new"
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `yenoh_inquiries_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast("CSV export downloaded.");
  };

  // Projects Handlers
  const fetchProjects = async () => {
    setLoadingProjects(true);
    try {
      const res = await fetch("/api/projects");
      const data = await res.json();
      if (data.success) setProjects(data.projects);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingProjects(false);
    }
  };

  const openAddProjectModal = () => {
    setEditingProject(null);
    setProjectForm({
      name: "",
      category: "Brand Identity",
      industry: "General",
      summary: "",
      services: "Brand Identity, UI/UX Design, Strategy",
      color: "#F6C000",
      logo: "",
      isHomegrown: false,
      metric1Val: "",
      metric1Label: "",
      metric2Val: "",
      metric2Label: ""
    });
    setIsProjectModalOpen(true);
  };

  const openEditProjectModal = (proj) => {
    setEditingProject(proj);
    setProjectForm({
      name: proj.name || "",
      category: proj.category || "Brand Identity",
      industry: proj.industry || "General",
      summary: proj.summary || "",
      services: Array.isArray(proj.services) ? proj.services.join(", ") : (proj.services || ""),
      color: proj.color || "#F6C000",
      logo: proj.logo || "",
      isHomegrown: Boolean(proj.isHomegrown),
      metric1Val: proj.results?.[0]?.metric || "",
      metric1Label: proj.results?.[0]?.label || "",
      metric2Val: proj.results?.[1]?.metric || "",
      metric2Label: proj.results?.[1]?.label || ""
    });
    setIsProjectModalOpen(true);
  };

  const handleSaveProject = async (e) => {
    e.preventDefault();
    if (!projectForm.name.trim()) {
      alert("Project name is required.");
      return;
    }

    const payload = {
      id: editingProject?.id,
      name: projectForm.name,
      category: projectForm.category,
      industry: projectForm.industry,
      summary: projectForm.summary,
      services: projectForm.services.split(",").map(s => s.trim()).filter(Boolean),
      color: projectForm.color,
      logo: projectForm.logo,
      isHomegrown: projectForm.isHomegrown,
      results: [
        projectForm.metric1Val ? { metric: projectForm.metric1Val, label: projectForm.metric1Label || "Metric" } : null,
        projectForm.metric2Val ? { metric: projectForm.metric2Val, label: projectForm.metric2Label || "Metric" } : null
      ].filter(Boolean)
    };

    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) {
        setIsProjectModalOpen(false);
        fetchProjects();
        showToast(editingProject ? "Project updated successfully." : "Project published successfully.");
      } else {
        alert(data.error || "Failed to save project.");
      }
    } catch (err) {
      alert("Failed to save project.");
    }
  };

  const deleteProject = async (id) => {
    if (!confirm("Are you sure you want to remove this project?")) return;
    try {
      const res = await fetch(`/api/projects?id=${id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        setProjects(prev => prev.filter(p => p.id !== id));
        showToast("Project removed.");
      } else {
        alert(data.error || "Failed to delete project.");
      }
    } catch (err) {
      alert("Failed to delete project.");
    }
  };

  // Services Handlers
  const fetchServices = async () => {
    try {
      const res = await fetch("/api/services");
      const data = await res.json();
      if (data.success) setServices(data.services);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddService = async (e) => {
    e.preventDefault();
    if (!newServiceName.trim()) return;
    try {
      const res = await fetch("/api/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newServiceName,
          category: newServiceCategory,
          active: true
        })
      });
      const data = await res.json();
      if (data.success) {
        setNewServiceName("");
        fetchServices();
        showToast("Service added successfully.");
      }
    } catch (err) {
      showToast("Failed to add service.");
    }
  };

  const deleteService = async (id) => {
    if (!confirm("Remove this service offering?")) return;
    try {
      const res = await fetch(`/api/services?id=${id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        setServices(prev => prev.filter(s => s.id !== id));
        showToast("Service removed.");
      }
    } catch (err) {
      showToast("Failed to delete service.");
    }
  };

  // Filtered Inquiries
  const filteredInquiries = inquiries.filter(inq => {
    const search = inquirySearch.trim().toLowerCase();
    const applicationLabel = isCreativeApplication(inq) ? "creative application" : "";
    const matchesSearch = [inq.name, inq.email, inq.company, inq.phone, applicationLabel,
      ...(Array.isArray(inq.projectTypes) ? inq.projectTypes : []),
    ].some(value => String(value || "").toLowerCase().includes(search));
    const matchesStatus = inquiryStatusFilter === "all" ? true : inq.status === inquiryStatusFilter;
    return matchesSearch && matchesStatus;
  });

  // Filtered Projects
  const filteredProjects = projects.filter(proj => {
    const matchesSearch = (proj.name || "").toLowerCase().includes(projectSearch.toLowerCase()) ||
                          (proj.industry || "").toLowerCase().includes(projectSearch.toLowerCase()) ||
                          (proj.category || "").toLowerCase().includes(projectSearch.toLowerCase());
    const matchesType = projectTypeFilter === "all" ? true :
                        projectTypeFilter === "homegrown" ? Boolean(proj.isHomegrown) :
                        !Boolean(proj.isHomegrown);
    return matchesSearch && matchesType;
  });

  // Analytics Metrics
  const newCount = inquiries.filter(i => i.status === "new").length;
  const contactedCount = inquiries.filter(i => i.status === "contacted").length;
  const discussionCount = inquiries.filter(i => i.status === "in_discussion").length;
  const closedCount = inquiries.filter(i => i.status === "closed").length;

  if (checkingAuth) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#F8FAFC" }}>
        <p style={{ fontFamily: "var(--font-headings)", fontWeight: 800, fontSize: "15px", letterSpacing: "0.08em", color: "#64748B" }}>
          VERIFYING STUDIO ACCESS...
        </p>
      </div>
    );
  }

  // ── REFINED PASSCODE LOGIN SCREEN ──
  if (!authenticated) {
    return (
      <div style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "radial-gradient(circle at 50% 20%, #F1F5F9 0%, #E2E8F0 100%)",
        padding: "24px"
      }}>
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          style={{
            maxWidth: "420px",
            width: "100%",
            background: "#FFFFFF",
            borderRadius: "24px",
            border: "1px solid rgba(15, 23, 42, 0.12)",
            boxShadow: "0 20px 48px rgba(15, 23, 42, 0.08), 0 4px 12px rgba(0,0,0,0.02)",
            padding: "40px 32px",
            textAlign: "center"
          }}
        >
          <div style={{
            width: "56px",
            height: "56px",
            borderRadius: "16px",
            background: "#0F172A",
            color: "var(--yellow)",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "22px",
            marginBottom: "20px",
            boxShadow: "0 8px 20px rgba(15, 23, 42, 0.15)"
          }}>
            <VscLock />
          </div>

          <span style={{
            fontFamily: "var(--font-headings)",
            fontWeight: 800,
            fontSize: "11px",
            textTransform: "uppercase",
            letterSpacing: "0.14em",
            color: "#64748B",
            display: "block",
            marginBottom: "6px"
          }}>
            Security Checkpoint
          </span>

          <h1 style={{
            fontFamily: "var(--font-headings)",
            fontWeight: 900,
            fontSize: "24px",
            textTransform: "uppercase",
            color: "var(--ink)",
            margin: "0 0 10px",
            letterSpacing: "-0.01em"
          }}>
            Studio Admin Portal
          </h1>

          <p style={{
            fontSize: "14px",
            color: "#64748B",
            lineHeight: 1.5,
            margin: "0 0 28px"
          }}>
            Enter your authorized studio passcode to access inquiries, client records, and service configurations.
          </p>

          {authError && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              style={{
                padding: "10px 14px",
                borderRadius: "12px",
                background: "#FEF2F2",
                border: "1px solid #FECACA",
                color: "#DC2626",
                fontFamily: "var(--font-headings)",
                fontWeight: 700,
                fontSize: "12.5px",
                marginBottom: "20px"
              }}
            >
              ⚠️ {authError}
            </motion.div>
          )}

          <form onSubmit={handleLogin}>
            <input
              type="password"
              placeholder="Enter passcode"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              required
              autoFocus
              style={{
                width: "100%",
                padding: "13px 18px",
                borderRadius: "12px",
                border: "1.5px solid rgba(15, 23, 42, 0.18)",
                background: "#F8FAFC",
                fontFamily: "var(--font-body)",
                fontSize: "15px",
                marginBottom: "16px",
                outline: "none",
                textAlign: "center",
                transition: "all 0.2s ease"
              }}
              onFocus={(e) => { e.target.style.borderColor = "#0F172A"; e.target.style.background = "#FFFFFF"; }}
              onBlur={(e) => { e.target.style.borderColor = "rgba(15, 23, 42, 0.18)"; e.target.style.background = "#F8FAFC"; }}
            />

            <button
              type="submit"
              style={{
                width: "100%",
                padding: "13px 24px",
                borderRadius: "12px",
                background: "#0F172A",
                color: "#FFFFFF",
                border: "none",
                fontFamily: "var(--font-headings)",
                fontWeight: 800,
                fontSize: "13.5px",
                textTransform: "uppercase",
                letterSpacing: "0.05em",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                transition: "all 0.2s ease",
                boxShadow: "0 4px 12px rgba(15, 23, 42, 0.2)"
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = "#1E293B"}
              onMouseLeave={(e) => e.currentTarget.style.background = "#0F172A"}
            >
              Sign In to Dashboard <VscArrowRight size={16} />
            </button>
          </form>

          <div style={{ marginTop: "24px" }}>
            <Link href="/" style={{ fontSize: "12.5px", color: "#64748B", textDecoration: "none", fontWeight: 700, fontFamily: "var(--font-headings)" }}>
              ← Return to Main Website
            </Link>
          </div>
        </motion.div>
      </div>
    );
  }

  // ── REFINED DASHBOARD SHELL ──
  return (
    <div style={{ minHeight: "100vh", background: "#F8FAFC", color: "var(--ink)", paddingBottom: "100px" }}>
      
      {/* Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            style={{
              position: "fixed",
              top: "20px",
              right: "24px",
              zIndex: 99999,
              padding: "12px 20px",
              borderRadius: "100px",
              background: "#0F172A",
              color: "#FFFFFF",
              fontFamily: "var(--font-headings)",
              fontWeight: 800,
              fontSize: "12.5px",
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              boxShadow: "0 12px 30px rgba(15, 23, 42, 0.25)",
              display: "flex",
              alignItems: "center",
              gap: "8px"
            }}
          >
            <VscCheck size={16} style={{ color: "var(--yellow)" }} /> {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Studio Navbar */}
      <header style={{
        background: "#FFFFFF",
        borderBottom: "1px solid #E2E8F0",
        padding: "14px 4vw",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        position: "sticky",
        top: 0,
        zIndex: 100,
        backdropFilter: "blur(12px)"
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
          <div style={{
            width: "34px",
            height: "34px",
            borderRadius: "10px",
            background: "#0F172A",
            color: "var(--yellow)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: "var(--font-headings)",
            fontWeight: 900,
            fontSize: "15px"
          }}>
            Y
          </div>
          <div>
            <h1 style={{ fontFamily: "var(--font-headings)", fontWeight: 900, fontSize: "16px", textTransform: "uppercase", margin: 0, letterSpacing: "-0.01em" }}>
              YENOH Studio Dashboard
            </h1>
            <span style={{ fontSize: "11px", color: "#64748B", fontWeight: 700, fontFamily: "var(--font-headings)", textTransform: "uppercase" }}>
              Client Pipeline &amp; Growth Hub
            </span>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <Link
            href="/"
            target="_blank"
            style={{
              padding: "7px 14px",
              borderRadius: "100px",
              background: "#F1F5F9",
              border: "1px solid #E2E8F0",
              color: "#334155",
              textDecoration: "none",
              fontFamily: "var(--font-headings)",
              fontWeight: 800,
              fontSize: "12px",
              display: "flex",
              alignItems: "center",
              gap: "6px"
            }}
          >
            <VscGlobe size={14} /> Website ↗
          </Link>

          <button
            onClick={handleLogout}
            style={{
              padding: "7px 14px",
              borderRadius: "100px",
              background: "#FFFFFF",
              border: "1px solid #E2E8F0",
              color: "#64748B",
              cursor: "pointer",
              fontFamily: "var(--font-headings)",
              fontWeight: 800,
              fontSize: "12px",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              transition: "all 0.15s ease"
            }}
            onMouseEnter={(e) => { e.currentTarget.style.color = "#DC2626"; e.currentTarget.style.borderColor = "#FCA5A5"; }}
            onMouseLeave={(e) => { e.currentTarget.style.color = "#64748B"; e.currentTarget.style.borderColor = "#E2E8F0"; }}
          >
            <VscSignOut size={14} /> Logout
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main style={{ maxWidth: "1400px", margin: "32px auto 0", padding: "0 4vw" }}>

        {/* KPI Metric Cards */}
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "18px",
          marginBottom: "32px"
        }}>
          <div style={{ background: "#FFFFFF", padding: "20px 24px", borderRadius: "18px", border: "1px solid #E2E8F0", boxShadow: "0 2px 6px rgba(0,0,0,0.02)" }}>
            <div style={{ fontSize: "11px", fontFamily: "var(--font-headings)", fontWeight: 800, textTransform: "uppercase", color: "#64748B", letterSpacing: "0.08em" }}>
              Total Inquiries
            </div>
            <div style={{ fontSize: "32px", fontFamily: "var(--font-headings)", fontWeight: 900, color: "var(--ink)", marginTop: "4px" }}>
              {inquiries.length}
            </div>
          </div>

          <div style={{ background: "#FFFFFF", padding: "20px 24px", borderRadius: "18px", border: "1px solid #E2E8F0", boxShadow: "0 2px 6px rgba(0,0,0,0.02)" }}>
            <div style={{ fontSize: "11px", fontFamily: "var(--font-headings)", fontWeight: 800, textTransform: "uppercase", color: "#047857", letterSpacing: "0.08em" }}>
              New Leads Awaiting
            </div>
            <div style={{ fontSize: "32px", fontFamily: "var(--font-headings)", fontWeight: 900, color: "#10B981", marginTop: "4px" }}>
              {newCount}
            </div>
          </div>

          <div style={{ background: "#FFFFFF", padding: "20px 24px", borderRadius: "18px", border: "1px solid #E2E8F0", boxShadow: "0 2px 6px rgba(0,0,0,0.02)" }}>
            <div style={{ fontSize: "11px", fontFamily: "var(--font-headings)", fontWeight: 800, textTransform: "uppercase", color: "#B45309", letterSpacing: "0.08em" }}>
              Contacted / Active
            </div>
            <div style={{ fontSize: "32px", fontFamily: "var(--font-headings)", fontWeight: 900, color: "#F59E0B", marginTop: "4px" }}>
              {contactedCount}
            </div>
          </div>

          <div style={{ background: "#FFFFFF", padding: "20px 24px", borderRadius: "18px", border: "1px solid #E2E8F0", boxShadow: "0 2px 6px rgba(0,0,0,0.02)" }}>
            <div style={{ fontSize: "11px", fontFamily: "var(--font-headings)", fontWeight: 800, textTransform: "uppercase", color: "#4338CA", letterSpacing: "0.08em" }}>
              In Discussion / Won
            </div>
            <div style={{ fontSize: "32px", fontFamily: "var(--font-headings)", fontWeight: 900, color: "#6366F1", marginTop: "4px" }}>
              {discussionCount + closedCount}
            </div>
          </div>
        </div>

        {/* Tab Controls */}
        <div style={{
          display: "flex",
          gap: "8px",
          marginBottom: "28px",
          borderBottom: "1px solid #E2E8F0",
          paddingBottom: "12px",
          flexWrap: "wrap"
        }}>
          <button
            onClick={() => setActiveTab("inquiries")}
            style={{
              padding: "10px 20px",
              borderRadius: "100px",
              border: "none",
              background: activeTab === "inquiries" ? "#0F172A" : "transparent",
              color: activeTab === "inquiries" ? "#FFFFFF" : "#64748B",
              fontFamily: "var(--font-headings)",
              fontWeight: 800,
              fontSize: "13px",
              textTransform: "uppercase",
              letterSpacing: "0.04em",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              transition: "all 0.15s ease"
            }}
          >
            <VscMail size={15} /> Inquiries &amp; Leads
            {newCount > 0 && (
              <span style={{
                background: "var(--yellow)",
                color: "var(--ink)",
                padding: "2px 7px",
                borderRadius: "100px",
                fontSize: "10.5px",
                fontWeight: 900
              }}>
                {newCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab("projects")}
            style={{
              padding: "10px 20px",
              borderRadius: "100px",
              border: "none",
              background: activeTab === "projects" ? "#0F172A" : "transparent",
              color: activeTab === "projects" ? "#FFFFFF" : "#64748B",
              fontFamily: "var(--font-headings)",
              fontWeight: 800,
              fontSize: "13px",
              textTransform: "uppercase",
              letterSpacing: "0.04em",
              cursor: "pointer",
              transition: "all 0.15s ease"
            }}
          >
            Client Projects ({projects.length})
          </button>

          <button
            onClick={() => setActiveTab("services")}
            style={{
              padding: "10px 20px",
              borderRadius: "100px",
              border: "none",
              background: activeTab === "services" ? "#0F172A" : "transparent",
              color: activeTab === "services" ? "#FFFFFF" : "#64748B",
              fontFamily: "var(--font-headings)",
              fontWeight: 800,
              fontSize: "13px",
              textTransform: "uppercase",
              letterSpacing: "0.04em",
              cursor: "pointer",
              transition: "all 0.15s ease"
            }}
          >
            Services Offered ({services.length})
          </button>
        </div>

        {/* ── TAB 1: INQUIRIES & LEADS ── */}
        {activeTab === "inquiries" && (
          <div>
            {/* Filter & Action Toolbar */}
            <div style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "20px",
              flexWrap: "wrap",
              gap: "12px"
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", flex: "1 1 320px" }}>
                <div style={{ position: "relative", width: "100%", maxWidth: "340px" }}>
                  <VscSearch style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "#94A3B8" }} />
                  <input
                    type="text"
                    placeholder="Search by client, email, phone..."
                    value={inquirySearch}
                    onChange={(e) => setInquirySearch(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "9px 14px 9px 34px",
                      borderRadius: "100px",
                      border: "1px solid #CBD5E1",
                      background: "#FFFFFF",
                      fontFamily: "var(--font-body)",
                      fontSize: "13.5px",
                      outline: "none"
                    }}
                  />
                </div>

                {/* Custom Status Filter Dropdown */}
                <CustomDropdown
                  value={inquiryStatusFilter}
                  onChange={setInquiryStatusFilter}
                  options={INQUIRY_FILTER_OPTIONS}
                  size="md"
                  width="180px"
                />
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <button
                  onClick={exportInquiriesCSV}
                  style={{
                    padding: "8px 16px",
                    borderRadius: "100px",
                    border: "1px solid #CBD5E1",
                    background: "#FFFFFF",
                    color: "var(--ink)",
                    fontFamily: "var(--font-headings)",
                    fontWeight: 800,
                    fontSize: "12px",
                    textTransform: "uppercase",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    boxShadow: "0 1px 3px rgba(0,0,0,0.04)"
                  }}
                >
                  <VscCloudDownload size={14} /> Export CSV
                </button>

                <button
                  onClick={fetchInquiries}
                  style={{
                    padding: "8px 14px",
                    borderRadius: "100px",
                    border: "1px solid #CBD5E1",
                    background: "#FFFFFF",
                    color: "#475569",
                    fontFamily: "var(--font-headings)",
                    fontWeight: 700,
                    fontSize: "12px",
                    cursor: "pointer"
                  }}
                >
                  Refresh
                </button>
              </div>
            </div>

            {/* Inquiries Stream */}
            {inquiriesWarning && <p role="alert">{inquiriesWarning}</p>}
            {loadingInquiries ? (
              <div style={{ padding: "40px", textAlign: "center", background: "#FFFFFF", borderRadius: "16px", border: "1px solid #E2E8F0" }}>
                Loading inquiries...
              </div>
            ) : inquiriesWarning && !filteredInquiries.length ? null : filteredInquiries.length === 0 ? (
              <div style={{
                padding: "60px 24px",
                textAlign: "center",
                background: "#FFFFFF",
                borderRadius: "20px",
                border: "1px solid #E2E8F0"
              }}>
                <div style={{ fontSize: "32px", marginBottom: "10px" }}>📬</div>
                <h3 style={{ fontFamily: "var(--font-headings)", fontWeight: 800, fontSize: "18px", textTransform: "uppercase", margin: "0 0 6px" }}>
                  No Inquiries Found
                </h3>
                <p style={{ color: "#64748B", fontSize: "13.5px", margin: 0 }}>
                  {inquirySearch ? "Try clearing your search filters." : "Submissions through your website contact form will appear here automatically."}
                </p>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                {filteredInquiries.map((inq) => (
                  <div
                    key={inq.id}
                    style={{
                      background: "#FFFFFF",
                      borderRadius: "18px",
                      border: inq.status === "new" ? "1.5px solid #0F172A" : "1px solid #E2E8F0",
                      padding: "22px 26px",
                      boxShadow: "0 2px 8px rgba(0,0,0,0.02)",
                      display: "flex",
                      flexDirection: "column",
                      gap: "14px",
                      transition: "box-shadow 0.2s ease"
                    }}
                  >
                    {/* Header Row: Client Name, Company, Date, Custom Status Dropdown */}
                    <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "4px" }}>
                          <h3 style={{ fontFamily: "var(--font-headings)", fontWeight: 900, fontSize: "18px", margin: 0, textTransform: "uppercase", letterSpacing: "-0.01em" }}>
                            {inq.name}
                          </h3>
                          {isCreativeApplication(inq) && (
                            <span style={{ padding: "2px 8px", borderRadius: "6px", background: "#FFF3CC", color: "#624200", fontSize: "11px", fontWeight: 800 }}>
                              Creative application
                            </span>
                          )}
                          {inq.company && (
                            <span style={{
                              padding: "2px 8px",
                              borderRadius: "6px",
                              background: "#F1F5F9",
                              fontSize: "11px",
                              fontFamily: "var(--font-headings)",
                              fontWeight: 700,
                              color: "#475569"
                            }}>
                              {inq.company}
                            </span>
                          )}
                          {inq.status === "new" && (
                            <span style={{
                              padding: "2px 7px",
                              borderRadius: "100px",
                              background: "var(--yellow)",
                              color: "var(--ink)",
                              fontFamily: "var(--font-headings)",
                              fontWeight: 900,
                              fontSize: "9.5px",
                              textTransform: "uppercase"
                            }}>
                              NEW LEAD
                            </span>
                          )}
                        </div>
                        <span style={{ fontSize: "12px", color: "#64748B", fontWeight: 500 }}>
                          Submitted on {new Date(inq.createdAt).toLocaleDateString()} at {new Date(inq.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>

                      {/* Status Dropdown & Actions */}
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <CustomDropdown
                          value={inq.status || "new"}
                          onChange={(newVal) => updateInquiryStatus(inq.id, newVal)}
                          options={INQUIRY_STATUS_OPTIONS}
                          variant="status"
                          size="sm"
                          width="160px"
                        />

                        <button
                          onClick={() => deleteInquiry(inq.id)}
                          style={{
                            width: "30px",
                            height: "30px",
                            borderRadius: "50%",
                            background: "transparent",
                            border: "1px solid #E2E8F0",
                            color: "#94A3B8",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            cursor: "pointer",
                            transition: "all 0.15s ease"
                          }}
                          onMouseEnter={(e) => { e.currentTarget.style.color = "#DC2626"; e.currentTarget.style.borderColor = "#FCA5A5"; }}
                          onMouseLeave={(e) => { e.currentTarget.style.color = "#94A3B8"; e.currentTarget.style.borderColor = "#E2E8F0"; }}
                          title="Delete inquiry"
                        >
                          <VscTrash size={14} />
                        </button>
                      </div>
                    </div>

                    {/* Contact Badges & Quick Action Triggers */}
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                      <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "4px 10px", background: "#F8FAFC", borderRadius: "8px", border: "1px solid #E2E8F0" }}>
                        <span style={{ fontSize: "12.5px", fontFamily: "var(--font-headings)", fontWeight: 700 }}>✉ {inq.email}</span>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(inq.email, "Email")}
                          style={{ background: "none", border: "none", cursor: "pointer", color: "#64748B", padding: "2px" }}
                          title="Copy Email"
                        >
                          <VscCopy size={12} />
                        </button>
                      </div>

                      {inq.phone && (
                        <>
                          <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "4px 10px", background: "#F8FAFC", borderRadius: "8px", border: "1px solid #E2E8F0" }}>
                            <span style={{ fontSize: "12.5px", fontFamily: "var(--font-headings)", fontWeight: 700 }}>📞 {inq.phone}</span>
                            <button
                              type="button"
                              onClick={() => copyToClipboard(inq.phone, "Phone")}
                              style={{ background: "none", border: "none", cursor: "pointer", color: "#64748B", padding: "2px" }}
                              title="Copy Phone"
                            >
                              <VscCopy size={12} />
                            </button>
                          </div>

                          <a
                            href={`https://wa.me/${inq.phone.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(`Hi ${inq.name}, Jaspreet from YENOH Studio here regarding your project inquiry!`)}`}
                            target="_blank"
                            style={{
                              fontSize: "12px",
                              fontFamily: "var(--font-headings)",
                              fontWeight: 800,
                              color: "#047857",
                              textDecoration: "none",
                              padding: "4px 12px",
                              background: "#ECFDF5",
                              borderRadius: "8px",
                              border: "1px solid #A7F3D0"
                            }}
                          >
                            💬 Open WhatsApp
                          </a>
                        </>
                      )}

                      {inq.budget && (
                        <span style={{
                          fontSize: "11.5px",
                          fontFamily: "var(--font-headings)",
                          fontWeight: 800,
                          color: "#1E293B",
                          padding: "4px 10px",
                          background: "#FEF3C7",
                          borderRadius: "8px"
                        }}>
                          Budget: {inq.budget}
                        </span>
                      )}
                    </div>

                    {/* Project Tags */}
                    {inq.projectTypes && inq.projectTypes.length > 0 && (
                      <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                        {inq.projectTypes.map((t, idx) => (
                          <span
                            key={idx}
                            style={{
                              fontSize: "11px",
                              fontFamily: "var(--font-headings)",
                              fontWeight: 700,
                              padding: "2px 8px",
                              borderRadius: "6px",
                              background: "#F1F5F9",
                              color: "#475569"
                            }}
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Client Message */}
                    <div style={{
                      background: "#F8FAFC",
                      padding: "14px 18px",
                      borderRadius: "12px",
                      fontSize: "14px",
                      lineHeight: 1.6,
                      color: "#334155",
                      border: "1px solid #E2E8F0",
                      whiteSpace: "pre-wrap"
                    }}>
                      {inq.message}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── TAB 2: CLIENT PROJECTS ── */}
        {activeTab === "projects" && (
          <div>
            {/* Toolbar */}
            <div style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "24px",
              flexWrap: "wrap",
              gap: "12px"
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", flex: "1 1 300px" }}>
                <div style={{ position: "relative", width: "100%", maxWidth: "320px" }}>
                  <VscSearch style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "#94A3B8" }} />
                  <input
                    type="text"
                    placeholder="Search projects..."
                    value={projectSearch}
                    onChange={(e) => setProjectSearch(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "9px 14px 9px 34px",
                      borderRadius: "100px",
                      border: "1px solid #CBD5E1",
                      background: "#FFFFFF",
                      fontFamily: "var(--font-body)",
                      fontSize: "13.5px",
                      outline: "none"
                    }}
                  />
                </div>

                <CustomDropdown
                  value={projectTypeFilter}
                  onChange={setProjectTypeFilter}
                  options={PROJECT_TYPE_OPTIONS}
                  size="md"
                  width="180px"
                />
              </div>

              <button
                onClick={openAddProjectModal}
                style={{
                  padding: "9px 18px",
                  borderRadius: "100px",
                  background: "#0F172A",
                  color: "#FFFFFF",
                  border: "none",
                  fontFamily: "var(--font-headings)",
                  fontWeight: 800,
                  fontSize: "12.5px",
                  textTransform: "uppercase",
                  letterSpacing: "0.04em",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  boxShadow: "0 2px 8px rgba(15, 23, 42, 0.15)"
                }}
              >
                <VscAdd size={14} /> Add New Client Project
              </button>
            </div>

            {/* Projects Grid */}
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
              gap: "20px"
            }}>
              {filteredProjects.map((proj) => (
                <div
                  key={proj.id}
                  style={{
                    background: "#FFFFFF",
                    borderRadius: "18px",
                    border: "1px solid #E2E8F0",
                    padding: "24px 22px",
                    boxShadow: "0 2px 8px rgba(0,0,0,0.02)",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between"
                  }}
                >
                  <div>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                        <div style={{
                          width: "44px",
                          height: "44px",
                          borderRadius: "50%",
                          background: "#FFFFFF",
                          border: "1px solid #E2E8F0",
                          overflow: "hidden",
                          flexShrink: 0,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontFamily: "var(--font-headings)",
                          fontWeight: 900
                        }}>
                          {proj.logo ? (
                            <img src={proj.logo} alt={proj.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                          ) : (
                            proj.name.charAt(0)
                          )}
                        </div>
                        <div>
                          <span style={{ fontSize: "11px", fontFamily: "var(--font-headings)", fontWeight: 800, color: "#64748B", textTransform: "uppercase" }}>
                            {proj.industry || "Client"}
                          </span>
                          <h3 style={{ fontFamily: "var(--font-headings)", fontWeight: 900, fontSize: "17px", margin: 0, textTransform: "uppercase" }}>
                            {proj.name}
                          </h3>
                        </div>
                      </div>

                      {proj.isHomegrown && (
                        <span style={{
                          padding: "2px 8px",
                          borderRadius: "100px",
                          background: "#FEF3C7",
                          color: "#B45309",
                          fontFamily: "var(--font-headings)",
                          fontWeight: 800,
                          fontSize: "10px",
                          textTransform: "uppercase"
                        }}>
                          ✦ Homegrown
                        </span>
                      )}
                    </div>

                    <p style={{ fontSize: "13px", color: "#64748B", lineHeight: 1.5, marginBottom: "18px", minHeight: "38px" }}>
                      {proj.summary}
                    </p>

                    <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginBottom: "20px" }}>
                      {(proj.services || []).slice(0, 3).map((s, idx) => (
                        <span
                          key={idx}
                          style={{
                            padding: "2px 8px",
                            borderRadius: "6px",
                            background: "#F1F5F9",
                            fontSize: "10.5px",
                            fontFamily: "var(--font-headings)",
                            fontWeight: 700,
                            color: "#475569"
                          }}
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    paddingTop: "14px",
                    borderTop: "1px solid #F1F5F9"
                  }}>
                    <Link
                      href={`/portfolio/${proj.slug || proj.id}`}
                      target="_blank"
                      style={{
                        fontFamily: "var(--font-headings)",
                        fontWeight: 700,
                        fontSize: "12px",
                        color: "#0F172A",
                        textDecoration: "none"
                      }}
                    >
                      View Live ↗
                    </Link>

                    <div style={{ display: "flex", gap: "6px" }}>
                      <button
                        onClick={() => openEditProjectModal(proj)}
                        style={{
                          padding: "5px 12px",
                          borderRadius: "100px",
                          border: "1px solid #CBD5E1",
                          background: "#FFFFFF",
                          fontFamily: "var(--font-headings)",
                          fontWeight: 700,
                          fontSize: "11px",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: "4px"
                        }}
                      >
                        <VscEdit size={12} /> Edit
                      </button>

                      <button
                        onClick={() => deleteProject(proj.id)}
                        style={{
                          padding: "5px 8px",
                          borderRadius: "100px",
                          border: "1px solid #FECACA",
                          background: "#FEF2F2",
                          color: "#DC2626",
                          cursor: "pointer"
                        }}
                        title="Delete project"
                      >
                        <VscTrash size={12} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── TAB 3: SERVICES OFFERED ── */}
        {activeTab === "services" && (
          <div style={{ maxWidth: "780px" }}>
            <div style={{
              background: "#FFFFFF",
              borderRadius: "20px",
              border: "1px solid #E2E8F0",
              padding: "26px 30px",
              marginBottom: "28px",
              boxShadow: "0 2px 8px rgba(0,0,0,0.02)"
            }}>
              <h3 style={{ fontFamily: "var(--font-headings)", fontWeight: 900, fontSize: "17px", textTransform: "uppercase", margin: "0 0 16px" }}>
                Add New Service Offering
              </h3>

              <form onSubmit={handleAddService} style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                <input
                  type="text"
                  placeholder="Service Name (e.g. 3D Architectural Renders)"
                  value={newServiceName}
                  onChange={(e) => setNewServiceName(e.target.value)}
                  style={{
                    flex: "1 1 260px",
                    padding: "10px 16px",
                    borderRadius: "10px",
                    border: "1px solid #CBD5E1",
                    fontFamily: "var(--font-body)",
                    fontSize: "13.5px",
                    outline: "none"
                  }}
                  required
                />

                <CustomDropdown
                  value={newServiceCategory}
                  onChange={setNewServiceCategory}
                  options={SERVICE_CATEGORY_OPTIONS}
                  size="md"
                  width="200px"
                />

                <button
                  type="submit"
                  style={{
                    padding: "10px 20px",
                    borderRadius: "10px",
                    background: "#0F172A",
                    color: "#FFFFFF",
                    border: "none",
                    fontFamily: "var(--font-headings)",
                    fontWeight: 800,
                    fontSize: "12.5px",
                    textTransform: "uppercase",
                    cursor: "pointer"
                  }}
                >
                  + Add Service
                </button>
              </form>
            </div>

            <div style={{
              background: "#FFFFFF",
              borderRadius: "20px",
              border: "1px solid #E2E8F0",
              padding: "26px 30px",
              boxShadow: "0 2px 8px rgba(0,0,0,0.02)"
            }}>
              <h3 style={{ fontFamily: "var(--font-headings)", fontWeight: 900, fontSize: "17px", textTransform: "uppercase", margin: "0 0 18px" }}>
                Active Studio Services ({services.length})
              </h3>

              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {services.map((s) => (
                  <div
                    key={s.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "12px 18px",
                      borderRadius: "12px",
                      background: "#F8FAFC",
                      border: "1px solid #E2E8F0"
                    }}
                  >
                    <div>
                      <div style={{ fontFamily: "var(--font-headings)", fontWeight: 800, fontSize: "14.5px", color: "var(--ink)" }}>
                        {s.name}
                      </div>
                      <span style={{ fontSize: "11px", color: "#64748B", fontFamily: "var(--font-headings)", fontWeight: 700, textTransform: "uppercase" }}>
                        {s.category}
                      </span>
                    </div>

                    <button
                      onClick={() => deleteService(s.id)}
                      style={{
                        background: "transparent",
                        border: "none",
                        color: "#94A3B8",
                        cursor: "pointer",
                        padding: "6px"
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.color = "#DC2626"}
                      onMouseLeave={(e) => e.currentTarget.style.color = "#94A3B8"}
                      title="Remove service"
                    >
                      <VscTrash size={15} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

      </main>

      {/* ── ADD / EDIT PROJECT MODAL WITH CUSTOM DROPDOWNS ── */}
      <AnimatePresence>
        {isProjectModalOpen && (
          <div style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.45)",
            backdropFilter: "blur(8px)",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px"
          }}>
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.2 }}
              style={{
                background: "#FFFFFF",
                borderRadius: "24px",
                border: "1px solid rgba(15, 23, 42, 0.14)",
                boxShadow: "0 24px 48px rgba(15, 23, 42, 0.16)",
                width: "100%",
                maxWidth: "640px",
                maxHeight: "90vh",
                overflowY: "auto",
                padding: "36px 32px",
                position: "relative"
              }}
            >
              <button
                onClick={() => setIsProjectModalOpen(false)}
                style={{
                  position: "absolute",
                  top: "20px",
                  right: "20px",
                  width: "32px",
                  height: "32px",
                  borderRadius: "50%",
                  background: "#F1F5F9",
                  border: "none",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#64748B"
                }}
              >
                <VscClose size={16} />
              </button>

              <h2 style={{ fontFamily: "var(--font-headings)", fontWeight: 900, fontSize: "21px", textTransform: "uppercase", margin: "0 0 20px" }}>
                {editingProject ? "Edit Client Project" : "Add New Client Project"}
              </h2>

              <form onSubmit={handleSaveProject} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                <div>
                  <label style={{ display: "block", fontFamily: "var(--font-headings)", fontWeight: 800, fontSize: "11.5px", textTransform: "uppercase", color: "#475569", marginBottom: "6px" }}>
                    Project / Client Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={projectForm.name}
                    onChange={(e) => setProjectForm({ ...projectForm, name: e.target.value })}
                    placeholder="e.g. Zenith Apparel"
                    style={{ width: "100%", padding: "10px 14px", borderRadius: "10px", border: "1px solid #CBD5E1", outline: "none", fontSize: "14px" }}
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
                  <div>
                    <label style={{ display: "block", fontFamily: "var(--font-headings)", fontWeight: 800, fontSize: "11.5px", textTransform: "uppercase", color: "#475569", marginBottom: "6px" }}>
                      Category
                    </label>
                    <CustomDropdown
                      value={projectForm.category}
                      onChange={(val) => setProjectForm({ ...projectForm, category: val })}
                      options={CATEGORY_OPTIONS}
                      width="100%"
                      size="md"
                    />
                  </div>

                  <div>
                    <label style={{ display: "block", fontFamily: "var(--font-headings)", fontWeight: 800, fontSize: "11.5px", textTransform: "uppercase", color: "#475569", marginBottom: "6px" }}>
                      Industry
                    </label>
                    <input
                      type="text"
                      value={projectForm.industry}
                      onChange={(e) => setProjectForm({ ...projectForm, industry: e.target.value })}
                      placeholder="e.g. Fashion, Food & Beverage"
                      style={{ width: "100%", padding: "10px 14px", borderRadius: "10px", border: "1px solid #CBD5E1", outline: "none", fontSize: "14px" }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: "block", fontFamily: "var(--font-headings)", fontWeight: 800, fontSize: "11.5px", textTransform: "uppercase", color: "#475569", marginBottom: "6px" }}>
                    Summary / Overview
                  </label>
                  <textarea
                    rows={3}
                    value={projectForm.summary}
                    onChange={(e) => setProjectForm({ ...projectForm, summary: e.target.value })}
                    placeholder="Brief description of the work and business transformation..."
                    style={{ width: "100%", padding: "10px 14px", borderRadius: "10px", border: "1px solid #CBD5E1", outline: "none", resize: "vertical", fontSize: "14px" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontFamily: "var(--font-headings)", fontWeight: 800, fontSize: "11.5px", textTransform: "uppercase", color: "#475569", marginBottom: "6px" }}>
                    Deliverables / Services (Comma Separated)
                  </label>
                  <input
                    type="text"
                    value={projectForm.services}
                    onChange={(e) => setProjectForm({ ...projectForm, services: e.target.value })}
                    placeholder="Website Development, Brand Kit, Meta Ads"
                    style={{ width: "100%", padding: "10px 14px", borderRadius: "10px", border: "1px solid #CBD5E1", outline: "none", fontSize: "14px" }}
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
                  <div>
                    <label style={{ display: "block", fontFamily: "var(--font-headings)", fontWeight: 800, fontSize: "11.5px", textTransform: "uppercase", color: "#475569", marginBottom: "6px" }}>
                      Accent Color (Hex)
                    </label>
                    <div style={{ display: "flex", gap: "8px" }}>
                      <input
                        type="color"
                        value={projectForm.color}
                        onChange={(e) => setProjectForm({ ...projectForm, color: e.target.value })}
                        style={{ width: "42px", height: "42px", padding: 0, border: "1px solid #CBD5E1", borderRadius: "8px", cursor: "pointer" }}
                      />
                      <input
                        type="text"
                        value={projectForm.color}
                        onChange={(e) => setProjectForm({ ...projectForm, color: e.target.value })}
                        style={{ flex: 1, padding: "10px 12px", borderRadius: "10px", border: "1px solid #CBD5E1", outline: "none", fontSize: "14px" }}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ display: "block", fontFamily: "var(--font-headings)", fontWeight: 800, fontSize: "11.5px", textTransform: "uppercase", color: "#475569", marginBottom: "6px" }}>
                      Logo Path or URL
                    </label>
                    <input
                      type="text"
                      value={projectForm.logo}
                      onChange={(e) => setProjectForm({ ...projectForm, logo: e.target.value })}
                      placeholder="/logos/brand-name.png"
                      style={{ width: "100%", padding: "10px 14px", borderRadius: "10px", border: "1px solid #CBD5E1", outline: "none", fontSize: "14px" }}
                    />
                  </div>
                </div>

                {/* Homegrown Brand Switch */}
                <div style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  padding: "12px 14px",
                  borderRadius: "10px",
                  background: projectForm.isHomegrown ? "#FEF3C7" : "#F8FAFC",
                  border: "1px solid #E2E8F0"
                }}>
                  <input
                    type="checkbox"
                    id="isHomegrown"
                    checked={projectForm.isHomegrown}
                    onChange={(e) => setProjectForm({ ...projectForm, isHomegrown: e.target.checked })}
                    style={{ width: "16px", height: "16px", cursor: "pointer" }}
                  />
                  <label htmlFor="isHomegrown" style={{ fontFamily: "var(--font-headings)", fontWeight: 800, fontSize: "12.5px", cursor: "pointer", color: "#1E293B" }}>
                    ✦ Mark as YENOH Homegrown Brand (Proprietary Venture)
                  </label>
                </div>

                {/* Impact Metrics */}
                <div style={{ borderTop: "1px solid #E2E8F0", paddingTop: "14px" }}>
                  <label style={{ display: "block", fontFamily: "var(--font-headings)", fontWeight: 800, fontSize: "11.5px", textTransform: "uppercase", color: "#475569", marginBottom: "10px" }}>
                    Key Performance Metrics (Optional)
                  </label>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "10px" }}>
                    <input
                      type="text"
                      placeholder="Metric 1 (e.g. +140%)"
                      value={projectForm.metric1Val}
                      onChange={(e) => setProjectForm({ ...projectForm, metric1Val: e.target.value })}
                      style={{ padding: "9px 12px", borderRadius: "8px", border: "1px solid #CBD5E1", fontSize: "13px" }}
                    />
                    <input
                      type="text"
                      placeholder="Label 1 (e.g. Organic Growth)"
                      value={projectForm.metric1Label}
                      onChange={(e) => setProjectForm({ ...projectForm, metric1Label: e.target.value })}
                      style={{ padding: "9px 12px", borderRadius: "8px", border: "1px solid #CBD5E1", fontSize: "13px" }}
                    />
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                    <input
                      type="text"
                      placeholder="Metric 2 (e.g. 3.2X)"
                      value={projectForm.metric2Val}
                      onChange={(e) => setProjectForm({ ...projectForm, metric2Val: e.target.value })}
                      style={{ padding: "9px 12px", borderRadius: "8px", border: "1px solid #CBD5E1", fontSize: "13px" }}
                    />
                    <input
                      type="text"
                      placeholder="Label 2 (e.g. ROAS Generated)"
                      value={projectForm.metric2Label}
                      onChange={(e) => setProjectForm({ ...projectForm, metric2Label: e.target.value })}
                      style={{ padding: "9px 12px", borderRadius: "8px", border: "1px solid #CBD5E1", fontSize: "13px" }}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  style={{
                    width: "100%",
                    padding: "13px",
                    borderRadius: "10px",
                    background: "#0F172A",
                    color: "#FFFFFF",
                    border: "none",
                    fontFamily: "var(--font-headings)",
                    fontWeight: 800,
                    fontSize: "13.5px",
                    textTransform: "uppercase",
                    letterSpacing: "0.04em",
                    cursor: "pointer",
                    marginTop: "6px"
                  }}
                >
                  {editingProject ? "Update Project" : "Publish Project"}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
