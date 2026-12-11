import { describe, expect, it } from "vitest";
import { detectMoods, recommend, similar } from "../lib/recommender";

describe("recommender", () => {
  it("detects moods from free text", () => { expect(detectMoods("I feel so lonely and sad tonight")).toContain("sad"); });
  it("lifts a sad mood toward uplifting titles", () => {
    const r = recommend({ moods: ["sad"], intent: "lift" });
    expect(r.length).toBeGreaterThan(0);
    expect(r[0].movie.moods.some((m) => ["happy", "calm", "nostalgic"].includes(m))).toBe(true);
  });
  it("filters by streaming service", () => {
    expect(recommend({ services: ["disney"] }).every((r) => r.movie.services.includes("disney"))).toBe(true);
  });
  it("returns similar titles without the source movie", () => {
    const s = similar("coco"); expect(s.length).toBe(8); expect(s.find((m) => m.id === "coco")).toBeUndefined();
  });
});

import { posterSvg } from "../lib/poster";
import { MOVIES } from "../lib/data";
describe("posters", () => {
  it("generates a valid SVG poster for every movie", () => {
    for (const m of MOVIES) { const s = posterSvg(m); expect(s.startsWith("<svg")).toBe(true); expect(s).toContain(m.year.toString()); }
  });
});
