// @ts-nocheck
import { WEEKS, weekName, gameUrl } from "./widget_def";
const nfl = true;
// Spread then moneyline for one side (0 away, 1 home), as the sites write them: "-10.5 -620".
const odds = (x: any, i: number) => [x?.sp?.[i], x?.ml?.[i]].filter(Boolean).join(" ");
const ME = "",
  POOL = "",
  etDay = String,
  sayDay = String,
  toDay = Number,
  nativeView = () => null;
// @ts-nocheck
import {
  VStack,
  HStack,
  ZStack,
  Button,
  Link,
  Text,
  Image,
  Circle,
  Rectangle,
  Capsule,
  Spacer,
  DateLabel,
  AccessoryWidgetBackground,
} from "scripting";
import { IMAGES, WANTED, Chart } from "./dsl";
import { SITE, featured, choices, order, watch, LOGO, zones } from "./widget_def";
const white = "#FFFFFF",
  gray = "#BEBEBE",
  gold = nfl ? "#FFB000" : "#FFD447",
  bg = nfl ? "#141414" : "#0B3020";
const txt = (s, size = 14, color = white, bold = false) => (
  <Text
    foregroundStyle={color}
    font={size}
    fontDesign="rounded"
    fontWeight={bold ? "semibold" : "regular"}
    lineLimit={1}
    minScaleFactor={0.65}
  >
    {String(s ?? "")}
  </Text>
);
const link = (url, node) => (
  <Link url={url} buttonStyle="plain">
    {node}
  </Link>
);
const icon = (name) => (
  <Image systemName={name} font={15} foregroundStyle={gray} />
);
function logo(t, size = 18) {
  const id = nfl ? t.abbr : t.id;
  if (!id || id === "TBD") return null;
  const url = LOGO(id);
  if (!IMAGES.has(url)) {
    WANTED.add(url);
    return null;
  }
  return (
    <Image
      image={IMAGES.get(url)}
      resizable
      scaleToFit
      frame={{ width: size, height: size }}
    />
  );
}
function playHeading(g, big = false) {
  const legacy = g.scored || "";
  const team = [g.a,g.h].find(t=>g.event ? t.abbr===g.event.team : legacy.endsWith(" "+t.abbr));
  const label = g.event?.label || (team ? legacy.slice(0,-team.abbr.length-1) : legacy);
  // Big (the live block): the team's logo, the play in large gold letters and the team's abbreviation, as on Claude's widget.
  if (!label) return txt("Last play", big ? 15 : 14, white, true);
  return <HStack spacing={big ? 8 : 6} frame={big ? { height: 28 } : undefined}>
    {team ? (logo(team, big ? 28 : 20) || txt(team.abbr,13,gold,true)) : null}
    {txt(label, big ? 20 : 14, gold, true)}
    {team ? txt(team.abbr, big ? 20 : 14, white, true) : null}
  </HStack>;
}
const away = (g) =>
  nfl
    ? g.a.mine && g.a.r < g.h.r
    : g.names?.[0]?.includes(ME) && !g.names?.[1]?.includes(ME);
export function pitch(g, w, h = 12) {
  const colors = nfl
    ? zones(g.a.abbr, g.h.abbr, away(g))
    : zones(g.a, g.h, away(g));
  const x = (v) => w * (0.08 + (0.84 * Math.min(104, Math.max(-4, v))) / 100);
  const live = g.state === "in" && g.spot != null;
  return (
    <ZStack
      alignment="topLeading"
      frame={{ width: w, height: h }}
      clipShape={{ type: "rect", cornerRadius: h / 2 }}
    >
      <Rectangle fill={nfl ? "#393939" : "#40574A"} />
      {[0, 1].map((i) => (
        <Rectangle
          fill={colors[i] || gray}
          frame={{ width: w * 0.08, height: h }}
          offset={{ x: i * w * 0.92, y: 0 }}
        />
      ))}
      {w > 70
        ? [10, 20, 30, 40, 50, 60, 70, 80, 90].map((v) => (
            <Rectangle
              fill={v === 50 ? "#949494" : "#666E68"}
              frame={{ width: 1, height: h }}
              offset={{ x: x(v), y: 0 }}
            />
          ))
        : null}
      {live && g.to != null ? (
        <Rectangle
          fill={gold}
          frame={{ width: 2, height: h }}
          offset={{ x: x(g.to) - 1, y: 0 }}
        />
      ) : null}
      {live ? (
        <Capsule
          fill={white}
          frame={{ width: 7, height: 5 }}
          offset={{
            x: Math.max(0, Math.min(w - 7, x(g.spot) - 3)),
            y: (h - 5) / 2,
          }}
        />
      ) : null}
    </ZStack>
  );
}
export function probability(g, w) {
  const a = away(g),
    data = (g.wp || []).map((p) => (Boolean(a) === nfl ? p : 100 - p));
  return (
    <VStack spacing={1} alignment="leading">
      <Text font={14} foregroundStyle={gray} lineLimit={1} frame={{maxWidth:"infinity",alignment:"leading"}}>
        {(a ? g.a : g.h).abbr + " win chance " + (data.length ? data.at(-1) + "%" : "—")}
      </Text>
      {data.length > 1
        ? Chart({
            data,
            domain: [0, 100],
            goal: 50,
            color: "#FFD34A",
            width: w,
            height: 48,
          })
        : null}
    </VStack>
  );
}
export function draw(ctx, intent, lock) {
  const s = ctx.state,
    f = ctx.family,
    small = f === "small",
    medium = f === "medium",
    wide = f === "extraWide",
    tall = f === "extraLarge";
  if (!nfl && tall) return nativeView(ctx, intent);
  const games = featured(s, order(s.games || [], ctx.now)),
    g = games[0],
    live = g?.state === "in",
    pre = g?.state === "pre";
  const date = (ms, opts) =>
    new Date(ms).toLocaleString(ctx.locale, {
      timeZone: ctx.timeZone,
      ...opts,
    });
  const clock = (ms) => date(ms, { hour: "numeric", minute: "2-digit" });
  const when = (x) =>
    x.state !== "pre"
      ? x.clock
      : x.start <= ctx.now
        ? "Kicking off"
        : (date(x.start, { dateStyle: "short" }) ===
          date(ctx.now, { dateStyle: "short" })
            ? ""
            : date(x.start, { weekday: "short" }) + " ") + clock(x.start);
  const versus = nfl ? " at " : " vs ";
  if (lock) {
    // Lock Screen sizes take one address for the whole widget: a tap opens the main page.
    // The circle and the rectangle sit on iOS's own Lock Screen background; the line above the clock can't have one.
    const platter = (node) => (
      <ZStack
        widgetURL={SITE}
        frame={{ maxWidth: "infinity", maxHeight: "infinity" }}
        clipShape={lock === "circular" ? "circle" : { type: "rect", cornerRadius: 12 }}
      >
        <AccessoryWidgetBackground />
        {node}
      </ZStack>
    );
    if (!g) {
      const none = nfl ? "No NFL games" : "No bowl games";
      return lock === "inline"
        ? <Text widgetURL={SITE}>{none}</Text>
        : platter(<Text font={12} multilineTextAlignment="center" padding={4}>{none}</Text>);
    }
    const score = pre
      ? g.a.abbr + versus + g.h.abbr
      : g.a.abbr + " " + g.a.score + "  " + g.h.abbr + " " + g.h.score;
    const label = (v) => (
      <Text font={12} lineLimit={1} minScaleFactor={0.58}>
        {v}
      </Text>
    );
    if (lock === "inline")
      return (
        <Text widgetURL={SITE}>
          {score +
            " " +
            (pre ? clock(g.start) : live ? g.clock.split(" ")[0] : "F")}
        </Text>
      );
    if (lock === "circular")
      return platter(
        <VStack spacing={0} frame={{ maxWidth: Math.round((ctx.width || 58) * 0.74) }}>
          {label(g.a.abbr + " " + (pre ? "" : g.a.score))}
          {label(g.h.abbr + " " + (pre ? "" : g.h.score))}
          {label(pre ? clock(g.start) : g.clock)}
        </VStack>,
      );
    return platter(
      <VStack
        alignment="leading"
        spacing={0}
        padding={{ horizontal: 10 }}
        frame={{ maxWidth: "infinity", alignment: "leading" }}
      >
        {label(score)}
        {label(when(g))}
        {label(nfl ? g.down || g.tv || "NFL" : g.bowl)}
      </VStack>,
    );
  }
  const pad =
    small || medium ? 12 : ctx.width < 330 || ctx.height < 355 ? 13 : 20;
  const w = wide
    ? Math.floor((ctx.width - 2 * pad - 24) / 2)
    : Math.floor(ctx.width - 2 * pad);
  const shell = (node) => (
    <ZStack
      widgetBackground={bg}
      frame={{ maxWidth: "infinity", maxHeight: "infinity" }}
    >
      <Rectangle
        fill={{
          gradient: [
            { color: "#222222", location: 0 },
            { color: "#0E0E0E", location: 1 },
          ],
          startPoint: { x: 0.5, y: 0 },
          endPoint: { x: 0.5, y: 1 },
        }}
      />
      <VStack alignment="leading" spacing={0} padding={pad} redacted={ctx.busy ? "placeholder" : undefined}>
        {node}
      </VStack>
    </ZStack>
  );
  const btn = (action, args, child) => (
    <Button
      intent={intent(JSON.stringify({ action, args, parameter: ctx.parameter, family: f }))}
      buttonStyle="plain"
    >
      {child}
    </Button>
  );
  const auto = s.feature ? btn("feature", {id:null}, txt("Reset to Default View",13,gold,true)) : null;
  // While a tap loads, everything else turns to placeholders and the refresh arrow turns gold.
  const refresh = btn(
    "refresh",
    null,
    <Image systemName="arrow.clockwise" font={15} foregroundStyle={ctx.busy ? gold : gray} unredacted />,
  );
  if (!g)
    return shell(
      <HStack>
        {txt(nfl ? "No NFL games" : "No bowl games")}
        <Spacer />
        {refresh}
      </HStack>,
    );
  const url = (x) =>
    nfl
      ? gameUrl(x)
      : s.ids?.[x.id]
          ? POOL + "/game/" + encodeURIComponent(s.ids[x.id])
          : "https://www.espn.com/college-football/game/_/gameId/" + encodeURIComponent(x.id);
  const count = games.filter((x) => x.state === "in").length;
  const heading = count
    ? count + " live"
    : games.some((x) => x.state === "pre")
      ? "Up next"
      : "Final";
  const dim = (x, t) => (x.state === "post" && !t.win ? gray : white);
  const team = (x, t, i, big = false) => (
    <HStack spacing={4}>
      {logo(t, big ? 24 : 17)}
      {txt(
        small ? t.abbr : t.name,
        big ? 20 : 14,
        dim(x, t),
        true,
      )}
      {x.state === "in" && x.poss && x.poss === (nfl ? t.abbr : t.id)
        ? <Circle fill="#FFD34A" frame={{width:7,height:7}} /> : null}
      {big && odds(x, i) ? txt(odds(x, i), tall || wide ? 20 : 17, "#A1A1A1") : null}
      <Spacer minLength={1} />
      {x.state !== "pre"
        ? big ? <Text font={29} fontWeight="bold" foregroundStyle={dim(x,t)} lineLimit={1}>{String(t.score)}</Text>
              : txt(t.score, 15, dim(x,t), true)
        : big
          ? i && mins > 0 && mins < 1440
            // Live countdown (iOS updates it every minute without a reload), as on Claude's widget.
            ? <DateLabel multilineTextAlignment="trailing" frame={{ maxWidth: "infinity", alignment: "trailing" }} minimumScaleFactor={0.8} date={new Date(g.start)} style="relative" font={tall ? 15 : 14} foregroundStyle={gray} lineLimit={1} />
            : txt(
              i
                ? remaining
                : "Kickoff · " + (watch(x.tv)?.name || x.tv || "TBD"),
              tall ? 15 : 14,
              gray,
            )
          : null}
    </HStack>
  );
  const mins = Math.max(0, Math.ceil((g.start - ctx.now) / 60000)),
    remaining =
      mins >= 1440
        ? date(g.start, { weekday: "short" })
        : Math.floor(mins / 60) + " hr, " + (mins % 60) + " min";
  const picks = (x) =>
    x.picks
      ? "Picks " +
        x.a.abbr +
        " " +
        x.picks[0] +
        " · " +
        x.h.abbr +
        " " +
        x.picks[1]
      : x.state === "pre"
        ? "Picks at lock"
        : "Picks —";
  const detail = (x) =>
    nfl
      ? x.state === "in"
        ? x.down || x.play
        : [x.a, x.h]
            .map((t, i) => [t.abbr, t.rec].filter(Boolean).join(" "))
            .join("  ·  ")
      : x.state === "pre" && odds(x, 0)
        ? "Line " + x.a.abbr + " " + odds(x, 0) + " · " + x.h.abbr + " " + odds(x, 1)
        : picks(x);
  const row = (x) => (
    <VStack alignment="leading" spacing={2}>
      <HStack spacing={5}>
        {[x.a, x.h].map((t) => (
          <HStack
            spacing={5}
            frame={
              tall || wide ? { width: 88, alignment: "leading" } : undefined
            }
          >
            {logo(t)}
            {txt(t.abbr, tall || wide ? 15 : 14, dim(x, t), true)}
            {tall || wide ? <Spacer minLength={0} /> : null}
            {x.state !== "pre" ? txt(t.score, 15, dim(x, t), true) : null}
          </HStack>
        ))}
        <Spacer minLength={1} />
        {x.state === "in"
          ? pitch(x, 34, 7)
          : x.state === "pre"
            ? txt(x.tv, 12, gray)
            : null}
        {txt(when(x), tall ? 15 : 14, x.state === "in" ? gold : white, true)}
      </HStack>
      {!medium ? txt(detail(x), tall || wide ? 15 : 12, gray) : null}
    </VStack>
  );
  const board = (items, title, per, render, refreshHere = false) => {
    const pages = Math.max(1, Math.ceil(items.length / per)),
      idx = Math.min(s.page?.[f] || 0, pages - 1);
    const arrow = (by, allowed) =>
      btn(
        "page",
        { by: allowed ? by : 0 },
        <Image
          systemName={by < 0 ? "chevron.left" : "chevron.right"}
          font={15}
          frame={{ width: small ? 16 : 24, height: 22 }}
          foregroundStyle={allowed ? gray : "#616161"}
        />,
      );
    return (
      <VStack alignment="leading" spacing={medium ? 3 : 5}>
        <HStack spacing={small ? 8 : 15}>
          {title}
          <Spacer minLength={1} />
          {pages > 1 ? [arrow(-1, idx > 0), arrow(1, idx < pages - 1)] : null}
          {refreshHere ? refresh : null}
          {small || medium || nfl ? auto : null}
        </HStack>
        {items.length
          ? items.slice(idx * per, idx * per + per).map((x) => (
              <VStack spacing={0} alignment="leading">
                <Spacer minLength={0} />
                {small || x.id === g.id
                  ? link(url(x), render(x))
                  : btn("feature", {id:x.id}, render(x))}
                <Spacer minLength={0} />
              </VStack>
            ))
          : txt("No other games", 14, gray)}
      </VStack>
    );
  };
  if (small)
    return shell(
      board(games, txt(heading, 14, white, true), 1, (x) => (
        <VStack spacing={6}>
          {team(x, x.a, 0)}
          {team(x, x.h, 1)}
          <HStack>
            {txt(when(x), 13, gold, true)}
            <Spacer minLength={0} />
            {x.state === "in" ? pitch(x, 32, 7) : txt(x.tv, 11, gray)}
          </HStack>
        </VStack>
      )),
    );
  if (medium)
    return shell(
      board(
        games,
        txt(heading, 16, white, true),
        nfl ? 3 : 2,
        nfl
          ? row
          : (x) => (
              <HStack spacing={10}>
                <VStack spacing={3}>
                  {team(x, x.a, 0)}
                  {team(x, x.h, 1)}
                </VStack>
                <VStack alignment="trailing">
                  {txt(when(x), 13, white, true)}
                  {x.state === "in" ? pitch(x, 60, 7) : txt(x.tv, 12, gray)}
                </VStack>
              </HStack>
            ),
        true,
      ),
    );
  const tv = watch(g.tv, ctx.parameter, g.id);
  const hero = (
    <VStack spacing={tall ? 5 : 4} alignment="leading">
      {!nfl || wide ? (
        <HStack>
          {link(url(g), txt(nfl ? weekName(g.week) : g.bowl, 15, gray))}
          <Spacer />
          {!nfl ? auto : null}
        </HStack>
      ) : null}
      {link(url(g),
        <VStack spacing={tall ? 5 : 4} alignment="leading">
      {team(g, g.a, 0, true)}
      {pre ? (
        <HStack>
          {txt(versus.trim(), 15, gray)}
          <Spacer />
          {txt(clock(g.start), nfl ? (tall ? 26 : 24) : 20, white, true)}
        </HStack>
      ) : null}
      {team(g, g.h, 1, true)}
      {pitch(g, w)}
        </VStack>
      )}
      {link(
        url(g),
        txt(
          [
            when(g),
            live ? g.down : "",

            s.at && ctx.now - s.at > 600000 ? "Updated " + clock(s.at) : "",
          ]
            .filter(Boolean)
            .join(" · "),
          15,
          live ? gold : white,
          true,
        ),
      )}
      {!nfl && !wide ? txt(picks(g), 13, gray) : null}
      {!tall && live && (g.event || g.scored) ? playHeading(g) : null}
      <HStack spacing={tv?.spectrum ? 7 : 15} frame={{ height: tall ? 32 : 24 }}>
        {tv?.spectrum ? null : icon("tv")}
        {tv?.yt ? link(tv.yt, txt("YouTube TV ↗", tv.spectrum ? 13 : 15, white, true)) : null}
        {tv?.spectrum ? link(tv.spectrum, txt("Spectrum ↗", 13, white, true)) : null}
        {tv
          ? link(tv.url, txt(tv.name + " ↗", tv.spectrum ? 13 : 15, white, true))
          : txt(g.tv || "TV not listed", 13, gray)}
        <Spacer minLength={1} />
        {!wide ? refresh : null}
      </HStack>
    </VStack>
  );
  const rest = games.slice(1),
    day = !nfl && (s.day || etDay(rest[0]?.start || g.start));
  const items = nfl
    ? s.sel
      ? (s.wk || []).filter(x=>x.id!==g.id)
      : rest
    : s.day && s.other
      ? s.other.filter((x) => x.id !== g.id)
      : rest.filter((x) => etDay(x.start) === day);
  const wk = s.sel || s.week || g.week,
    fixed = tall,
    liveGrid = tall && live && s.gridGame === g.id;
  const title = txt(
    nfl
      ? weekName(wk)
      : day === etDay(ctx.now)
        ? "Today"
        : sayDay(toDay(day), ctx.locale),
    17,
    white,
    true,
  );
  const picker = tall && live
    ? <HStack spacing={10}>
        {title}
        {btn("liveGrid", {id:g.id}, txt(liveGrid ? "Live" : "Weeks",14,gold,true))}
      </HStack>
    : nfl && !fixed
      ? btn(
          "weeks",
          null,
          <HStack spacing={5}>
            {title}
            {icon(s.pick ? "chevron.up" : "chevron.down")}
          </HStack>,
        )
      : title;
  const grid = () => {
    const size = (w - 28) / 8;
    return (
      <VStack alignment="leading" spacing={4}>
        {[0, 1, 2].map((i) => (
          <HStack spacing={4}>
            {WEEKS.slice(i * 8, i * 8 + 8).map((k) => {
              const current = k === s.week,
                on = k === wk;
              return btn(
                "week",
                { to: k },
                <Text
                  font={13}
                  fontWeight={on || current ? "bold" : "regular"}
                  foregroundStyle={current || on ? bg : white}
                  frame={{ width: size, height: fixed ? 33 : 27 }}
                  background={current ? white : on ? gold : "#303030"}
                  clipShape={{ type: "rect", cornerRadius: 8 }}
                >
                  {{ "3-1": "WC", "3-2": "DIV", "3-3": "CF", "3-4": "SB" }[k] ||
                    k.split("-")[1]}
                </Text>,
              );
            })}
          </HStack>
        ))}
      </VStack>
    );
  };
  const more =
    nfl && !fixed && s.pick ? (
      <VStack alignment="leading" spacing={8}>
        <HStack>
          {picker}
          <Spacer />
          {wide ? refresh : null}
        </HStack>
        {grid()}
      </VStack>
    ) : (
      board(items, picker, nfl || wide ? 3 : 2, row, wide)
    );
  if (wide) {
    const near = games
        .filter((x) => Math.abs(x.start - g.start) < 18 * 3600000)
        .sort((a, b) => a.start - b.start),
      first = near[0].start,
      last = near.at(-1).start;
    return shell(
      <HStack alignment="top" spacing={24}>
        <VStack alignment="leading" spacing={8} frame={{ width: w }}>
          {hero}
          <Spacer minLength={0} />
          {txt("Kickoffs", 14, gray)}
          <ZStack alignment="leading" frame={{ width: w, height: 12 }}>
            <Capsule fill="#666666" frame={{ height: 3 }} />
            {near.map((x) => (
              <Capsule
                fill={
                  x.state === "in" ? gold : x.state === "post" ? white : gray
                }
                frame={{ width: 11, height: 11 }}
                offset={{
                  x: ((w - 11) * (x.start - first)) / (last - first || 1),
                  y: 0,
                }}
              />
            ))}
          </ZStack>
          <HStack>
            {txt(clock(first), 12)}
            <Spacer />
            {last !== first ? txt(clock(last), 12) : null}
          </HStack>
        </VStack>
        <VStack frame={{ width: w }}>{more}</VStack>
      </HStack>,
    );
  }
  return shell(
    <VStack alignment="leading" spacing={tall ? 14 : 6}>
      {hero}
      {tall && live && !liveGrid ? link(url(g),
        <VStack alignment="leading" spacing={12}>
          <VStack alignment="leading" spacing={4}>
            {playHeading(g, true)}
            <Text foregroundStyle={gray} font={13} lineLimit={2} minScaleFactor={0.85}>
              {g.play || "—"}
            </Text>
          </VStack>
          {probability(g, w)}
        </VStack>
      ) : null}
      {more}
      {fixed && (!live || liveGrid) ? (
        <VStack alignment="leading" spacing={8}>
          {txt((s.year || 2026) + " Season • Weeks", 15, gray, true)}
          {grid()}
        </VStack>
      ) : null}
    </VStack>,
  );
}
