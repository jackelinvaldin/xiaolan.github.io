"use client";

import Link from "next/link";
import { useCallback, useDeferredValue, useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import {
  Shuffle,
  BookOpen,
  ChartBar,
  Crown,
  Fire,
  MagnifyingGlass,
  Sparkle,
  Star,
  Trophy
} from "@/components/ui/icons";
import { PLAN, TOTAL_WORDS, WORDS, dayOf, pageOf, type WordEntry } from "@/lib/data/words";
import { parseResumeState, type ResumeState } from "@/lib/words-resume";
import { useMockSession } from "@/components/auth/useMockSession";
import { SpeakButton } from "@/components/reader/SpeakButton";
import { cn } from "@/lib/utils";

type Status = "known" | "fuzzy" | "unknown";
type Row = { status: Status | null; favourite: boolean; reviewCount: number };
type Mode = "en2zh" | "zh2en";
type Pace = "fast" | "normal";
type View = "home" | "study" | "list" | "board";

const STATUS_META: Record<Status, { label: string; key: string; chip: string; btn: string }> = {
  known: { label: "记住", key: "3", chip: "bg-ok-tint text-ok", btn: "bg-ok-tint text-ok border-ok/30 hover:border-ok" },
  fuzzy: { label: "模糊", key: "2", chip: "bg-warn-tint text-warn", btn: "bg-warn-tint text-warn border-warn/30 hover:border-warn" },
  unknown: { label: "没记住", key: "1", chip: "bg-bad-tint text-bad", btn: "bg-bad-tint text-bad border-bad/30 hover:border-bad" }
};

const BAR_COLORS = ["#82c7ff", "#ff9fe6", "#a78bfa", "#34d399", "#fbbf24", "#fb7185", "#38bdf8", "#f472b6"];
const GUEST_KEY = "zq-words-guest-v1";

function todayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function diffDays(a: string, b: string) {
  return Math.round((Date.parse(a) - Date.parse(b)) / 86400000);
}
function shuffleArr<T>(arr: T[]) {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
const wordByN = new Map(WORDS.map((w) => [w.n, w]));

type StudyConfig = { id: string; title: string; subtitle: string; base: number[]; groups?: { label: string; ns: number[] }[] };

/** 进入背词后把卡片区带到视野里，不用再手动往下滚。 */
function revealStudy() {
  requestAnimationFrame(() => document.getElementById("study")?.scrollIntoView({ block: "start" }));
}

function ConfettiLite() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => ({
        left: `${(i * 61) % 100}%`,
        delay: `${(i % 8) * 0.09}s`,
        color: BAR_COLORS[i % BAR_COLORS.length],
        round: i % 3 === 0
      })),
    []
  );
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {pieces.map((p, i) => (
        <span
          key={i}
          className="words-confetti-piece"
          style={{ left: p.left, background: p.color, animationDelay: p.delay, borderRadius: p.round ? "50%" : "2px" }}
        />
      ))}
    </div>
  );
}

export function WordsModule() {
  const session = useMockSession();
  const loggedIn = session.ready && Boolean(session.id);

  const [view, setView] = useState<View>("home");
  const [progress, setProgress] = useState<Map<number, Row>>(new Map());
  const [loaded, setLoaded] = useState(false);
  const [barColor, setBarColor] = useState("#82c7ff");
  // Pace preference saved on the profile (server-side / guest localStorage);
  // the live session pace below can differ while a resumed session is active.
  const [profilePace, setProfilePace] = useState<Pace>("fast");
  const [startDate, setStartDate] = useState<string>(todayKey());
  const [streak, setStreak] = useState(0);
  const [studyDaysCount, setStudyDaysCount] = useState(0);
  const [notice, setNotice] = useState("");
  // Saved study position (server-side for logged-in users, localStorage for guests).
  const [homeResume, setHomeResume] = useState<ResumeState | null>(null);

  // ---- persistence -------------------------------------------------------
  const pendingRef = useRef<Map<number, { wordN: number; status?: Status | null; favourite?: boolean }>>(new Map());
  const flushTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flush = useCallback(async () => {
    if (!session.id) return;
    const items = [...pendingRef.current.values()];
    if (!items.length) return;
    pendingRef.current.clear();
    try {
      await fetch("/api/words/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
        keepalive: true
      });
    } catch {
      items.forEach((item) => pendingRef.current.set(item.wordN, item)); // retry on next flush
    }
  }, [session.id]);

  const queueSave = useCallback(
    (item: { wordN: number; status?: Status | null; favourite?: boolean }) => {
      if (!session.id) return;
      pendingRef.current.set(item.wordN, { ...pendingRef.current.get(item.wordN), ...item });
      if (flushTimer.current) clearTimeout(flushTimer.current);
      flushTimer.current = setTimeout(() => void flush(), 600);
    },
    [flush, session.id]
  );

  useEffect(() => {
    const onHide = () => void flush();
    window.addEventListener("pagehide", onHide);
    return () => window.removeEventListener("pagehide", onHide);
  }, [flush]);

  // ---- initial load ------------------------------------------------------
  useEffect(() => {
    if (!session.ready) return;
    let cancelled = false;
    // Reset per-user state first so one user's saved position can never leak
    // into another user's session on the same browser.
    setStudy(null);
    setHomeResume(null);
    setView("home");
    autoRestoredRef.current = false;
    lastResumeJsonRef.current = null;
    pendingResumeRef.current = undefined;
    (async () => {
      if (session.id) {
        try {
          const res = await fetch("/api/words/progress", { cache: "no-store" });
          const data = await res.json();
          if (cancelled) return;
          const map = new Map<number, Row>();
          for (const row of data.progress ?? []) {
            map.set(row.wordN, { status: row.status, favourite: row.favourite, reviewCount: row.reviewCount });
          }
          setProgress(map);
          if (data.profile) {
            setBarColor(data.profile.barColor ?? "#82c7ff");
            if (data.profile.paceMode === "fast" || data.profile.paceMode === "normal") {
              setProfilePace(data.profile.paceMode);
              setPace(data.profile.paceMode);
            }
            if (data.profile.startDate) setStartDate(data.profile.startDate);
            setStreak(data.profile.streak ?? 0);
            setStudyDaysCount(data.profile.studyDays?.length ?? 0);
            const resume = parseResumeState(data.profile.resume);
            if (resume) setHomeResume(resume);
          }
        } catch { /* keep empty state */ }
      } else {
        try {
          const raw = localStorage.getItem(GUEST_KEY);
          if (raw) {
            const saved = JSON.parse(raw) as { rows: [number, Row][]; startDate?: string; barColor?: string; pace?: unknown; resume?: unknown };
            if (!cancelled) {
              setProgress(new Map(saved.rows));
              if (saved.startDate) setStartDate(saved.startDate);
              if (saved.barColor) setBarColor(saved.barColor);
              if (saved.pace === "fast" || saved.pace === "normal") {
                setProfilePace(saved.pace);
                setPace(saved.pace);
              }
              const resume = parseResumeState(saved.resume);
              if (resume) setHomeResume(resume);
            }
          }
        } catch { /* ignore */ }
      }
      if (!cancelled) setLoaded(true);
    })();
    return () => { cancelled = true; };
  }, [session.ready, session.id]);

  // guest local persistence (marks + settings + study position, this device only)
  useEffect(() => {
    if (!loaded || session.id) return;
    try {
      localStorage.setItem(GUEST_KEY, JSON.stringify({ rows: [...progress.entries()], startDate, barColor, pace: profilePace, resume: homeResume }));
    } catch { /* ignore */ }
  }, [progress, startDate, barColor, profilePace, homeResume, loaded, session.id]);

  const saveSettings = useCallback(
    async (patch: { barColor?: string; startDate?: string; paceMode?: Pace }) => {
      if (patch.barColor) setBarColor(patch.barColor);
      if (patch.startDate) setStartDate(patch.startDate);
      if (patch.paceMode) {
        setProfilePace(patch.paceMode);
        setPace(patch.paceMode);
      }
      if (!session.id) return;
      try {
        await fetch("/api/words/settings", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch)
        });
      } catch { /* optimistic UI keeps the choice */ }
    },
    [session.id]
  );

  // ---- derived stats -----------------------------------------------------
  const stats = useMemo(() => {
    let known = 0, fuzzy = 0, unknown = 0, fav = 0;
    progress.forEach((row) => {
      if (row.status === "known") known++;
      else if (row.status === "fuzzy") fuzzy++;
      else if (row.status === "unknown") unknown++;
      if (row.favourite) fav++;
    });
    return { known, fuzzy, unknown, fav, marked: known + fuzzy + unknown };
  }, [progress]);

  const focusDay = useMemo(() => {
    const idx = diffDays(todayKey(), startDate) + 1;
    return Math.min(7, Math.max(1, idx));
  }, [startDate]);
  const focus = PLAN[focusDay - 1];
  const focusMarked = useMemo(() => {
    let c = 0;
    for (let n = focus.from; n <= focus.to; n++) if (progress.get(n)?.status) c++;
    return c;
  }, [progress, focus]);

  const weakQueue = useCallback(
    (beforeN: number) =>
      WORDS.filter((w) => w.n < beforeN)
        .filter((w) => {
          const s = progress.get(w.n)?.status;
          return s === "fuzzy" || s === "unknown";
        })
        .sort((a, b) => {
          const sa = progress.get(a.n)?.status === "unknown" ? 0 : 1;
          const sb = progress.get(b.n)?.status === "unknown" ? 0 : 1;
          const fa = progress.get(a.n)?.favourite ? 0 : 1;
          const fb = progress.get(b.n)?.favourite ? 0 : 1;
          return sa - sb || fa - fb || a.n - b.n;
        })
        .map((w) => w.n),
    [progress]
  );

  const weakBeforeToday = useMemo(() => weakQueue(focus.from), [weakQueue, focus]);
  const weakAll = useMemo(() => weakQueue(TOTAL_WORDS + 1), [weakQueue]);

  const badges = useMemo(() => {
    const list: { icon: string; label: string; got: boolean }[] = [
      { icon: "🌱", label: "初露锋芒 · 标记第 1 个词", got: stats.marked >= 1 },
      { icon: "💯", label: "百词斩 · 记住 100 词", got: stats.known >= 100 },
      { icon: "🎐", label: "半程粉蓝 · 标记 440 词", got: stats.marked >= 440 },
      { icon: "⭐", label: "收藏家 · 收藏 20 词", got: stats.fav >= 20 },
      { icon: "🔥", label: "三日连燃 · 连续学习 3 天", got: streak >= 3 || studyDaysCount >= 3 },
      { icon: "👑", label: "880 全清 · 全部标记完成", got: stats.marked >= TOTAL_WORDS }
    ];
    return list;
  }, [stats, streak, studyDaysCount]);

  // ---- study session -----------------------------------------------------
  const [study, setStudy] = useState<StudyConfig | null>(null);
  const [queue, setQueue] = useState<number[]>([]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [mode, setMode] = useState<Mode>("en2zh");
  const [pace, setPace] = useState<Pace>("fast");
  const [shuffled, setShuffled] = useState(false);
  const [groupIdx, setGroupIdx] = useState(-1);
  const [finished, setFinished] = useState(false);
  const [celebrate, setCelebrate] = useState(false);

  // ---- resume state (save / restore the exact study position) ------------
  const resumeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingResumeRef = useRef<ResumeState | null | undefined>(undefined);
  const lastResumeJsonRef = useRef<string | null>(null);
  const autoRestoredRef = useRef(false);

  const flushResume = useCallback(async () => {
    if (!session.id) return;
    const payload = pendingResumeRef.current;
    if (payload === undefined) return;
    pendingResumeRef.current = undefined;
    try {
      await fetch("/api/words/resume", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resume: payload }),
        keepalive: true
      });
    } catch {
      if (pendingResumeRef.current === undefined) pendingResumeRef.current = payload; // retry on next flush
    }
  }, [session.id]);

  const queueResumeSave = useCallback(
    (next: ResumeState | null) => {
      pendingResumeRef.current = next;
      if (!session.id) return; // guests persist through the localStorage effect instead
      if (resumeTimer.current) clearTimeout(resumeTimer.current);
      resumeTimer.current = setTimeout(() => void flushResume(), 600);
    },
    [flushResume, session.id]
  );

  useEffect(() => {
    const onHide = () => void flushResume();
    window.addEventListener("pagehide", onHide);
    return () => window.removeEventListener("pagehide", onHide);
  }, [flushResume]);

  const clearResume = useCallback(() => {
    lastResumeJsonRef.current = "null";
    setHomeResume(null);
    queueResumeSave(null);
  }, [queueResumeSave]);

  const restoreResume = useCallback((r: ResumeState, withNotice = false) => {
    lastResumeJsonRef.current = JSON.stringify(r);
    setStudy({ id: r.id, title: r.title, subtitle: r.subtitle, base: r.base, groups: r.groups });
    setQueue(r.queue);
    setIndex(r.index);
    setMode(r.mode);
    setPace(r.pace);
    setShuffled(r.shuffled);
    setGroupIdx(r.groupIdx);
    setFlipped(false);
    setFinished(false);
    setCelebrate(false);
    setView("study");
    if (withNotice) setNotice(`已回到上次的位置：第 ${r.index + 1} / ${r.queue.length} 张，继续加油～`);
  }, []);

  // On entry, a saved position takes the user straight back into the study view.
  useEffect(() => {
    if (!loaded || autoRestoredRef.current) return;
    if (homeResume && view === "home" && !study) {
      autoRestoredRef.current = true;
      restoreResume(homeResume, true);
    }
  }, [loaded, homeResume, view, study, restoreResume]);

  // Persist the position as it changes during an active session; finishing clears it.
  useEffect(() => {
    if (!loaded || view !== "study" || !study) return;
    if (finished) {
      if (lastResumeJsonRef.current !== "null") clearResume();
      return;
    }
    if (!queue.length) return;
    const r: ResumeState = {
      id: study.id,
      title: study.title,
      subtitle: study.subtitle,
      base: study.base,
      groups: study.groups,
      queue,
      index: Math.min(index, queue.length - 1),
      mode,
      pace,
      shuffled,
      groupIdx
    };
    const json = JSON.stringify(r);
    if (json === lastResumeJsonRef.current) return;
    lastResumeJsonRef.current = json;
    setHomeResume(r);
    queueResumeSave(r);
  }, [loaded, view, study, queue, index, mode, pace, shuffled, groupIdx, finished, queueResumeSave, clearResume]);

  const restartFromResume = useCallback(() => {
    if (!homeResume) return;
    const cfg: StudyConfig = {
      id: homeResume.id,
      title: homeResume.title,
      subtitle: homeResume.subtitle,
      base: homeResume.base,
      groups: homeResume.groups
    };
    clearResume();
    setShuffled(false);
    openStudy(cfg);
  }, [homeResume, clearResume]);

  const openStudy = useCallback((cfg: StudyConfig, startAt = 0) => {
    setStudy(cfg);
    setGroupIdx(-1);
    setQueue(cfg.base);
    setIndex(startAt);
    // A fresh (non-resumed) session starts in the saved profile pace.
    setPace(profilePace);
    setFlipped(false);
    setFinished(false);
    setCelebrate(false);
    setView("study");
    revealStudy();
  }, [profilePace]);

  const openDay = useCallback(
    (day: number) => {
      const plan = PLAN[day - 1];
      const ns: number[] = [];
      for (let n = plan.from; n <= plan.to; n++) ns.push(n);
      const groups: { label: string; ns: number[] }[] = [];
      for (let i = 0; i < ns.length; i += 20) {
        const slice = ns.slice(i, i + 20);
        groups.push({ label: `第${pageOf(slice[0])}页`, ns: slice });
      }
      openStudy({ id: `day-${day}`, title: `Day ${day}`, subtitle: `${plan.pages} · ${plan.from}–${plan.to} 号 · ${ns.length} 词`, base: ns, groups });
    },
    [openStudy ]
  );

  const applyQueue = useCallback(
    (ns: number[], useShuffle: boolean) => {
      setQueue(useShuffle ? shuffleArr(ns) : ns);
      setIndex(0);
      setFlipped(false);
      setFinished(false);
    },
    []
  );

  const currentN = queue[index];
  const current: WordEntry | undefined = currentN ? wordByN.get(currentN) : undefined;
  const currentRow = currentN ? progress.get(currentN) : undefined;

  const mark = useCallback(
    (status: Status) => {
      if (!currentN) return;
      setProgress((prev) => {
        const next = new Map(prev);
        const old = next.get(currentN) ?? { status: null, favourite: false, reviewCount: 0 };
        next.set(currentN, { ...old, status, reviewCount: old.reviewCount + 1 });
        return next;
      });
      queueSave({ wordN: currentN, status });
      // Fast pace: marking auto-advances (last card finishes). Normal pace:
      // the card stays put and its status updates in place; the user moves
      // on with the 「下一个」 button.
      if (pace !== "fast") return;
      if (index + 1 >= queue.length) {
        setFinished(true);
        setCelebrate(true);
        void flush();
      } else {
        setIndex(index + 1);
        setFlipped(false);
      }
    },
    [currentN, index, queue.length, queueSave, flush, pace]
  );

  const goNext = () => {
    if (index + 1 >= queue.length) {
      setFinished(true);
      setCelebrate(true);
      void flush();
    } else {
      setIndex(index + 1);
      setFlipped(false);
    }
  };
  const goPrev = () => {
    if (index === 0) return;
    setIndex(index - 1);
    setFlipped(false);
  };

  // 键盘背词：空格翻面，1 / 2 / 3 标记，左右键切换
  const onStudyKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest("input, select, textarea, dialog")) return;
    if (event.key === "1") mark("unknown");
    else if (event.key === "2") mark("fuzzy");
    else if (event.key === "3") mark("known");
    else if (event.key === "ArrowRight") goNext();
    else if (event.key === "ArrowLeft") goPrev();
    else if (event.key === " " && !target?.closest("button, a, [role=button]")) setFlipped((value) => !value);
    else return;
    event.preventDefault();
  });
  const studying = view === "study" && !finished && Boolean(current);
  useEffect(() => {
    if (!studying) return;
    const handler = (event: KeyboardEvent) => onStudyKey(event);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [studying]);

  const toggleFav = useCallback(
    (n: number) => {
      const nextFav = !progress.get(n)?.favourite;
      setProgress((prev) => {
        const next = new Map(prev);
        const old = next.get(n) ?? { status: null, favourite: false, reviewCount: 0 };
        next.set(n, { ...old, favourite: nextFav });
        return next;
      });
      queueSave({ wordN: n, favourite: nextFav });
    },
    [progress, queueSave]
  );

  const resetAll = useCallback(async () => {
    if (!window.confirm("确定要清空全部背诵标记吗？排行榜进度也会归零，此操作不可恢复。")) return;
    setProgress(new Map());
    pendingRef.current.clear();
    clearResume();
    if (session.id) {
      try { await fetch("/api/words/progress", { method: "DELETE" }); } catch { /* ignore */ }
    } else {
      localStorage.removeItem(GUEST_KEY);
    }
    setNotice("已清空全部标记，可以重新开始啦。");
  }, [session.id, clearResume]);

  // ---- list view ----------------------------------------------------------
  const [query, setQuery] = useState("");
  const [listDay, setListDay] = useState(0);
  const [listFilter, setListFilter] = useState<"all" | Status | "unmarked" | "fav">("all");
  const [shown, setShown] = useState(150);
  const deferredQuery = useDeferredValue(query);
  const filtered = useMemo(() => {
    if (view !== "list") return [];
    const q = deferredQuery.trim().toLowerCase();
    return WORDS.filter((w) => {
      if (listDay && dayOf(w.n) !== listDay) return false;
      const row = progress.get(w.n);
      if (listFilter === "fav" && !row?.favourite) return false;
      if (listFilter === "unmarked" && row?.status) return false;
      if ((listFilter === "known" || listFilter === "fuzzy" || listFilter === "unknown") && row?.status !== listFilter) return false;
      if (q && !w.word.toLowerCase().includes(q) && !w.meaning.includes(q)) return false;
      return true;
    });
  }, [view, deferredQuery, listDay, listFilter, progress]);

  const percent = Math.round((stats.marked / TOTAL_WORDS) * 1000) / 10;
  const ringPct = focus ? (focusMarked / (focus.to - focus.from + 1)) * 100 : 0;

  return (
    <div className="relative">
      {/* header stats */}
      <div className="flex flex-wrap items-center gap-3">
        <span className="rounded-full border border-line bg-card px-4 py-2 text-sm text-ink-soft">
          总进度 <b className="text-ink">{stats.marked}</b> / {TOTAL_WORDS}（{percent}%）
        </span>
        <span className="rounded-full bg-ok-tint px-4 py-2 text-sm text-ok">记住 {stats.known}</span>
        <span className="rounded-full bg-warn-tint px-4 py-2 text-sm text-warn">模糊 {stats.fuzzy}</span>
        <span className="rounded-full bg-bad-tint px-4 py-2 text-sm text-bad">没记住 {stats.unknown}</span>
        <span className="rounded-full bg-pink-tint px-4 py-2 text-sm text-pink">★ 收藏 {stats.fav}</span>
        {streak > 0 ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-warn-tint px-4 py-2 text-sm text-warn">
            <Fire size={15} weight="fill" /> 连续学习 {streak} 天
          </span>
        ) : null}
        {!loggedIn && session.ready ? (
          <span className="rounded-full border border-pink/30 bg-pink-tint px-4 py-2 text-sm text-pink">
            游客体验中：标记只存在本机，<Link href="/login" className="font-bold underline">登录</Link> 后同步云端并上排行榜
          </span>
        ) : null}
      </div>
      <div className="mt-4 h-3 overflow-hidden rounded-full bg-tint">
        <div
          className="bar-fill"
          style={{ transform: `scaleX(${percent / 100})`, background: `linear-gradient(90deg, ${barColor}, #ff9fe6)` }}
        />
      </div>
      {notice ? <p className="mt-3 text-sm text-primary">{notice}</p> : null}

      {/* tabs */}
      <div className="mt-8 flex flex-wrap gap-2">
        {(
          [
            { key: "home", label: "7 天计划", icon: BookOpen },
            { key: "list", label: "全部词表", icon: MagnifyingGlass },
            { key: "board", label: "排行榜", icon: Trophy }
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setView(tab.key)}
            className={cn(
              "inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition active:scale-95",
              view === tab.key || (tab.key === "home" && view === "study")
                ? "bg-primary text-on-primary"
                : "border border-line bg-card text-ink-soft hover:bg-tint"
            )}
          >
            <tab.icon size={16} weight="fill" /> {tab.label}
          </button>
        ))}
      </div>

      {view === "home" ? (
        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_340px]">
          <div className="grid content-start gap-6">
            {/* continue where you left off */}
            {homeResume ? (
              <section className="relative overflow-hidden rounded-card border border-pink/30 bg-tint p-6">
                <p className="text-sm font-semibold text-pink">📚 继续上次背诵</p>
                <h2 className="mt-2 text-2xl font-bold text-ink">{homeResume.title}</h2>
                <p className="mt-2 text-sm leading-6 text-ink-soft">
                  上次背到第 {homeResume.index + 1} / {homeResume.queue.length} 张，当前单词 #{homeResume.queue[homeResume.index]}，点「继续」就回到那一张。
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button type="button" onClick={() => { restoreResume(homeResume); revealStudy(); }} className="rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-on-primary transition hover:bg-primary-strong active:scale-95">
                    继续背诵
                  </button>
                  <button type="button" onClick={() => restartFromResume()} className="rounded-full border border-line bg-card px-5 py-2.5 text-sm font-bold text-ink-soft transition active:scale-95 hover:bg-tint">
                    重新开始
                  </button>
                </div>
              </section>
            ) : null}

            {/* today task + ring */}
            <section className="relative overflow-hidden rounded-card border border-line bg-card p-6">
              <div className="flex flex-wrap items-center gap-6">
                <div className="relative size-28 shrink-0">
                  <svg viewBox="0 0 100 100" className="size-28 -rotate-90">
                    <circle cx="50" cy="50" r="42" fill="none" stroke="var(--tint)" strokeWidth="10" />
                    <circle
                      cx="50" cy="50" r="42" fill="none" stroke={barColor} strokeWidth="10" strokeLinecap="round"
                      strokeDasharray={`${(ringPct / 100) * 264} 264`}
                      className="transition-[stroke-dasharray] duration-500"
                    />
                  </svg>
                  <div className="absolute inset-0 grid place-items-center text-center">
                    <div>
                      <p className="text-xl font-bold text-ink">{Math.round(ringPct)}%</p>
                      <p className="text-[11px] text-ink-faint">今日任务</p>
                    </div>
                  </div>
                </div>
                <div className="min-w-52 flex-1">
                  <p className="text-sm font-semibold text-pink">TODAY · DAY {focusDay}</p>
                  <h2 className="mt-2 text-2xl font-bold text-ink">
                    今天背 {focus.from}–{focus.to} 号（{focus.pages}）
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-ink-soft">
                    已标记 {focusMarked} / {focus.to - focus.from + 1} 词。
                    {weakBeforeToday.length > 0
                      ? `开始新词前，先清一清前面 ${weakBeforeToday.length} 个薄弱词，记得更牢。`
                      : "前面没有积压的薄弱词，直接开始新词吧。"}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button type="button" onClick={() => openDay(focusDay)} className="rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-on-primary transition hover:bg-primary-strong active:scale-95">
                      开始 Day {focusDay}
                    </button>
                    {weakBeforeToday.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => openStudy({ id: "review", title: "先清薄弱词", subtitle: `Day 1–${focusDay - 1} 的模糊 / 没记住`, base: weakBeforeToday })}
                        className="rounded-full border border-warn/30 bg-warn-tint px-5 py-2.5 text-sm font-bold text-warn transition active:scale-95"
                      >
                        先清薄弱（{weakBeforeToday.length}）
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>
            </section>

            {/* roadmap */}
            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {PLAN.map((plan) => {
                const total = plan.to - plan.from + 1;
                let done = 0;
                for (let n = plan.from; n <= plan.to; n++) if (progress.get(n)?.status) done++;
                const pct = Math.round((done / total) * 100);
                return (
                  <button
                    key={plan.day}
                    type="button"
                    onClick={() => openDay(plan.day)}
                    className={cn(
                      "panel-hover rounded-card border p-5 text-left transition duration-200 active:scale-[0.98]",
                      plan.day === focusDay
                        ? "border-pink/30 bg-card"
                        : "border-line bg-card"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <p className="font-bold text-ink">Day {plan.day}</p>
                      {plan.day === focusDay ? <span className="rounded-full bg-pink-tint px-2.5 py-0.5 text-xs font-bold text-pink">今天</span> : null}
                      {pct === 100 ? <span className="rounded-full bg-ok-tint px-2.5 py-0.5 text-xs font-bold text-ok">完成 🎉</span> : null}
                    </div>
                    <p className="mt-1.5 text-sm text-ink-soft">{plan.pages} · {plan.from}–{plan.to} 号 · {total} 词{plan.day === 7 ? " + 薄弱清仓" : ""}</p>
                    <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-tint">
                      <div className="bar-fill" style={{ transform: `scaleX(${pct / 100})`, background: `linear-gradient(90deg, ${barColor}, #ff9fe6)` }} />
                    </div>
                    <p className="mt-2 text-xs text-ink-faint">{done} / {total} 已标记</p>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => openStudy({ id: "weak-all", title: "薄弱清仓", subtitle: "全部 880 词中的模糊 / 没记住", base: weakAll })}
                className="rounded-card border border-warn/30 bg-warn-tint p-5 text-left transition duration-200 active:scale-[0.98]"
              >
                <p className="font-bold text-warn">薄弱清仓</p>
                <p className="mt-1.5 text-sm text-warn">没记住优先、收藏优先排序 · 当前 {weakAll.length} 词</p>
                <p className="mt-3 text-xs text-warn">随时回炉，直到全部变绿 💪</p>
              </button>
              <button
                type="button"
                onClick={() => {
                  const favs = WORDS.filter((w) => progress.get(w.n)?.favourite).map((w) => w.n);
                  if (favs.length) openStudy({ id: "fav", title: "★ 收藏词", subtitle: `${favs.length} 个收藏`, base: favs });
                }}
                className="rounded-card border border-pink/30 bg-pink-tint p-5 text-left transition duration-200 active:scale-[0.98]"
              >
                <p className="font-bold text-pink">★ 收藏词</p>
                <p className="mt-1.5 text-sm text-pink">当前收藏 {stats.fav} 词</p>
                <p className="mt-3 text-xs text-pink">{stats.fav ? "点开只背收藏的词" : "在卡片上点 ☆ 就能收藏"}</p>
              </button>
            </section>
          </div>

          {/* side: settings + badges */}
          <div className="grid content-start gap-6">
            <section className="rounded-card border border-line bg-card p-6">
              <h3 className="flex items-center gap-2 font-bold text-ink"><Sparkle size={17} weight="fill" className="text-pink" /> 我的小设置</h3>
              <p className="mt-4 text-sm font-bold text-ink-soft">计划开始日期</p>
              <input
                type="date"
                value={startDate}
                onChange={(e) => e.target.value && void saveSettings({ startDate: e.target.value })}
                className="field mt-2 w-full rounded-box px-4 py-2.5 text-sm"
              />
              <p className="mt-5 text-sm font-bold text-ink-soft">排行榜进度条颜色</p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {BAR_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    aria-label={`进度条颜色 ${color}`}
                    onClick={() => void saveSettings({ barColor: color })}
                    className={cn("size-9 rounded-full transition active:scale-90", barColor === color && "ring-2 ring-primary ring-offset-2 ring-offset-card")}
                    style={{ background: color }}
                  />
                ))}
              </div>
              <div className="mt-3 h-3 overflow-hidden rounded-full bg-tint">
                <div className="bar-fill" style={{ transform: `scaleX(0.72)`, background: `linear-gradient(90deg, ${barColor}, #ff9fe6)` }} />
              </div>
              <p className="mt-2 text-xs text-ink-faint">排行榜上你的进度条就是这个颜色啦。</p>
              <button type="button" onClick={() => void resetAll()} className="mt-5 text-xs text-bad underline transition hover:text-bad">
                清空全部标记，重新开始
              </button>
            </section>

            <section className="rounded-card border border-line bg-card p-6">
              <h3 className="flex items-center gap-2 font-bold text-ink"><Trophy size={17} weight="fill" className="text-warn" /> 成就徽章</h3>
              <div className="mt-4 grid gap-2.5">
                {badges.map((badge) => (
                  <div key={badge.label} className={cn("flex items-center gap-3 rounded-box px-3.5 py-2.5 text-sm transition", badge.got ? "bg-tint font-bold text-ink" : "bg-tint text-ink-faint")}>
                    <span className={cn("text-lg", !badge.got && "opacity-40 grayscale")}>{badge.icon}</span>
                    {badge.label}
                    {badge.got ? <span className="ml-auto text-xs text-pink">已点亮</span> : null}
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      ) : null}

      {view === "study" && study ? (
        <section id="study" className="relative mx-auto mt-8 max-w-3xl">
          {celebrate ? <ConfettiLite /> : null}
          <div className="rounded-card border border-line bg-card p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-ink">{study.title}</h2>
                <p className="mt-0.5 text-sm text-ink-faint">{study.subtitle}</p>
              </div>
              <button type="button" onClick={() => setView("home")} className="rounded-full border border-line bg-card px-4 py-2 text-sm text-ink-soft transition active:scale-95 hover:bg-tint">
                ← 回计划
              </button>
            </div>

            {study.groups ? (
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => { setGroupIdx(-1); applyQueue(study.base, shuffled); }}
                  className={cn("rounded-full px-3.5 py-1.5 text-xs font-bold transition active:scale-95", groupIdx === -1 ? "bg-primary text-on-primary" : "bg-tint text-primary")}
                >
                  全部
                </button>
                {study.groups.map((g, i) => (
                  <button
                    key={g.label}
                    type="button"
                    onClick={() => { setGroupIdx(i); applyQueue(g.ns, shuffled); }}
                    className={cn("rounded-full px-3.5 py-1.5 text-xs font-bold transition active:scale-95", groupIdx === i ? "bg-primary text-on-primary" : "bg-tint text-primary")}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            ) : null}

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <div className="flex overflow-hidden rounded-full border border-line">
                {(["en2zh", "zh2en"] as Mode[]).map((m) => (
                  <button key={m} type="button" onClick={() => { setMode(m); setFlipped(false); }} className={cn("px-4 py-2 text-sm font-bold transition active:scale-95", mode === m ? "bg-primary text-on-primary" : "bg-card text-ink-soft")}>
                    {m === "en2zh" ? "英 → 中" : "中 → 英"}
                  </button>
                ))}
              </div>
              <div className="flex overflow-hidden rounded-full border border-line">
                {(["fast", "normal"] as Pace[]).map((p) => (
                  <button key={p} type="button" onClick={() => { if (p !== pace) void saveSettings({ paceMode: p }); }} className={cn("px-4 py-2 text-sm font-bold transition active:scale-95", pace === p ? "bg-primary text-on-primary" : "bg-card text-ink-soft")}>
                    {p === "fast" ? "快速" : "常规"}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => { const next = !shuffled; setShuffled(next); if (study) { const baseNs = groupIdx >= 0 && study.groups ? study.groups[groupIdx].ns : study.base; applyQueue(next ? shuffleArr(baseNs) : baseNs, false); } }}
                className={cn("inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-bold transition active:scale-95", shuffled ? "border-pink/30 bg-pink-tint text-pink" : "border-line bg-card text-ink-soft")}
              >
                <Shuffle size={15} /> 随机打乱 {shuffled ? "开" : "关"}
              </button>
              <span className="ml-auto text-sm text-ink-faint">{queue.length ? `${index + 1} / ${queue.length}` : "0 / 0"}</span>
            </div>
            <p className="mt-2 text-xs text-ink-faint">节奏：快速 = 标记后自动下一张；常规 = 标记后停留，点「下一个」继续。</p>

            {finished ? (
              <div className="relative mt-8 overflow-hidden rounded-card bg-tint px-6 py-12 text-center">
                <p className="text-3xl font-bold text-ink">这一组背完啦 🎉</p>
                <p className="mt-3 text-sm text-ink-soft">标记都已{loggedIn ? "同步保存" : "存到本机（登录后可同步）"}，回计划页看看进度环涨了多少。</p>
                <div className="mt-6 flex flex-wrap justify-center gap-2">
                  <button type="button" onClick={() => { const weak = queue.filter((n) => { const s = progress.get(n)?.status; return s === "fuzzy" || s === "unknown"; }); if (weak.length) applyQueue(weak, shuffled); }} className="rounded-full border border-warn/30 bg-warn-tint px-5 py-2.5 text-sm font-bold text-warn transition active:scale-95">
                    只重背本组薄弱
                  </button>
                  <button type="button" onClick={() => applyQueue(queue, shuffled)} className="rounded-full bg-card px-5 py-2.5 text-sm font-bold text-ink-soft transition active:scale-95">再来一遍</button>
                  <button type="button" onClick={() => setView("home")} className="rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-on-primary transition active:scale-95">回计划页</button>
                </div>
              </div>
            ) : current ? (
              <>
                <div key={`${index}-${current.n}`} className="word-card-in mt-6 [perspective:1200px]">
                  <div
                    role="button"
                    tabIndex={0}
                    aria-label="点击翻卡"
                    data-sfx="flip"
                    onClick={() => setFlipped((v) => !v)}
                    onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setFlipped((v) => !v); } }}
                    className="relative h-72 w-full cursor-pointer select-none transition-transform duration-500 ease-soft [transform-style:preserve-3d]"
                    style={{ transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)" }}
                  >
                    <div className="absolute inset-0 grid place-items-center rounded-card border border-line bg-tint p-8 [backface-visibility:hidden]">
                      <button
                        type="button"
                        aria-label="收藏"
                        data-sfx="star"
                        onClick={(e) => { e.stopPropagation(); toggleFav(current.n); }}
                        className={cn("absolute right-5 top-5 grid size-10 place-items-center rounded-full transition active:scale-90", currentRow?.favourite ? "bg-pink-tint text-pink" : "bg-card text-ink-faint hover:text-pink")}
                      >
                        <Star size={19} weight={currentRow?.favourite ? "fill" : "regular"} />
                      </button>
                      {mode === "en2zh" ? <SpeakButton word={current.word} className="absolute right-[4.25rem] top-5" /> : null}
                      <span className="absolute left-5 top-5 rounded-full bg-card px-2.5 py-1 text-xs text-ink-soft">#{current.n} · 第{pageOf(current.n)}页 · Day {dayOf(current.n)}</span>
                      {currentRow?.status ? <span className={cn("absolute left-5 top-14 rounded-full px-3 py-1 text-xs font-bold", STATUS_META[currentRow.status].chip)}>已标记：{STATUS_META[currentRow.status].label} · 复习 {currentRow.reviewCount} 次</span> : null}
                      {mode === "en2zh" ? (
                        <p className="text-center text-5xl font-bold tracking-tight text-ink md:text-6xl">{current.word}</p>
                      ) : (
                        <div className="text-center text-lg font-bold leading-8 text-ink">
                          {current.meaning.split("\n").map((line, i) => (<p key={i}>{line}</p>))}
                        </div>
                      )}
                      <span className="absolute bottom-5 text-xs text-ink-faint">点击卡片或按空格翻面</span>
                    </div>
                    <div className="absolute inset-0 overflow-y-auto rounded-card border border-pink/30 bg-pink-tint p-8 [backface-visibility:hidden] [transform:rotateY(180deg)]">
                      <SpeakButton word={current.word} className="absolute right-5 top-5" />
                      <p className="text-2xl font-bold text-ink">{current.word}</p>
                      <div className="mt-3 space-y-1.5 text-base leading-7 text-ink-soft">
                        {current.meaning.split("\n").map((line, i) => (<p key={i}>{line}</p>))}
                      </div>
                      {currentRow?.status ? <span className={cn("mt-4 inline-block rounded-full px-3 py-1 text-xs font-bold", STATUS_META[currentRow.status].chip)}>已标记：{STATUS_META[currentRow.status].label} · 复习 {currentRow.reviewCount} 次</span> : null}
                    </div>
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-3 gap-3">
                  {(["unknown", "fuzzy", "known"] as Status[]).map((s) => (
                    <button key={s} type="button" data-sfx={s} onClick={() => mark(s)} className={cn("rounded-box border py-4 font-bold transition-[transform,border-color] duration-150 active:scale-95", STATUS_META[s].btn)}>
                      {STATUS_META[s].label}
                      <kbd aria-hidden="true" className="ml-2 hidden font-sans text-xs font-medium opacity-70 lg:inline">{STATUS_META[s].key}</kbd>
                    </button>
                  ))}
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <button type="button" disabled={index === 0} onClick={goPrev} className="rounded-full border border-line bg-card px-4 py-2 text-sm text-ink-soft transition active:scale-95 disabled:opacity-40">← 上一张</button>
                  <button type="button" onClick={goNext} className={cn("rounded-full px-4 py-2 text-sm transition active:scale-95", pace === "normal" ? "bg-primary font-bold text-on-primary" : "border border-line bg-card text-ink-soft")}>{pace === "normal" ? "下一个 →" : "跳过 →"}</button>
                </div>
              </>
            ) : (
              <p className="mt-10 text-center text-ink-faint">这一组暂时没有单词，去计划页挑一天开始吧。</p>
            )}
          </div>
        </section>
      ) : null}

      {view === "list" ? (
        <section className="mt-8 rounded-card border border-line bg-card p-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-56 flex-1">
              <MagnifyingGlass size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-faint" />
              <input value={query} onChange={(e) => { setQuery(e.target.value); setShown(150); }} placeholder="搜索英文或中文释义…" className="field w-full rounded-full py-2.5 pl-10 pr-4 text-sm" />
            </div>
            <select value={listDay} onChange={(e) => setListDay(Number(e.target.value))} className="field rounded-full px-4 py-2.5 text-sm">
              <option value={0}>全部天数</option>
              {PLAN.map((p) => (<option key={p.day} value={p.day}>Day {p.day}</option>))}
            </select>
            <select value={listFilter} onChange={(e) => setListFilter(e.target.value as typeof listFilter)} className="field rounded-full px-4 py-2.5 text-sm">
              <option value="all">全部状态</option>
              <option value="known">记住</option>
              <option value="fuzzy">模糊</option>
              <option value="unknown">没记住</option>
              <option value="unmarked">未标记</option>
              <option value="fav">★ 收藏</option>
            </select>
            <span className="text-sm text-ink-faint">{filtered.length} 词 · 点一行直接跳去背</span>
          </div>
          <div className="mt-5 grid gap-1.5">
            {filtered.slice(0, shown).map((w) => {
              const row = progress.get(w.n);
              return (
                <button
                  key={w.n}
                  type="button"
                  onClick={() => openStudy({ id: "from-list", title: "词表自测", subtitle: `从 #${w.n} ${w.word} 开始`, base: filtered.map((f) => f.n) }, filtered.findIndex((f) => f.n === w.n))}
                  className="cv-row grid grid-cols-[52px_150px_1fr_auto] items-center gap-3 rounded-box px-3.5 py-2.5 text-left transition hover:bg-tint active:scale-[0.995] max-sm:grid-cols-[40px_110px_1fr_auto]"
                >
                  <span className="text-xs text-ink-faint">#{w.n}</span>
                  <span className="truncate font-bold text-ink">{w.word} {row?.favourite ? <span className="text-pink">★</span> : null}</span>
                  <span className="truncate text-sm text-ink-soft">{w.meaning.replace(/\n/g, " ")}</span>
                  {row?.status ? <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-bold", STATUS_META[row.status].chip)}>{STATUS_META[row.status].label}</span> : <span className="rounded-full bg-tint px-2.5 py-0.5 text-xs text-ink-faint">未标记</span>}
                </button>
              );
            })}
          </div>
          {filtered.length > shown ? (
            <button type="button" onClick={() => setShown((s) => s + 200)} className="mt-5 w-full rounded-full border border-line bg-card py-3 text-sm font-bold text-ink-soft transition active:scale-[0.99] hover:bg-tint">
              显示更多（剩 {filtered.length - shown}）
            </button>
          ) : null}
        </section>
      ) : null}

      {view === "board" ? <Leaderboard loggedIn={loggedIn} myName={session.displayName} /> : null}
    </div>
  );
}

type BoardEntry = {
  rank: number; userId: string; displayName: string; username: string; avatarUrl: string | null;
  known: number; fuzzy: number; unknown: number; marked: number; favourites: number;
  percent: number; barColor: string; streak: number; studyDays: number; isMe: boolean;
};

function Leaderboard({ loggedIn, myName }: { loggedIn: boolean; myName: string }) {
  const [entries, setEntries] = useState<BoardEntry[]>([]);
  const [state, setState] = useState<"loading" | "ok" | "error">("loading");
  const [updatedAt, setUpdatedAt] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/words/leaderboard", { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      const data = await res.json();
      setEntries(data.data ?? []);
      setState("ok");
      setUpdatedAt(new Date().toLocaleTimeString("zh-CN", { hour12: false }));
    } catch {
      setState("error");
    }
  }, []);

  useEffect(() => {
    if (!loggedIn) return;
    void load();
    const timer = setInterval(() => void load(), 30000); // dynamic: refresh every 30s while open
    return () => clearInterval(timer);
  }, [loggedIn, load]);

  if (!loggedIn) {
    return (
      <section className="mt-8 rounded-card border border-line bg-card px-6 py-14 text-center">
        <Trophy size={40} weight="fill" className="mx-auto text-warn" />
        <p className="mt-4 text-xl font-bold text-ink">登录后就能看排行榜啦</p>
        <p className="mt-2 text-sm text-ink-soft">所有登录并开始背诵的同学都会出现在这里，进度实时更新、退出也不会丢。</p>
        <Link href="/login" className="mt-6 inline-block rounded-full bg-primary px-6 py-3 text-sm font-bold text-on-primary transition active:scale-95">去登录</Link>
      </section>
    );
  }

  return (
    <section className="mt-8 rounded-card border border-line bg-card p-6">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="flex items-center gap-2 text-xl font-bold text-ink"><Crown size={21} weight="fill" className="text-warn" /> 背单词排行榜</h2>
        <span className="text-xs text-ink-faint">按「记住」数排名 · 每 30 秒自动刷新{updatedAt ? ` · 更新于 ${updatedAt}` : ""}</span>
        <button type="button" onClick={() => void load()} className="ml-auto rounded-full border border-line bg-card px-4 py-1.5 text-xs font-bold text-ink-soft transition active:scale-95 hover:bg-tint">刷新</button>
      </div>
      {state === "loading" ? <p className="mt-8 text-center text-sm text-ink-faint">加载中…</p> : null}
      {state === "error" ? <p className="mt-8 text-center text-sm text-bad">排行榜加载失败，点刷新再试试。</p> : null}
      {state === "ok" && !entries.length ? <p className="mt-8 text-center text-sm text-ink-faint">还没有人开始背诵，来当第一名吧，{myName}！</p> : null}
      <div className="mt-5 grid gap-2.5">
        {entries.map((entry) => (
          <div
            key={entry.userId}
            className={cn(
              "rounded-card border p-4 transition duration-200 hover:-translate-y-0.5",
              entry.isMe ? "border-pink/30 bg-tint" : "border-line bg-card"
            )}
          >
            <div className="flex flex-wrap items-center gap-3">
              <span className={cn("grid size-9 shrink-0 place-items-center rounded-full text-sm font-bold", entry.rank === 1 ? "bg-[#ffd166] text-[#3a2a05]" : entry.rank === 2 ? "bg-[#d5deec] text-[#24324d]" : entry.rank === 3 ? "bg-[#f3b48a] text-[#40210c]" : "bg-tint text-primary")}>
                {entry.rank}
              </span>
              <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-tint text-sm font-bold text-ink-soft">
                {entry.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={entry.avatarUrl} alt="" className="size-full object-cover" />
                ) : (entry.displayName.slice(0, 1))}
              </span>
              <div className="min-w-32">
                <p className="font-bold text-ink">{entry.displayName} {entry.isMe ? <span className="ml-1 rounded-full bg-pink-tint px-2 py-0.5 text-[11px] font-bold text-pink">我</span> : null}</p>
                <p className="text-xs text-ink-faint">@{entry.username} · 学习 {entry.studyDays} 天{entry.streak > 0 ? ` · 连燃 ${entry.streak} 天 🔥` : ""}</p>
              </div>
              <div className="ml-auto flex flex-wrap gap-1.5 text-xs">
                <span className="rounded-full bg-ok-tint px-2.5 py-1 font-bold text-ok">记住 {entry.known}</span>
                <span className="rounded-full bg-warn-tint px-2.5 py-1 font-bold text-warn">模糊 {entry.fuzzy}</span>
                <span className="rounded-full bg-bad-tint px-2.5 py-1 font-bold text-bad">没记住 {entry.unknown}</span>
                <span className="rounded-full bg-pink-tint px-2.5 py-1 font-bold text-pink">★ {entry.favourites}</span>
              </div>
              <span className="text-sm font-bold text-ink">{entry.percent}%</span>
            </div>
            <div className="mt-3 h-3 overflow-hidden rounded-full bg-tint">
              <div className="bar-fill" style={{ transform: `scaleX(${entry.percent / 100})`, background: `linear-gradient(90deg, ${entry.barColor}, #ff9fe6)` }} />
            </div>
            <p className="mt-1.5 text-right text-[11px] text-ink-faint">{entry.marked} / 880 已标记</p>
          </div>
        ))}
      </div>
      <p className="mt-5 flex items-center gap-1.5 text-xs text-ink-faint"><ChartBar size={14} /> 排行榜实时读取最新保存进度；在「7 天计划」页可以换自己进度条的颜色。</p>
    </section>
  );
}
