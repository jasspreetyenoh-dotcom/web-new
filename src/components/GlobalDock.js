"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { VscHome, VscArchive, VscAccount, VscBriefcase, VscMail } from "react-icons/vsc";
import Dock from "./Dock";

const items = [
  { href: "/", label: "Home", Icon: VscHome },
  { href: "/portfolio", label: "Work", Icon: VscArchive },
  { href: "/about", label: "About", Icon: VscAccount },
  { href: "/services", label: "Services", Icon: VscBriefcase },
  { href: "/contact", label: "Contact", Icon: VscMail },
];

export default function GlobalDock() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const checkModal = () => setIsModalOpen(document.body.classList.contains("modal-open"));
    checkModal();
    const observer = new MutationObserver(checkModal);
    observer.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  if (isModalOpen) return null;

  return (
    <Dock items={items.map(({ href, label, Icon }) => ({
      href,
      label,
      icon: <Icon size={18} aria-hidden="true" />,
      isActive: pathname === href
        || (href === "/portfolio" && pathname?.startsWith("/portfolio/"))
        || (href === "/portfolio" && pathname === "/showcase"),
    }))} />
  );
}
