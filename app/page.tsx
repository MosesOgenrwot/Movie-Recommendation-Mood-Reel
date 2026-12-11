"use client";
import { useCallback, useEffect, useState } from "react";
import { SERVICES, type Movie, type Service } from "@/lib/data";
import { MOODS, type Rec } from "@/lib/recommender";

const GRADS: Record<string, string> = { Action: "#b3261e,#2b0b0b", Animation: "#1e88e5,#0b1f3a", Comedy: "#f9a825,#3a2a05", Drama: "#6a4c93,#1a1030", Horror: "#37474f,#050607", Romance: "#d81b60,#2f0b1c", "Sci-Fi": "#00acc1,#06232b", Thriller: "#5d4037,#140c0a", Fantasy: "#43a047,#0c2210", Family: "#26a69a,#082623", Mystery: "#7e57c2,#150d26", Crime: "#455a64,#0a1013", Musical: "#ec407a,#2b0a16" };
const grad = (m: Movie) => `linear-gradient(160deg,${(GRADS[m.genres[0]] ?? "#1e88e5,#0b1f3a").split(",").join(" 0%,")} 100%)`;

function Poster({ m, match }: { m: Movie; match?: number }) {
  const [broken, setBroken] = useState(false);
  return (<div className="poster" style={{ ["--pg" as string]: grad(m) }}>
    {!broken ? <img src={`/api/poster/${m.id}`} alt={`${m.title} poster`} loading="lazy" onError={() => setBroken(true)} /> : m.title}
    {match !== undefined && <span className="badge">{match}% match</span>}</div>);
}

function Row({ title, items, open }: { title: string; items: Rec[]; open: (m: Movie) => void }) {
  if (!items.length) return null;
  return (<section aria-label={title}><h2 className="rowh">{title}</h2><div className="scroller">
    {items.map((r) => (<button key={r.movie.id} className="card" onClick={() => open(r.movie)} aria-label={`${r.movie.title}, ${r.match}% match`}>
      <Poster m={r.movie} match={r.match} />
      <div className="dots">{r.movie.services.map((s) => <i key={s} className="dot" style={{ ["--c" as string]: SERVICES[s].color }} title={SERVICES[s].name} />)}</div>
    </button>))}</div></section>);
}

export default function Home() {
  const [text, setText] = useState(""); const [moods, setMoods] = useState<string[]>([]);
  const [services, setServices] = useState<Service[]>([]); const [intent, setIntent] = useState<"match" | "lift">("lift");
  const [saved, setSaved] = useState<string[]>([]); const [sel, setSel] = useState<Movie | null>(null);
  const [data, setData] = useState<{ results: Rec[]; moods: string[]; detected: string[]; similar: Movie[] } | null>(null);
  const [err, setErr] = useState(""); const [listOnly, setListOnly] = useState(false);

  useEffect(() => { try { setSaved(JSON.parse(localStorage.getItem("moodreel:list") ?? "[]")); } catch {} }, []);
  const toggleSave = (id: string) => setSaved((s) => { const n = s.includes(id) ? s.filter((x) => x !== id) : [...s, id]; try { localStorage.setItem("moodreel:list", JSON.stringify(n)); } catch {} return n; });

  const run = useCallback(async (similarTo?: string) => {
    setErr("");
    try {
      const r = await fetch("/api/recommend", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, moods, services, intent, liked: saved, similarTo }) });
      const d = await r.json(); if (!r.ok) throw new Error(d.error); setData(d);
    } catch (e: any) { setErr(e.message || "Could not load recommendations. Check your connection and try again."); }
  }, [text, moods, services, intent, saved]);
  useEffect(() => { run(sel?.id); }, [moods, services, intent, sel?.id]); // eslint-disable-line

  const toggle = <T,>(arr: T[], v: T, set: (x: T[]) => void) => set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const results = (data?.results ?? []).filter((r) => !listOnly || saved.includes(r.movie.id));
  const hero = results[0];

  return (<>
    <header className="nav"><span className="logo">Mood<b>Reel</b></span><span className="sp" />
      <button className="mylist" aria-pressed={listOnly} onClick={() => setListOnly(!listOnly)}>My List ({saved.length})</button></header>

    <section className="hero" style={{ ["--hg" as string]: hero ? grad(hero.movie) : "none" }}>
      {hero ? (<div>
        <div className="meta"><span className="match">{hero.match}% match</span><span>{hero.movie.year}</span><span>{hero.movie.runtime} min</span><span>★ {hero.movie.rating}</span></div>
        <h1>{hero.movie.title}</h1><p>{hero.movie.overview}</p>
        <div className="btns"><a className="btn play" href={SERVICES[hero.movie.services[0]].url} target="_blank" rel="noreferrer">Watch on {SERVICES[hero.movie.services[0]].name}</a>
          <button className="btn info" onClick={() => setSel(hero.movie)}>More info</button></div></div>)
        : <div><h1>Nothing here yet</h1><p>{listOnly ? "Save a title to build My List." : "Loading your picks…"}</p></div>}
      {hero && <div className="hero-poster"><Poster m={hero.movie} /></div>}
    </section>

    <section className="studio" aria-label="Mood studio">
      <h2>How are you feeling?</h2>
      <div className="chips" role="group" aria-label="Moods">{MOODS.map((m) => <button key={m.id} className="chip" aria-pressed={moods.includes(m.id)} onClick={() => toggle(moods, m.id, setMoods)}>{m.emoji} {m.label}</button>)}</div>
      <div className="row-in">
        <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && run()} placeholder="Or describe it: “tired after exams and want something cozy”" aria-label="Describe your mood" maxLength={500} />
        <div className="seg" role="group" aria-label="Goal"><button aria-pressed={intent === "match"} onClick={() => setIntent("match")}>Match my mood</button><button aria-pressed={intent === "lift"} onClick={() => setIntent("lift")}>Lift my mood</button></div>
        <button className="go" onClick={() => run()}>Find movies</button></div>
      <div className="chips" style={{ marginTop: 12 }} role="group" aria-label="Streaming services">{(Object.keys(SERVICES) as Service[]).map((s) => <button key={s} className="chip svc" style={{ ["--c" as string]: SERVICES[s].color }} aria-pressed={services.includes(s)} onClick={() => toggle(services, s, setServices)}>{SERVICES[s].name}</button>)}</div>
      {data && data.detected.length > 0 && <p className="note">Detected from your text: {data.detected.join(", ")}</p>}
      {err && <p className="note" role="alert" style={{ color: "#ff8a80" }}>{err}</p>}
    </section>

    <main>
      {!results.length && <p className="empty">No matches. Try another mood or turn off a streaming filter.</p>}
      <Row title={moods.length || text ? "Top picks for your mood" : "Top rated right now"} items={results.slice(0, 12)} open={setSel} />
      {(Object.keys(SERVICES) as Service[]).map((s) => <Row key={s} title={`Because it's on ${SERVICES[s].name}`} items={results.filter((r) => r.movie.services.includes(s)).slice(0, 10)} open={setSel} />)}
    </main>

    {sel && (<div className="modal" onClick={() => setSel(null)} role="dialog" aria-modal="true" aria-label={sel.title}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="top" style={{ ["--pg" as string]: grad(sel) }}><div className="thumb"><Poster m={sel} /></div><h1>{sel.title}</h1></div>
        <div className="body"><button className="close" onClick={() => setSel(null)} aria-label="Close">×</button>
          <div className="meta"><span>{sel.year}</span><span>{sel.runtime} min</span><span>★ {sel.rating}</span></div>
          <p style={{ margin: "8px 0 14px" }}>{sel.overview}</p>
          <div>{sel.genres.map((g) => <span key={g} className="pill">{g}</span>)}{sel.moods.map((g) => <span key={g} className="pill">{g}</span>)}</div>
          <p className="note" style={{ margin: "8px 0" }}>Streaming on</p>
          <div>{sel.services.map((s) => <a key={s} className="pill svcpill" style={{ ["--c" as string]: SERVICES[s].color }} href={SERVICES[s].url} target="_blank" rel="noreferrer">{SERVICES[s].name}</a>)}</div>
          <div className="btns" style={{ margin: "14px 0" }}><button className="btn save" onClick={() => toggleSave(sel.id)}>{saved.includes(sel.id) ? "Remove from My List" : "Add to My List"}</button></div>
          {data && data.similar.length > 0 && <><h2 className="rowh" style={{ padding: 0 }}>More like this</h2><div className="scroller" style={{ padding: "6px 0" }}>
            {data.similar.map((m) => <button key={m.id} className="card" onClick={() => setSel(m)}><Poster m={m} /></button>)}</div></>}
        </div></div></div>)}
  </>);
}
