import { NextResponse } from "next/server";
import { detectMoods, recommend, similar, type Intent } from "@/lib/recommender";
import { SERVICES, type Mood, type Service } from "@/lib/data";

const MOOD_IDS = ["happy", "sad", "angry", "anxious", "excited", "calm", "romantic", "nostalgic", "curious"];
const WINDOW = 60_000, MAX = 60;
const hits = new Map<string, { n: number; t: number }>();

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  const now = Date.now(), h = hits.get(ip);
  if (h && now - h.t < WINDOW) { if (++h.n > MAX) return NextResponse.json({ error: "Too many requests. Try again in a minute." }, { status: 429 }); }
  else hits.set(ip, { n: 1, t: now });

  let body: any;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Send a JSON body." }, { status: 400 }); }
  const text = typeof body.text === "string" ? body.text.slice(0, 500) : "";
  const picked = (Array.isArray(body.moods) ? body.moods : []).filter((m: string) => MOOD_IDS.includes(m)) as Mood[];
  const detected = detectMoods(text);
  const moods = [...new Set([...picked, ...detected])] as Mood[];
  const services = (Array.isArray(body.services) ? body.services : []).filter((s: string) => s in SERVICES) as Service[];
  const liked = (Array.isArray(body.liked) ? body.liked : []).filter((s: unknown) => typeof s === "string").slice(0, 50) as string[];
  const intent: Intent = body.intent === "lift" ? "lift" : "match";
  const results = recommend({ moods, intent, services, liked });
  const more = body.similarTo ? similar(String(body.similarTo)) : [];
  return NextResponse.json({ moods, detected, intent, results, similar: more });
}
