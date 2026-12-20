"use client";

import { useMemo, useState } from "react";
import { useQuery } from "convex/react";
import { makeFunctionReference } from "convex/server";
import type { CmsDashboard } from "@/lib/cms-types";
import { useCmsPreview } from "./cms-preview";
import { CmsTopbar } from "./cms-topbar";

type Row = { day: string; key: string; count: number };
const getStatsRef = makeFunctionReference<"query", { fromDay: string }, Row[]>("cms:getStats");

const RANGES = [7, 28, 90] as const;

function dayString(offset: number) {
  const local = new Date(Date.now() + 7 * 3600 * 1000 - offset * 86400000);
  return local.toISOString().slice(0, 10);
}

function sum(rows: Row[], pred: (key: string) => boolean) {
  return rows.reduce((n, r) => (pred(r.key) ? n + r.count : n), 0);
}

function Change({ now, before }: { now: number; before: number }) {
  if (!before && !now) return null;
  if (!before) return <span className="cms-stat-change is-up">new</span>;
  const pct = Math.round(((now - before) / before) * 100);
  return (
    <span className={`cms-stat-change ${pct >= 0 ? "is-up" : "is-down"}`}>
      {pct >= 0 ? "▲" : "▼"} {Math.abs(pct)}%
    </span>
  );
}

function Bars({ items, unit, detail }: { items: { label: string; value: number; title?: string }[]; unit?: string; detail?: boolean }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className={`cms-bars${detail ? " is-detail" : ""}`}>
      {items.map((item) => (
        <li key={item.label} title={item.title ?? `${item.value} ${unit ?? ""}`}>
          <span className="cms-bar-label">{item.label}</span>
          <span className="cms-bar-track">
            <span className="cms-bar-fill" style={{ width: `${(item.value / max) * 100}%` }} />
          </span>
          <span className="cms-bar-value">{detail && item.title ? item.title : item.value}</span>
        </li>
      ))}
    </ul>
  );
}

export function StatsView({ dashboard }: { dashboard: CmsDashboard }) {
  const [range, setRange] = useState<(typeof RANGES)[number]>(28);
  const preview = useCmsPreview();
  const live = useQuery(getStatsRef, preview ? "skip" : { fromDay: dayString(179) });
  const all = preview?.stats ?? live;

  const view = useMemo(() => {
    if (!all) return null;
    const start = dayString(range - 1);
    const prevStart = dayString(range * 2 - 1);
    const cur = all.filter((r) => r.day >= start);
    const prev = all.filter((r) => r.day >= prevStart && r.day < start);
    const total = (rows: Row[], key: string) => sum(rows, (k) => k === key);
    const days = Array.from({ length: range }, (_, i) => dayString(range - 1 - i));
    const daily = days.map((d) => ({
      day: d,
      visitors: sum(cur.filter((r) => r.day === d), (k) => k === "visitors"),
      views: sum(cur.filter((r) => r.day === d), (k) => k === "views"),
    }));
    const by = (prefix: string) => {
      const map = new Map<string, number>();
      for (const r of cur) if (r.key.startsWith(prefix)) map.set(r.key.slice(prefix.length), (map.get(r.key.slice(prefix.length)) ?? 0) + r.count);
      return map;
    };
    return {
      visitors: [total(cur, "visitors"), total(prev, "visitors")],
      views: [total(cur, "views"), total(prev, "views")],
      finishes: [total(cur, "finishes"), total(prev, "finishes")],
      engage: [total(cur, "engage"), total(prev, "engage")],
      daily,
      stories: by("story:"),
      chapters: by("chapter:"),
      finished: by("finish:"),
      sources: by("source:"),
      devices: by("device:"),
      hours: by("hour:"),
      events: by("event:"),
    };
  }, [all, range]);

  const [openStory, setOpenStory] = useState<string | null>(null);

  if (!view) {
    return (
      <div className="cms-content">
        <CmsTopbar title="Stats" />
        <p className="cms-hint">Loading…</p>
      </div>
    );
  }

  const titleOf = (slug: string) => dashboard.stories.find((s) => s.slug === slug)?.title ?? slug;
  const topStories = [...view.stories.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
  const maxDaily = Math.max(1, ...view.daily.map((d) => d.views));
  const sourceLabel: Record<string, string> = { direct: "Direct / typed", facebook: "Facebook", google: "Google", discord: "Discord", instagram: "Instagram", x: "X / Twitter", tiktok: "TikTok", other: "Other sites", juliet: "Letters to J'uliet links" };

  return (
    <div className="cms-content cms-stats">
      <CmsTopbar title="Stats" />
      <div className="cms-stats-head">
        <p className="cms-hint">Anonymous counts only. Your own visits aren&apos;t counted. Times are Vietnam/Bangkok time.</p>
        <div className="cms-text-tabs" role="tablist">
          {RANGES.map((r) => (
            <button key={r} type="button" role="tab" aria-selected={range === r} className={`cms-text-tab${range === r ? " is-active" : ""}`} onClick={() => setRange(r)}>
              {r} days
            </button>
          ))}
        </div>
      </div>

      <dl className="cms-stat-row">
        {[
          ["Readers", view.visitors, "different people per day, added up"],
          ["Views", view.views, "pages and chapters opened"],
          ["Chapters finished", view.finishes, "read to the end"],
          ["Engagement", view.engage, "redacted scenes opened, art revealed, songs played"],
        ].map(([label, pair, hint]) => (
          <div key={label as string} className="cms-stat-big" title={hint as string}>
            <dt>{label as string}</dt>
            <dd>
              {(pair as number[])[0]} <Change now={(pair as number[])[0]} before={(pair as number[])[1]} />
            </dd>
          </div>
        ))}
      </dl>

      <section className="cms-section">
        <h2 className="cms-section-title">Daily views</h2>
        <div className="cms-daily" aria-label="Views per day">
          {view.daily.map((d) => (
            <span key={d.day} className="cms-daily-col" title={`${d.day}: ${d.views} views, ${d.visitors} readers`}>
              <span className="cms-daily-bar" style={{ height: `${(d.views / maxDaily) * 100}%` }} />
            </span>
          ))}
        </div>
        <p className="cms-daily-axis"><span>{view.daily[0]?.day.slice(5)}</span><span>today</span></p>
      </section>

      <div className="cms-stats-grid">
        <section className="cms-section">
          <h2 className="cms-section-title">Most-read stories</h2>
          {topStories.length === 0 ? <p className="cms-hint">No reads yet.</p> : (
            <ul className="cms-stat-list">
              {topStories.map(([slug, count]) => {
                const story = dashboard.stories.find((s) => s.slug === slug);
                const open = openStory === slug;
                return (
                  <li key={slug}>
                    <button type="button" className="cms-stat-story" onClick={() => setOpenStory(open ? null : slug)} aria-expanded={open}>
                      <span>{titleOf(slug)}</span>
                      <span className="cms-bar-value">{count} views {open ? "▴" : "▾"}</span>
                    </button>
                    {open && story ? (
                      <div className="cms-readthrough">
                        <p className="cms-hint">Readers per chapter (opened → finished). A drop between chapters shows where people stop.</p>
                        <Bars
                          items={story.chapters
                            .filter((c) => c.status === "published")
                            .map((c) => {
                              const opened = view.chapters.get(`${slug}:${c.slug}`) ?? 0;
                              const fin = view.finished.get(`${slug}:${c.slug}`) ?? 0;
                              return { label: c.title, value: opened, title: `${opened} opened · ${fin} finished` };
                            })}
                          unit="opened"
                          detail
                        />
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="cms-section">
          <h2 className="cms-section-title">When people read</h2>
          {(() => {
            const hrs = Array.from({ length: 24 }, (_, h) => view.hours.get(String(h)) ?? 0);
            const max = Math.max(1, ...hrs);
            const peak = hrs.indexOf(Math.max(...hrs));
            return (
              <>
                <div className="cms-daily cms-hours" aria-label="Views by hour">
                  {hrs.map((n, h) => (
                    <span key={h} className="cms-daily-col" title={`${String(h).padStart(2, "0")}:00 · ${n} views`}>
                      <span className={`cms-daily-bar${h === peak && n ? " is-peak" : ""}`} style={{ height: `${(n / max) * 100}%` }} />
                    </span>
                  ))}
                </div>
                <p className="cms-daily-axis"><span>00</span><span>06</span><span>12</span><span>18</span><span>23</span></p>
                {hrs[peak] ? <p className="cms-hint">Busiest around <b>{String(peak).padStart(2, "0")}:00</b>, a good time to post new chapters.</p> : null}
              </>
            );
          })()}
        </section>

        <section className="cms-section">
          <h2 className="cms-section-title">Where readers come from</h2>
          <Bars items={[...view.sources.entries()].sort((a, b) => b[1] - a[1]).map(([k, n]) => ({ label: sourceLabel[k] ?? k, value: n }))} unit="readers" />
          <h2 className="cms-section-title">Phone or computer</h2>
          <Bars items={[["phone", "Phone"], ["computer", "Computer"]].map(([k, l]) => ({ label: l, value: view.devices.get(k) ?? 0 }))} unit="readers" />
          <h2 className="cms-section-title">Little things they open</h2>
          <Bars items={[["redact", "Redacted scenes"], ["vision", "Author's vision"], ["song", "Songs"]].map(([k, l]) => ({ label: l, value: view.events.get(k) ?? 0 }))} />
        </section>
      </div>
    </div>
  );
}
