// @ts-nocheck
import { cleanPlay } from "./play_text";
// Layout and data code from the Claude widget of the same name, run through ./dsl.
// NFL scores from the NFL Scores site (public): games of teams that have Game Alerts on come first.
// Lock Screen sizes: circular, rectangular and inline.
const FORMATS = new Map(),
  formatOf = (locale, options) => {
    const key = locale + JSON.stringify(options);
    if (!FORMATS.has(key))
      FORMATS.set(key, new Intl.DateTimeFormat(locale, options));
    return FORMATS.get(key);
  };

const SITE = "https://nfl-scores-dashboard.vercel.app";
// Watch links, YouTube TV's page for the network, and the network's own app or site.
const ESPNW = "sportscenter://x-callback-url/showWatchStream?playChannel=",
  ESPNH = "sportscenter://x-callback-url/showWatchStream";
const WATCH = {
  ESPN: ["ESPN", ESPNW + "espn1"],
  ESPN2: ["ESPN", ESPNW + "espn2"],
  ESPNU: ["ESPN", ESPNW + "espnu"],
  ESPNEWS: ["ESPN", ESPNW + "espnews"],
  "SEC NETWORK": ["ESPN", ESPNW + "sec"],
  "ACC NETWORK": ["ESPN", ESPNW + "acc"],
  ABC: ["ESPN", ESPNH],
  "THE CW": ["ESPN", ESPNH],
  "ESPN+": ["ESPN+", ESPNH, true],
  TNT: ["TNT", "https://www.tntdrama.com/watchtnt"],
  TBS: ["TBS", "https://www.tbs.com/watchtbs"],
  TRUTV: ["truTV", "https://www.trutv.com/watchtrutv"],
  FS1: ["FOX Sports", "https://www.foxsports.com/live/fs1"],
  FOX: ["FOX Sports", "https://www.foxsports.com/live/fox"],
  "CBS SPORTS NETWORK": [
    "CBS Sports",
    "https://www.cbssports.com/watch/cbs-sports-network",
  ],
  CBS: ["CBS", "https://www.cbs.com/live-tv/stream/"],
  NBC: ["NBC", "https://www.nbc.com/live"],
  "NFL NETWORK": [
    "NFL Network",
    "https://www.nfl.com/network/watch/nfl-network-live",
  ],
  "PRIME VIDEO": [
    "Prime Video",
    "https://www.amazon.com/gp/video/storefront",
    true,
  ],
  NETFLIX: ["Netflix", "https://www.netflix.com", true],
  PEACOCK: ["Peacock", "https://www.peacocktv.com/sports", true],
  YOUTUBE: ["YouTube", "https://www.youtube.com/@NFL", true],
};
const ALIAS = {
  ACCN: "ACC NETWORK",
  SECN: "SEC NETWORK",
  CW: "THE CW",
  "NFL NET": "NFL NETWORK",
  NFLN: "NFL NETWORK",
  PRIME: "PRIME VIDEO",
  AMAZON: "PRIME VIDEO",
  "AMAZON PRIME VIDEO": "PRIME VIDEO",
  CBSSN: "CBS SPORTS NETWORK",
};
const YTTV = {
  ABC: "abc-UCR_vKwOOcqnoe7hmGmWydNw",
  CBS: "cbs-UC3iq21tjzMRvx75UItgtCSg",
  FOX: "fox-UCmqqmrOV_gdhq737btJQNdQ",
  NBC: "nbc-UCSozVV_DLRuU3z4c88Fwa3g",
  "THE CW": "the-cw-UCbqpFncwfi15vHbgqeK0tFQ",
  TBS: "tbs-UCGnXBk1h27lUxOyTG1TaUjw",
  TNT: "tnt-UCJQVCJfy8T5BUKr1bnB7UhA",
};

const markets = {"LOUISVILLE": ["31781", "76400", "11645", "11391", "11291"], "LEXINGTON": ["30303", "44275", "11629", "11389", "11638"], "BOWLING GREEN": ["35303", "52173", "55203", "52425", "14946"], "NORTHERN KY": ["20288", "31228", "11622", "11996", "11661"], "OWENSBORO": ["29018", "35011", "11427", "59447", "11435"], "ASHLAND": ["36069", "43816", "11765", "52324", "11828"], "PADUCAH": ["34736", "32242", "12430", "15064", "11785"]};
const networks = {"ESPN": "98", "ESPN2": "16603", "TNT": "367", "TBS": "340", "TRUTV": "372", "FS1": "1002", "ESPNU": "582", "ESPNEWS": "12210", "SEC NETWORK": "1681", "ACC NETWORK": "16003"};
function spectrum(channel, parameter) {
  const base = "spectrumtv://watch.spectrum.net/livetv";
  if (networks[channel]) return base + "/" + networks[channel] + "?linkorigin=sirilivetunein&idtype=network";
  if (channel === "CBS SPORTS NETWORK") return base + "?tmsid=59250";
  const col = ["ABC","THE CW","CBS","FOX","NBC"].indexOf(channel);
  const city = (String(parameter || "").split("|")[1] || "").trim().toUpperCase();
  if (col < 0) return null;
  // A local channel with no city (or one not listed) opens Spectrum TV's live TV page.
  const id = markets[city]?.[col];
  return id ? base + "?tmsid=" + id : base;
}
// Prime Video's app opens a game only by its long title ID (gti); aiv://detail?asin=<detail code> showed "Unable to access video".
const eventStreams: Record<string, [string, string, string?]> = {
  "401873140": ["Prime Video", "https://www.primevideo.com/detail/0NMGIRGCZBMAJ77RLB43LMWIII", "amzn1.dv.gti.8f090d35-ce76-496b-9f0e-3796dddf9fba"],
  "401873141": ["Netflix", "https://www.netflix.com/title/82792131"],
  "401873142": ["Netflix", "https://www.netflix.com/title/82799593"],
  "401873156": ["Prime Video", "https://www.primevideo.com/detail/0N38QVQDOLEGBUKCEJPPO9IX6Y", "amzn1.dv.gti.8604ec3d-d42d-40b2-ab55-a04dfc5b518a"],
};
const watch = (tv, parameter, eventId = "") => {
  const nets = String(tv || "")
    .toUpperCase()
    .split(/\s*[\/,&]\s*/)
    .map((n) => ALIAS[n] || n)
    .filter((n) => WATCH[n]);
  if (nets.includes("ABC") && nets.includes("ESPN"))
    nets.splice(nets.indexOf("ABC"), 1); // ABC + ESPN simulcast: use ESPN
  const n = nets.find((x) => !WATCH[x][2]) || nets[0];
  if (!n) return null;
  const [name, fallback, stream] = WATCH[n];
  const listing = eventStreams[eventId];
  const url = listing?.[0] === name
    ? name === "Prime Video" ? (listing[2] ? "aiv://aiv/detail?gti=" + listing[2] : "aiv://") : listing[1]
    : name === "Prime Video" ? "aiv://" : name === "Netflix" ? "nflx://" : fallback;
  return {
    name,
    url,
    spectrum: spectrum(n, parameter),
    yt: stream
      ? null
      : "https://tv.youtube.com/" +
        (YTTV[n] ? "browse/" + YTTV[n] : "search/" + encodeURIComponent(n)),
  };
};
const LOGO = (abbr) =>
  "https://a.espncdn.com/combiner/i?img=/i/teamlogos/nfl/500-dark/" +
  abbr.toLowerCase() +
  ".png&w=80&h=80";
// End zone colors: each team's main color, or its second color where the main one is too dark to see on the black board.
const COLORS = {
  ARI: "#97233F",
  ATL: "#A71930",
  BAL: "#5B3CA8",
  BUF: "#00338D",
  CAR: "#0085CA",
  CHI: "#C83803",
  CIN: "#FB4F14",
  CLE: "#FF3C00",
  DAL: "#003594",
  DEN: "#FB4F14",
  DET: "#0076B6",
  GB: "#FFB612",
  HOU: "#A71930",
  IND: "#1F5FA8",
  JAX: "#006778",
  KC: "#E31837",
  LV: "#A5ACAF",
  LAC: "#0080C6",
  LAR: "#003594",
  MIA: "#008E97",
  MIN: "#4F2683",
  NE: "#C60C30",
  NO: "#D3BC8D",
  NYG: "#0B2265",
  NYJ: "#125740",
  PHI: "#004C54",
  PIT: "#FFB612",
  SF: "#AA0000",
  SEA: "#69BE28",
  TB: "#D50A0A",
  TEN: "#4B92DB",
  WSH: "#773141",
};
// Each team's other color, for when both end zones would look alike (Patriots blue, Chiefs yellow).
const ALT = {
  ARI: "#FFB612",
  ATL: "#A5ACAF",
  BAL: "#9E7C0C",
  BUF: "#C60C30",
  CAR: "#BFC0BF",
  CHI: "#3A5DAE",
  CIN: "#E8E8E8",
  CLE: "#7A4A1E",
  DAL: "#869397",
  DEN: "#1D4F91",
  DET: "#B0B7BC",
  GB: "#2E6B4F",
  HOU: "#2B5C8A",
  IND: "#A2AAAD",
  JAX: "#D7A22A",
  KC: "#FFB81C",
  LV: "#5A5A5A",
  LAC: "#FFC20E",
  LAR: "#FFA300",
  MIA: "#FC4C02",
  MIN: "#FFC62F",
  NE: "#1D4F91",
  NO: "#E8E8E8",
  NYG: "#A71930",
  NYJ: "#E8E8E8",
  PHI: "#A5ACAF",
  PIT: "#A5ACAF",
  SF: "#B3995D",
  SEA: "#1D4F91",
  TB: "#A5ACAF",
  TEN: "#C8102E",
  WSH: "#FFB612",
};
const rgb = (c) =>
  [1, 3, 5].map((i) => parseInt(String(c).slice(i, i + 2), 16));
const near = (x, y) => Math.hypot(...rgb(x).map((v, i) => v - rgb(y)[i])) < 120;
// End zone colors [away, home] when the two look alike: a team with alerts on keeps its main color,
// else the home team does; the other team switches to its other color (if that clashes too, the keeper switches).
function zones(a, h, keepAway = false) {
  const x = COLORS[a],
    y = COLORS[h];
  if (!x || !y || !near(x, y)) return [x, y];
  const away = ALT[a] && !near(ALT[a], y) ? [ALT[a], y] : null,
    home = ALT[h] && !near(x, ALT[h]) ? [x, ALT[h]] : null;
  return (keepAway ? home || away : away || home) || [x, ALT[h] || y];
}

// Ball spot from "3rd & 7 at DAL 35": away goal line at 0, home at 100.
function spotOf(text, a, h) {
  const at = String(text || "")
    .split(/\s+at\s+/i)[1]
    ?.trim();
  if (!at) return null;
  if (/^(50|midfield)$/i.test(at)) return 50;
  const m = at.match(/^(.+?)\s+(\d{1,2})$/);
  if (!m || +m[2] > 50) return null;
  const side = m[1].toUpperCase();
  return side === a.abbr ? +m[2] : side === h.abbr ? 100 - +m[2] : null;
}
// First-down line in the same scale: the offense (away goes toward 100) gains "& N", or the goal line.
function lineTo(down, spot, dir) {
  if (spot == null || !dir) return null;
  if (/goal/i.test(down)) return dir > 0 ? 100 : 0;
  const n = +(String(down).match(/(?:&|and)\s*(\d+)/i)?.[1] ?? NaN);
  return n > 0 && n <= 100 ? Math.max(0, Math.min(100, spot + dir * n)) : null;
}
function game(ev, week, mine, personal) {
  const tr = ev.track ?? {},
    c = ev.competitions?.[0] ?? {},
    st = ev.status ?? {},
    type = st.type ?? {};
  const cs = c.competitors ?? [],
    side = (ha) => cs.find((x) => x.homeAway === ha) ?? {};
  const team = (ha) => {
    const x = side(ha),
      abbr = String(
        x.team?.abbreviation ||
          (ha === "away" ? tr.abbrevs?.[0] : tr.abbrevs?.[1]) ||
          "TBD",
      ).toUpperCase();
    return {
      abbr,
      name: x.team?.name || abbr,
      rec: x.records?.find((r) => r.type === "total")?.summary || "",
      score: String(tr.score?.[ha === "away" ? 0 : 1] ?? x.score ?? ""),
      mine: mine.includes(abbr),
      r: mine.includes(abbr) ? mine.indexOf(abbr) : 99,
    };
  };
  const a = team("away"),
    h = team("home"),
    state = tr.state || type.state || "pre",
    p = +(tr.period ?? st.period) || 0;
  const detail = String(tr.detail || type.shortDetail || ""),
    down = state === "in" ? String(tr.downDistance || "") : "";
  const clock = /half|end|delay/i.test(detail)
    ? detail.replace(/\s*-\s*/, " ")
    : (p > 4 ? "OT" : "Q" + p) + " " + (tr.clock || st.displayClock || "");
  const poss =
    state === "in" && tr.possession ? String(tr.possession).toUpperCase() : "";
  // A touchdown puts the ball in the end zone the scorer reached (away goes toward 100).
  const td =
    state === "in" && tr.touchdown
      ? String(tr.touchdown.team || "").toUpperCase()
      : "";
  // A kickoff puts it where the kick or return ended (midfield while the ball is in the air), on the same scale.
  const kick =
    state === "in" && !td && tr.kickoff ? +(tr.kickoff.end ?? 50) : NaN;
  const spot = td
    ? td === a.abbr
      ? 104
      : td === h.abbr
        ? -4
        : null
    : Number.isFinite(kick)
      ? Math.max(-4, Math.min(104, kick))
      : state === "in"
        ? spotOf(down, a, h)
        : null;
  const sa = +a.score,
    sh = +h.score;
  a.win = state === "post" && sa > sh;
  h.win = state === "post" && sh > sa;
  return {
    id: String(ev.id),
    start: Date.parse(ev.date),
    state,
    week,
    a,
    h,
    mine: a.mine || h.mine,
    favorite: !!personal && (a.mine || h.mine),
    r: Math.min(a.r, h.r),
    clock:
      state === "in"
        ? clock
        : state === "post"
          ? p > 4
            ? "Final/OT"
            : "Final"
          : "",
    poss,
    down,
    spot,
    to: lineTo(down, spot, poss === a.abbr ? 1 : poss === h.abbr ? -1 : 0),
    play: state === "in" ? cleanPlay(tr.lastPlay).slice(0, 160) : "",
    event: state === "in" ? eventFor(a,h,tr,tr.lastPlay) : null,
    scored:
      state === "in" && tr.scoring?.label
        ? String(tr.scoring.label).toUpperCase().slice(0, 20) +
          " " +
          String(tr.scoring.team || "")
        : "",
    tv:
      c.broadcasts?.[0]?.names?.[0] ||
      c.geoBroadcasts?.[0]?.media?.shortName ||
      "",
    ml: lines(side("away").line, side("home").line),
    sp: spreads(side("away").spread, side("home").spread),
  };
}
// DraftKings spreads [away, home] as the site's "-10.5" / "+10.5" / "PK" (closing once the game starts), or null.
function spreads(a, h) {
  const one = (v) => {
    if (v == null || v === "") return "";
    v = +v;
    return !Number.isFinite(v) || Math.abs(v) > 60 ? "" : v === 0 ? "PK" : (v > 0 ? "+" : "") + v;
  };
  return one(a) && one(h) ? [one(a), one(h)] : null;
}
// DraftKings moneylines [away, home] as the site gives them (closing line once the game starts), or null.
function lines(a, h) {
  const one = (v) => {
    v = String(v ?? "")
      .trim()
      .toUpperCase();
    return v === "EVEN"
      ? "+100"
      : /^[+-]?\d{3,5}$/.test(v)
        ? /^\d/.test(v)
          ? "+" + v
          : v
        : "";
  };
  return one(a) && one(h) ? [one(a), one(h)] : null;
}
// Order: live games, personal finals and recent alert-team finals, upcoming, then finals. Alert teams first in each group, the favorite (first in the site's list) before the others.
const RECENT = 6.5 * 3600000;
const rank = (g, now) =>
  g.state === "in"
    ? 0
    : g.state === "post" && (g.favorite || (g.mine && now - g.start < RECENT))
      ? 1
      : g.state === "pre"
        ? 2
        : 3;
// Weeks of the season: regular season 2-1 to 2-18, then the playoffs (2026 Super Bowl is 3-4).
const WEEKS = [
  ...Array.from({ length: 18 }, (_, i) => "2-" + (i + 1)),
  "3-1",
  "3-2",
  "3-3",
  "3-4",
];
const weekName = (k) =>
  ({
    "3-1": "Wild Card",
    "3-2": "Divisional",
    "3-3": "Conference",
    "3-4": "Super Bowl",
  })[k] || "Week " + String(k).split("-")[1];
const weeklyOrder = (list, now) =>
  [...list].sort(
    (x, y) =>
      rank(x, now) - rank(y, now) ||
      (x.r ?? 99) - (y.r ?? 99) ||
      (rank(x, now) >= 3 ? y.start - x.start : x.start - y.start),
  );
// Keep the weekly rankings intact below the featured matchup.
export function featuredFirst(ranked) {
  const top = ranked.find(g => g.state === "in") ?? ranked.find(g => g.state !== "post");
  if (!top || top === ranked[0]) return ranked;
  return [top, ...ranked.filter(g => g.id !== top.id)];
}
// Back to the current week and its automatic main game.
const toDefault = (s) => {
  s.feature = s.extraGame = s.sel = s.wk = s.gridGame = null;
  s.auto = false;
  s.pickedAt = 0;
};
const order = (list, now) => featuredFirst(weeklyOrder(list, now));
const liveAt = (g, now) =>
  g.state === "in" ||
  (g.state === "pre" && now >= g.start && now < g.start + 4 * 3600000);
const gameUrl = (g) =>
  SITE + "/?week=" + encodeURIComponent(g.week) + "&game=" + g.id;

export const widget = {
  layout: 2,
  initialState: {
    games: [],
    at: 0,
    week: null,
    teams: [],
    sel: null,
    wk: null,
    page: {},
    pick: false,
  },
  refreshMinutes: 5,
  async load(ctx) {
    const now = ctx.now;
    // The teams that phones get Game Alerts for (public list of team codes, most-followed first).
    // Asked for together with the scores (both from the site), so a tap waits for one round trip, not two.
    // Parameter "3F9A0C1B": the widget code from this phone's Game Alerts panel, so only
    // this phone's teams (favorite first) sort the games. Team codes ("CIN,NE") still work; blank = no alert teams (games keep their plain order).
    const head = (ctx.parameter || "").split("|")[0].trim().toUpperCase(),
      code = /^[0-9A-F]{8}$/.test(head) ? head : "";
    const trP = code ? fetch(SITE + "/api/alerts?view=teams&code=" + code).catch(() => null) : Promise.resolve(null),
      rP = fetch(SITE + "/api/scores");
    const tr = await trP;

    const tj = tr?.ok ? await tr.json().catch(() => null) : null,
      mineP = (code ? "" : head)
        .split(/[\s,;\/]+/)
        .filter((x) => /^[A-Z]{2,3}$/.test(x)),
      teams = mineP.length
        ? mineP
        : Array.isArray(tj?.teams)
          ? tj.teams.map((x) => String(x).toUpperCase()).slice(0, 32)
          : [];
    const r = await rP;
    if (!r.ok)
      throw new Error(
        "HTTP " +
          r.status +
          " for NFL scores: " +
          (await r.text()).slice(0, 200),
      );
    const data = await r.json();
    if (!Array.isArray(data?.events))
      throw new Error("NFL scores: no events list");
    const week = (data.season?.type ?? 2) + "-" + (data.week?.number ?? 1);
    const games = order(
      data.events
        .map((ev) => game(ev, week, teams, mineP.length > 0 || !!code))
        .filter((g) => g.id && !isNaN(g.start)),
      now,
    ).slice(0, 16);
    globalThis.__plusEarly?.(games);
    // The main live game: its win chance over time (away side, 0-1), from the site's history route.

    const state = ctx.state;
    // A main game chosen by a week pick (not by tapping it) goes back to the default 10 minutes after the pick.
    if (state.auto && Date.now() - (state.pickedAt || 0) >= 600000) toDefault(state);
    const current = games.find(x=>x.id===state.feature);
    let browsed = null;
    let extra = null;
    if (state.feature && !current) {
      const old = state.extraGame || state.games.find(x=>x.id===state.feature);
      if (old) {
        const tmp = {...state, week, teams, personal:!!mineP.length || !!code, wk:null};
        await widget.actions.week({...ctx,state:tmp}, {to:old.week});
        if (state.sel === old.week) browsed = tmp.wk;
        extra = (state.auto ? featuredFirst(tmp.wk || [])[0] : tmp.wk?.find(x=>x.id===state.feature)) || null;
        if (state.auto && extra) state.feature = extra.id;
      }
    }
    state.extraGame = extra;
    if (!current && !extra) state.feature = null;
    const main = current || extra || games[0];
    const live = main?.state === "in" ? main : null;
    if (live && /^\d{9}$/.test(live.id)) {
      try {
        const hr = await fetch(SITE + "/api/history?id=" + live.id);
        if (hr.status !== 204 && !hr.ok)
          throw new Error(
            "HTTP " +
              hr.status +
              " for win chance: " +
              (await hr.text()).slice(0, 200),
          );
        if (hr.status !== 204) {
          const pts = (await hr.json())?.points;
          if (Array.isArray(pts) && pts.length > 1) {
            const valid = pts.filter(p => Array.isArray(p) && p[1] != null && p[1] !== "" && Number.isFinite(+p[1]) && +p[1]>=0 && +p[1]<=1);
            const count = Math.min(48, valid.length);
            live.wp = Array.from({length:count}, (_,i) => {
              const index = Math.round(i*(valid.length-1)/Math.max(1,count-1));
              return Math.round(+valid[index][1]*100);
            });
          }
        }
      } catch {}
    }
    // Keep the main game's last ball spot between plays (not across halftime).
    const kept = storage.get("spot", null);
    if (live) {
      if (
        live.spot == null &&
        kept?.id === live.id &&
        !/half/i.test(live.clock)
      )
        live.spot = kept.spot;
      if (live.spot != null)
        storage.set("spot", { id: live.id, spot: live.spot });
    }
    ctx.state.games = games;
    ctx.state.week = week;
    ctx.state.teams = teams;
    ctx.state.personal = mineP.length > 0 || !!code;
    ctx.state.year = +data.season?.year || null;
    // A week/day picked in the last 10 minutes stays on reloads: iOS often redraws (and the widget reloads) on the next tap, which used to snap back to the default before the new pick ran.
    if (state.sel && state.sel !== week && (state.feature || Date.now() - (state.pickedAt || 0) < 600000) && !browsed) {
      const tmp = {...state, wk:null};
      await widget.actions.week({...ctx,state:tmp}, {to:state.sel});
      browsed = tmp.wk;
    }
    ctx.state.sel = browsed ? state.sel : null;
    ctx.state.wk = browsed;
    // The list page is kept (layouts clamp it): a refresh or a redraw after tapping a game stays where you were.
    ctx.state.pick = false;
    ctx.state.at = now;
  },
  leftOut: {
    small: ["refresh", "week", "weeks"],
    medium: ["week", "weeks"],
    extraLarge: ["weeks"],
  },
  actions: {
    async liveGrid(ctx, args) {
      ctx.state.gridGame = ctx.state.gridGame === args.id ? null : args.id;
    },
    async feature(ctx, args) {
      ctx.state.gridGame = null;
      const s = ctx.state;
      const selected = choices(s).find(x => x.id === args.id);
      if (args.id && !selected) return;
      if (!selected) toDefault(s);
      s.auto = false;
      s.feature = selected?.id || null;
      s.extraGame = selected && !s.games.some(x=>x.id===selected.id) ? selected : null;

      // Stay on the list page where the tapped game was; Reset to Default View goes back to the first page.
      if (!selected) s.page = {};
      s.pick = false;
      if (!selected || selected.state === "in") await widget.load(ctx);
    },
    async refresh(ctx) {
      await widget.load(ctx);
    },
    // Games list: 3 at a time (so at most 8 logos show), up and down by page, kept per widget size.
    async page(ctx, args) {
      const s = ctx.state,
        p = s.page || {};
      s.page = {
        ...p,
        [ctx.family]: Math.max(
          0,
          (p[ctx.family] ?? 0) + (Math.round(+args?.by) || 0),
        ),
      };
    },
    // Tap the week's name: open (or close) the grid of all weeks in place of the games.
    async weeks(ctx) {
      ctx.state.pick = !ctx.state.pick;
    },
    // Week picker: load another week's games from the site (the current week comes back from the load).
    async week(ctx, args) {
      const s = ctx.state,
        to = args?.to;
      if (!WEEKS.includes(to)) return;
      s.pick = false;
      if (to === s.week) {
        toDefault(s);
        s.page = {};
        // The default main game may be live without its win chance yet.
        if (order(s.games || [], ctx.now)[0]?.state === "in") await widget.load(ctx);
        return;
      }
      const r = await fetch(SITE + "/api/scores?key=" + to);
      if (!r.ok)
        throw new Error(
          "HTTP " +
            r.status +
            " for NFL scores: " +
            (await r.text()).slice(0, 200),
        );
      const data = await r.json();
      if (!Array.isArray(data?.events))
        throw new Error("NFL scores: no events list");
      s.pickedAt = Date.now();
      s.page = {};
      s.gridGame = null;
      s.sel = to;
      s.wk = weeklyOrder(
        data.events
          .map((ev) => game(ev, to, s.teams || [], s.personal))
          .filter((g) => g.id && !isNaN(g.start)),
        ctx.now,
      ).slice(0, 16);
      // The picked week's top game becomes the main game: live, then upcoming, then finals, alert teams (favorite first) ahead in each.
      const top = featuredFirst(s.wk)[0] || null;
      s.feature = top?.id || null;
      s.extraGame = top;
      s.auto = !!top;
    },
  },
  relevantNow(ctx) {
    return (ctx.state.games || []).some((g) => liveAt(g, ctx.now));
  },
};
export { SITE, zones, LOGO, order, watch, WEEKS, weekName, gameUrl };


// Browsed games appear first. Keep the active slate for returning to Auto.
export function choices(s) {
  const rows = [...(s.other || s.wk || []), ...(s.games || [])];
  if (s.extraGame) rows.push(s.extraGame);
  return rows.filter((x,i)=>rows.findIndex(y=>y.id===x.id)===i);
}
export function featured(s, rows) {
  const selected = rows.find(x=>x.id===s.feature) || s.extraGame;
  return selected ? [selected, ...rows.filter(x=>x.id!==selected.id)] : rows;
}

// Resolve the beneficiary from the event before consulting possession.
export function eventFor(a,h,feed,raw) {
  const team = value => [a,h].find(t=>t.abbr.toUpperCase()===String(value||"").toUpperCase())?.abbr;
  const score = feed.scoring;
  if (score?.label || feed.touchdown?.team)
    return {label:String(score?.label || "TOUCHDOWN").toUpperCase(),team:team(score?.team || feed.touchdown?.team)};
  const play = String(raw||"").toUpperCase();
  if (/NO PLAY|NULLIFIED|OVERTURNED|REVERSED/.test(play)) return null;
  const explicit = feed.turnover;
  const gain = team(explicit?.beneficiary || explicit?.gainingTeam || explicit?.team);
  if (gain) return {label:String(explicit.label || "TURNOVER").toUpperCase(),team:gain};
  if (/\bINTERCEPT(?:ED|ION)\b/.test(play))
    return {label:"INTERCEPTION",team:team(play.match(/INTERCEPTED BY\s+([A-Z0-9&]+)/)?.[1]) || team(feed.possession)};
  if (/TURNOVER ON DOWNS?|DOWNS TURNOVER/.test(play))
    return {label:"TURNOVER ON DOWNS",team:team(feed.possession)};
  if (/FUMBL|MUFF/.test(play)) {
    const recovery = team(play.match(/RECOVERED BY\s+([A-Z0-9&]+)/)?.[1]);
    const lost = team(play.match(/(?:FUMBLED BY|FUMBLE BY)\s+([A-Z0-9&]+)/)?.[1]);
    if (lost && recovery===lost) return null;
    if ((lost && recovery) || /FUMBLE LOST|LOST FUMBLE|TURNOVER/.test(play))
      return {label:"FUMBLE RECOVERY",team:recovery || team(feed.possession)};
  }
  return null;
}
