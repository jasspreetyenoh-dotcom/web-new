"use client";

import { useState, useEffect, useRef } from "react";
import { VscSearch, VscArrowUp, VscListFlat } from "react-icons/vsc";
import { FiGrid } from "react-icons/fi";
import styles from "./PortfolioIndex.module.css";
import Link from "next/link";

const leading = ["dolma-aunti-momos", "knduct", "pigeon", "punjab-immigration", "bellario-bespoke", "chaat-king-india"];
const filters = {
  "All work": () => true,
  Branding: p => /brand|logo|identity/i.test(p.services?.join(" ")),
  Websites: p => /website|web app|ui\/ux/i.test([p.category, ...p.services || []].join(" ")),
  "Film & video": p => p.gallery?.some(item => ["video","youtube"].includes(item.type)) || /video|film/i.test(p.category),
  Campaigns: p => /campaign|social|ads|marketing|PR\b|political|instagram/i.test([p.category,...p.services || []].join(" ")),
  Homegrown: p => p.isHomegrown,
};
const palettes = {
  "dolma-aunti-momos": ["#a31d14", null],
  knduct: ["#251b16", "/venture-work/knduct/birsingh-concert.webp", "/venture-work/knduct/birsingh-soon.webp"],
  pigeon: ["#006248", "/venture-work/pigeon/16.webp", "/venture-work/pigeon/1.webp"],
  "chaat-king-india": ["#601710",null,"/work-covers/chaat.webp"],
  "bellario-bespoke": ["#b4967e","/work-covers/monogram.webp"],
  "the-originals": ["#987456",null,"/work-covers/originals.webp"],
};
const covers = new Set(["punjab-immigration","dolma-aunti-momos","chaat-king-india","samarth-academy","learnmatics","books-route","dsidein","bds-blossoms","first-drive","yug-chintak","elect-punjab","harman-sekhon","advocate-amarjeet-singh","biinaii-studios","political-pr-projects","bellario-bespoke","knduct","pigeon","the-originals"]);
const sites = ["dsidein","punjab-immigration","bds-blossoms","samarth-academy"];

function Cover({ project, position }) {
  const {id, image, logo, color} = project;
  const [failed,setFailed] = useState(false);
  const known = covers.has(id);
  const [background, front, back] = known && palettes[id] || [];
  const textOnly = known && id === "political-pr-projects";
  const src = known ? front || "/work-covers/" + id + ".webp" : (/\.mp4($|\?)/i.test(image) ? logo : image || logo);
  const type = sites.includes(id) ? "site" : back ? "pair" : ["books-route","biinaii-studios"].includes(id) ? "film" : "print";
  return (
    <div className={styles.art} data-type={type} style={{backgroundColor:background || color || "#242222"}}>
      {failed || !src || textOnly ? <strong>{textOnly ? "Political PR" : project.name}</strong> : <>
        <img className={styles.wash} src={src} alt="" loading={position < 3 ? "eager" : "lazy"} />
        {back && <img className={styles.back} src={back} alt="" loading="lazy" />}
        <img className={styles.front} src={src} alt="" onError={() => setFailed(true)} loading={position < 3 ? "eager" : "lazy"} />
      </>}
    </div>
  );
}

export default function PortfolioIndex({projects, ready}) {
  const [filter,setFilter] = useState("All work");
  const [query,setQuery] = useState("");
  const [list,setList] = useState(false);
  const [restore,setRestore] = useState(null);
  const page = useRef(null);

  useEffect(() => {
    if (!ready) return;
    try {
      const saved = JSON.parse(sessionStorage.getItem("yenoh:portfolio"));
      if (!saved || !projects.some(p=>p.id===saved.id) || !Object.hasOwn(filters,saved.filter)) return;
      const frame = requestAnimationFrame(() => {
        sessionStorage.removeItem("yenoh:portfolio");
        setFilter(saved.filter);
        setQuery(String(saved.query || ""));
        setList(Boolean(saved.list));
        setRestore(saved);
      });
      return () => cancelAnimationFrame(frame);
    } catch { /* Browsing still works with storage disabled. */ }
  }, [ready,projects]);

  useEffect(() => {
    if (!restore) return;
    const frame = requestAnimationFrame(() => {
      window.scrollTo({top:restore.y,behavior:"instant"});
      page.current?.querySelectorAll("a[data-project]").forEach(link=>{
        if(link.dataset.project === restore.id) link.focus({preventScroll:true});
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [restore]);

  const order = id => leading.includes(id) ? leading.indexOf(id) : leading.length;
  const matches = projects.filter(p => filters[filter](p) &&
    [p.name, p.industry, p.category, ...p.services || []].join(" ").toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a,b) => order(a.id)-order(b.id));
  return (
    <main ref={page} className={styles.page} data-ready={ready}>
      <div className={styles.heading}>
        <h1>Port<span>folio<svg viewBox="0 0 220 24" aria-hidden="true"><path d="M6 18Q96 0 214 11L75 18" stroke="var(--yellow)" strokeWidth="8" fill="none" strokeLinecap="round" strokeLinejoin="round"/></svg></span></h1>
        <label className={styles.search}><VscSearch/><input type="search" aria-label="Search projects" placeholder="Search projects" value={query} onChange={e=>setQuery(e.target.value)}/></label>
      </div>
      <div className={styles.tools}>
        <div className={styles.filters}>
          {Object.keys(filters).map(key => <button key={key} aria-pressed={key===filter} onClick={()=>setFilter(key)}>{key}</button>)}
        </div>
        <div className={styles.views}>
          <span aria-live="polite">{matches.length} {matches.length===1?"project":"projects"}</span>
          <button aria-label="Grid view" aria-pressed={!list} onClick={()=>setList(false)}><FiGrid/></button>
          <button aria-label="List view" aria-pressed={list} onClick={()=>setList(true)}><VscListFlat/></button>
        </div>
      </div>
      <div key={filter + list} className={list ? styles.list : styles.grid}>
        {matches.map((p,i) => <Link key={p.id} prefetch={false} data-project={p.id} style={{"--delay":Math.min(i,5)*48+"ms"}}
          href={"/portfolio/"+p.slug} onClick={e=>{
            if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button!==0) return;
            try {
              sessionStorage.setItem("yenoh:portfolio",JSON.stringify({id:p.id,filter,query,list,y:window.scrollY}));
            } catch { /* Navigation does not require storage. */ }
          }}>
          <Cover project={p} position={i}/>
          <div className={styles.info}>
            <div><h2>{p.name}</h2><p>{p.isHomegrown ? "Homegrown · " : ""}{p.industry || p.category}</p></div>
            <VscArrowUp aria-hidden="true"/>
          </div>
          {list && <p className={styles.summary}>{p.summary}</p>}
        </Link>)}
      </div>
      {!matches.length && <div className={styles.empty}>No matching projects.<button onClick={()=>{setFilter("All work");setQuery("")}}>Show all work</button></div>}
    </main>
  );
}
