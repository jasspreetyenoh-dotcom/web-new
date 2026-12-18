"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import styles from "./VentureWork.module.css";

const campaigns = {
  knduct: {
    intro: "Our platform for finding live events and booking tickets. We designed the launch campaign and the artwork for Bir Singh’s Amritsar show.",
    covers: ["birsingh-concert", "13"],
    groups: {
      "Bir Singh Live": ["birsingh-concert", "birsingh-soon", "birsingh916"],
      "Tickets & launch": ["meetknduct", "tickets", "somethingisabouttohappn", "done-ho-gya", "18", "19"],
      "Nightlife": ["13", "14", "15", "16", "17", "jagmag-party", "knduct-nightlife", "ki-kari-jana-tu", "less-jagmag-party"],
    },
    copy: {
      "Bir Singh Live": "Bir Singh’s portrait stays front and centre as the campaign moves from the first ticket announcement to the concert poster and vertical story.",
      "Tickets & launch": "A ticket box, a glowing doorway and a strip of printed passes introduce the platform to audiences and event organisers.",
      Nightlife: "We built miniature night scenes around a familiar question. What’s happening tonight?",
    },
  },
  pigeon: {
    intro: "Our city delivery service for the things people can’t carry themselves. We built the campaign around everyday errands, from forgotten documents to a flat move.",
    covers: ["16", "1"],
    groups: {
      "City deliveries": ["16", "17", "4", "5", "6"],
      "Moving home": ["18", "21", "22", "3"],
      "Travel & luggage": ["1", "2"],
    },
    copy: {
      "City deliveries": "The campaign starts at the doorstep. Each post shows a specific errand that a rider can take off someone’s hands.",
      "Moving home": "We followed the move indoors, showing how a second pair of hands can help with boxes and furniture.",
      "Travel & luggage": "These vertical ads open on travellers with their hands full. The green uniform makes the person there to help easy to spot.",
    },
  },
};

function prepare(item, id, groups) {
  const file = item.src?.split("/").pop()?.split("?")[0] || "";
  const name = file.replace(/(?:%5B1%5D|\[1\])?\.png$/i, "").toLowerCase();
  const group = Object.keys(groups).find(key => groups[key].includes(name));
  if (!group || !item.src.includes("/projects/" + id + "/")) return { ...item, group: "More work" };
  return { ...item, group, name, src: "/venture-work/" + id + "/" + name + ".webp" };
}

export default function VentureWork({ project }) {
  const { id, name, gallery = [] } = project;
  const { intro, covers, groups, copy } = campaigns[id];
  const [filter, setFilter] = useState("All");
  const [index, setIndex] = useState(0);
  const dialog = useRef(null);
  const items = gallery.map(item => prepare(item, id, groups));
  const tabs = ["All", ...new Set(items.map(item => item.group))];
  const visible = filter === "All" ? items : items.filter(item => item.group === filter);
  const current = visible[index];
  const step = delta => setIndex(i => (i + delta + visible.length) % visible.length);
  function open(i) {
    setIndex(i);
    dialog.current.showModal();
  }
  return (
    <article className={styles.work} data-venture={id}>
      <div className={styles.cover}>
        <div className={styles.inner}>
          <div>
            <small>YENOH &nbsp; / &nbsp; Homegrown venture &nbsp; / &nbsp; {project.year}</small>
            <h1>{name}</h1>
            <p>{intro}</p>
            <a href="#campaigns">Explore the work ↓</a>
          </div>
          <div className={styles.stack}>
            {covers.map((key, i) => (
              <Image key={key} unoptimized priority width={540} height={675}
                src={`/venture-work/${id}/${key}.webp`}
                alt={items.find(item => item.name === key)?.caption || name + " campaign " + (i + 1)} />
            ))}
          </div>
        </div>
      </div>
      <section id="campaigns" className={styles.collection}>
        <h2>Campaigns</h2>
        <details style={{ marginTop: 16 }}>
          <summary style={{ cursor: "pointer", fontWeight: 700 }}>Services and deliverables</summary>
          <p>{project.services?.join(" · ")}</p>
          <ul style={{ paddingLeft: 20 }}>{project.deliverables?.map(line => <li key={line}>{line}</li>)}</ul>
        </details>
        <div className={styles.filters}>
          {tabs.map(tab => <button key={tab} aria-pressed={tab === filter}
            onClick={() => { setIndex(0); setFilter(tab); }}>{tab}</button>)}
        </div>
        {copy[filter] && <p>{copy[filter]}</p>}
        <div className={styles.grid}>
          {visible.map((item,i) => (
            <button key={item.src} onClick={() => open(i)} aria-label={"Enlarge " + item.caption}>
              <Image unoptimized src={item.src} width={540} height={675} alt={item.caption || name} />
            </button>
          ))}
        </div>
      </section>
      <dialog ref={dialog} className={styles.viewer} aria-label={name + " campaign viewer"}
        onClick={e => { if (e.target === dialog.current) dialog.current.close(); }}
        onKeyDown={e => {
          if (e.key === "ArrowLeft") step(-1);
          if (e.key === "ArrowRight") step(1);
        }}>
        {current && <>
          <Image unoptimized width={800} height={1000} src={current.src} alt={current.caption || name} />
          <div>
            <button aria-label="Previous image" onClick={() => step(-1)}>←</button>
            <span aria-live="polite">{index + 1} / {visible.length} · {current.group}</span>
            <button aria-label="Next image" onClick={() => step(1)}>→</button>
            <button aria-label="Close viewer" onClick={() => dialog.current.close()}>×</button>
          </div>
        </>}
      </dialog>
    </article>
  );
}
