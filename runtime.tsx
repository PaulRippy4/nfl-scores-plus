// @ts-nocheck
import { draw as drawNative } from "./layouts";
// Runs a Claude-style widget object (initialState, load, actions, render, lockScreen) inside Scripting:
// its state lives in Storage, its buttons run one App Intent, and its pictures are downloaded before drawing.
import { Widget, VStack as SV, Text as ST } from "scripting";
import {
  IMAGES,
  WANTED,
  setFamily,
  VStack,
  Text,
  Button,
  Icon,
  HStack,
} from "./dsl";

const FAMILY = {
  systemSmall: "small",
  systemMedium: "medium",
  systemLarge: "large",
  systemExtraLarge: "extraWide",
  systemExtraLargePortrait: "extraLarge",
};
const LOCK = {
  accessoryCircular: "circular",
  accessoryRectangular: "rectangular",
  accessoryInline: "inline",
};

// Taps that fetch: the widget shows placeholders while they run, like Claude's widgets do.
const BUSY = new Set(["refresh", "feature", "week", "day"]);
const BUSY_MS = 25000;
// Requests to our own site ask for fresh data (no cached copy on the phone),
// and during a tap (refresh, a game, a day, a week) also carry a unique stamp, so no cache can answer
// with an old copy. ESPN requests go out exactly as Claude's widget sends them (no stamp, no extra
// headers): ESPN's busy scoreboard address is kept fresh at its edge, a never-seen address may not be.
// Every request gives up after 12 seconds.
if (!globalThis.__plusFetch) {
  const plain = globalThis.fetch;
  globalThis.__plusFetch = plain;
  globalThis.fetch = (url, opts = {}) => {
    let u = String(url);
    if (/^https:\/\/[^/]*espn(cdn)?\.com\//.test(u)) return plain(u, { timeout: 12, ...opts });
    const tapStamp = globalThis.__plusTap;
    if (tapStamp)
      u += (u.includes("?") ? "&" : "?") + "_=" + tapStamp + "-" + Math.floor(Math.random() * 1e6);
    return plain(u, {
      timeout: 12,
      ...opts,
      headers: { "Cache-Control": "no-cache", Pragma: "no-cache", ...(opts.headers || {}) },
    });
  };
}

// When to ask iOS for the next update. iOS gives each widget only about 40 to 70 updates a day, so asking every
// 5 minutes around the clock uses them up before the games start. Every 5 minutes is kept for live games (and a
// game past its kickoff that isn't live yet); otherwise the next kickoff, or an hour, whichever comes first.
export function nextLoad(state, now, liveMs) {
  const games = [...(state.games || []), ...(state.other || state.wk || []), ...(state.extraGame ? [state.extraGame] : [])];
  if (!games.length || games.some((g) => g.state === "in" || (g.state === "pre" && g.start <= now && now - g.start < 4 * 3600000)))
    return now + liveMs;
  const starts = games.filter((g) => g.state === "pre" && g.start > now).map((g) => g.start + 60000);
  return Math.max(now + liveMs, Math.min(now + 3600000, ...starts));
}

export function makeRuntime(widget, KEY) {
  // The widget's own small store (last moneylines, last ball spot).
  globalThis.storage = {
    get: (k, d = null) => Storage.get(KEY + ":kv:" + k) ?? d,
    set: (k, v) => Storage.set(KEY + ":kv:" + k, v),
  };
  let parameter = "";
  const stateKey = () => KEY + ":state:v523:" + parameter;
  const readState = () => {
    const s = Storage.get(stateKey());
    return s && typeof s === "object"
      ? s
      : JSON.parse(JSON.stringify(widget.initialState));
  };
  const saveState = (s) => Storage.set(stateKey(), s);
  const ctxFor = (family, state, size) => {
    const o = Intl.DateTimeFormat().resolvedOptions();
    return {
      parameter,
      family,
      width: size?.width ?? 364,
      height: size?.height ?? (family === "extraLarge" ? 560 : 382),
      now: Date.now(),
      locale: o.locale || "en-US",
      timeZone: o.timeZone || "America/New_York",
      state,
    };
  };

  // A button tap: run the action on the saved state, save it, redraw.
  async function act(json) {
    let msg = {};
    try {
      msg = JSON.parse(json);
    } catch (e) {}
    parameter = String(msg.parameter ?? "");
    const state = readState(),
      ctx = ctxFor(msg.family || "large", state, null);
    const f = widget.actions?.[msg.action];
    // Draw the placeholder state first, so the tap visibly does something while data loads.
    const busy = !!f && BUSY.has(msg.action);
    if (busy) {
      state.busy = Date.now();
      saveState(state);
      Widget.reloadAll();
    }
    const t0 = Date.now();
    let result = "ok";
    if (f) {
      if (busy) {
        globalThis.__plusTap = t0;
        // Fresh scores are saved as soon as they arrive, so a tap that iOS cuts short still shows them.
        // Games keep their last picks, chart and last play until the full load finishes.
        globalThis.__plusEarly = (games) => {
          try {
            const old = new Map((readState().games || []).map((g) => [g.id, g]));
            const merged = games.map((g) => {
              const o = old.get(g.id);
              if (!o) return g;
              const fresh = Object.fromEntries(Object.entries(g).filter(([, v]) => v != null));
              return { ...o, ...fresh };
            });
            saveState({ ...readState(), games: merged });
          } catch (e) {}
        };
      }
      try {
        await f(ctx, msg.args);
      } catch (e) {
        result = String(e?.message || e).slice(0, 120);
        console.log("action failed: " + result);
      } finally {
        globalThis.__plusTap = 0;
        globalThis.__plusEarly = null;
      }
    }
    ctx.state.busy = null;
    saveState(ctx.state);
    // Tap log (last 12), printed when the script is run in the app.
    try {
      const g = (ctx.state.games || [])[0];
      const log = Storage.get(KEY + ":log") || [];
      log.unshift({ at: t0, action: msg.action, ms: Date.now() - t0, result, game: g ? g.a?.abbr + " " + g.a?.score + "-" + g.h?.score + " " + g.h?.abbr + " " + (g.clock || g.state || "") : "" });
      Storage.set(KEY + ":log", log.slice(0, 12));
    } catch (e) {}
    // iOS also reloads a Home Screen widget when a button's intent returns, but the in-app preview
    // only redraws on this call (without it the preview stays on placeholders).
    Widget.reloadAll();
  }

  async function images(urls) {
    await Promise.all(
      urls.map(async (url) => {
        try {
          const key = KEY + ":img:" + url;
          let data = Storage.getData(key);
          if (!data) {
            const r = await fetch(url);
            if (!r.ok) return;
            data = await r.data();
            Storage.setData(key, data);
          }
          const img = UIImage.fromData(data);
          if (img) IMAGES.set(url, img);
        } catch (e) {}
      }),
    );
  }

  // Drawing the widget: reload the data when it's older than the widget's refresh time, then draw.
  async function show(intent) {
    parameter = String(Widget.parameter ?? "").trim().toUpperCase();
    const wf = Widget.family,
      lock = LOCK[wf],
      size = Widget.displaySize;
    const portrait =
      !lock && size?.width > 240 && size.height > size.width * 1.28;
    const family = portrait ? "extraLarge" : FAMILY[wf] || "large";
    const state = readState(),
      ctx = ctxFor(lock ? wf : family, state, size);
    let err = null;
    // A tap is still loading: show placeholders and leave the fetching to it.
    ctx.busy = !!state.busy && Date.now() - state.busy < BUSY_MS;
    // Otherwise load whenever the data is over 3 seconds old. iOS only redraws on its own schedule
    // (every few minutes at best) and after a tap, so this costs little; and a tap whose action iOS
    // doesn't run (seen on an iPhone after an import) still brings fresh scores through this redraw.
    if (!ctx.busy && (!state.at || Date.now() - state.at > 3000)) {
      try {
        await widget.load(ctx);
      } catch (e) {
        err = String(e?.message || e);
      }
      saveState(ctx.state);
    }
    setFamily(family);
    const draw = () => drawNative(ctx, intent, lock);
    let node = draw();
    if (WANTED.size) {
      await images([...WANTED]);
      WANTED.clear();
      node = draw();
    }
    // Nothing loaded yet and the load failed: say so, with a button to try again.
    if (err && !(ctx.state.games || []).length && !lock)
      node = VStack(
        {
          spacing: 8,
          maxWidth: "infinity",
          maxHeight: "infinity",
          containerBackground: { linear: ["#111111", "#111111"] },
        },
        Text("Couldn't load scores", {
          font: 15,
          weight: "semibold",
          color: "#FFFFFF",
          lineLimit: 1,
        }),
        Text(err, { font: 12, color: "#FFFFFF99", lineLimit: 3 }),
        Button(
          { action: "refresh" },
          HStack(
            { spacing: 6 },
            Icon("arrow-clockwise", { font: 15, color: "#FFFFFF" }),
            Text("Try again", {
              font: 15,
              weight: "semibold",
              color: "#FFFFFF",
            }),
          ),
        ),
      );
    // Draw log (last 40, Lock Screen too): what each widget draw showed, to compare with the tap log.
    try {
      {
        const g = (ctx.state.games || [])[0];
        const log = Storage.get(KEY + ":draws") || [];
        log.unshift({ at: Date.now(), family: lock ? "lock " + lock : family, err: err ? err.slice(0, 80) : "", busy: !!ctx.busy, data: ctx.state.at || 0, game: g ? g.a?.abbr + " " + g.a?.score + "-" + g.h?.score + " " + g.h?.abbr + " " + (g.clock || g.state || "") : "" });
        Storage.set(KEY + ":draws", log.slice(0, 40));
      }
    } catch (e) {}
    Widget.present(node, {
      policy: "after",
      date: new Date(ctx.busy ? Date.now() + BUSY_MS : err ? Date.now() + widget.refreshMinutes * 60000 : nextLoad(ctx.state, Date.now(), widget.refreshMinutes * 60000)),
    });
  }
  return { act, show };
}
