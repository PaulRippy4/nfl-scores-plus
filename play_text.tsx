// @ts-nocheck
// Last play in scoring-summary style: a copy of NFL Scores' lib/playText.js (Dec 21). Display only.
// Shortens ESPN's raw NFL play-by-play text ("(13:42) (Shotgun) P.Mahomes pass short left to
// T.Kelce to KC 35 for 8 yards (S.Gilmore).") into the style of the scoring summary
// ("P.Mahomes 8 yd pass to T.Kelce to the KC 35"). Display only: the raw text stays in the
// score feed, where alerts and timeout detection read it. Anything it can't recognise is
// kept, just without formations, tacklers and snap/hold credits.

const NAME = String.raw`[A-Z][A-Za-z'.-]*(?:\s(?:[A-Z][A-Za-z'.-]*|Jr\.?|Sr\.?|II|III|IV))*`;
const SPOT = String.raw`[A-Z]{2,3} \d{1,2}|50`;
const yd = (s) => Math.abs(Number(s)) + " yd";
const re = (src, flags) => new RegExp(src, flags);

function core(raw) {
  let t = String(raw).trim()
    .replace(/^\(\d{1,2}:\d{2}\)\s*/, "")
    .replace(/\*{2,}[^*]*\*{2,}\s*/g, "");
  // Formations: "(Shotgun)", "(No Huddle, Shotgun)", "(Punt formation)", "(Run formation)".
  t = t.replace(/^(?:\((?:[^()]*?(?:Shotgun|Huddle|formation|Pistol|Under Center|Wildcat)[^()]*)\)\s*)+/i, "")
    .replace(/\s*\((?:[^()]*?(?:Shotgun|Huddle|formation)[^()]*)\)\s*/gi, " ");
  t = t
    // Snap, hold and pressure credits.
    .replace(/,?\s*(?:Center|Holder|Long Snapper)-[A-Z][A-Za-z'.-]*/g, "")
    .replace(/\s*\[[^\]]*\]/g, "")
    // Tacklers: "(S.Gilmore)", "(S.Gilmore, J.Doe)", "(S.Gilmore; J.Doe)".
    .replace(re(String.raw`\s*\((?:${NAME})(?:\s*[,;]\s*${NAME})*\)`, "g"), "")
    .replace(/\s*\(sack split by[^)]*\)/gi, "");
  t = t
    // Pass direction: "pass short left to" -> "pass to".
    .replace(/\bpass(\s+incomplete)?\s+(?:short|deep)\s+(?:left|right|middle)\b/gi, "pass$1")
    .replace(/\bpass(\s+incomplete)?\s+(?:left|right|middle)\b/gi, "pass$1")
    // Runs: "I.Pacheco up the middle to KC 30 for 3 yards" -> "I.Pacheco 3 yd run to the KC 30".
    .replace(re(String.raw`^(${NAME}) (?:scrambles )?(?:up the middle|(?:left|right) (?:end|tackle|guard)|(?:left|right)|middle)(?: to (?:the )?(${SPOT}))? for (-?\d+) yards?`), (_, a, spot, y) =>
      (Number(y) < 0 ? `${a} run for a ${yd(y)} loss` : `${a} ${yd(y)} run`) + (spot ? ` to the ${spot}` : ""))
    .replace(re(String.raw`^(${NAME}) (?:scrambles )?(?:up the middle|(?:left|right) (?:end|tackle|guard)|(?:left|right)|middle)(?: to (?:the )?(${SPOT}))? for no gain`), (_, a, spot) =>
      `${a} run for no gain` + (spot ? ` at the ${spot}` : ""))
    // Catches: "A pass to B to KC 35 for 8 yards" -> "A 8 yd pass to B to the KC 35".
    .replace(re(String.raw`^(${NAME}) pass to (${NAME})(?: to (?:the )?(${SPOT}))? for (-?\d+) yards?`), (_, a, b, spot, y) =>
      (Number(y) < 0 ? `${a} pass to ${b} for a ${yd(y)} loss` : `${a} ${yd(y)} pass to ${b}`) + (spot ? ` to the ${spot}` : ""))
    .replace(re(String.raw`^(${NAME}) pass to (${NAME})(?: to (?:the )?(${SPOT}))? for no gain`), "$1 pass to $2 for no gain")
    .replace(re(String.raw`^(${NAME}) (\d+) yard field goal is (GOOD|No Good)`, "i"), (_, a, y, r) =>
      `${a} ${yd(y)} field goal` + (/^good$/i.test(r) ? "" : ", no good"))
    .replace(re(String.raw`^(${NAME}) punts (\d+) yards? to (?:the )?(${SPOT})`), (_, a, y, spot) => `${a} ${yd(y)} punt to the ${spot}`)
    .replace(re(String.raw`^(${NAME}) kicks (\d+) yards? from (?:${SPOT}) to (?:the )?(${SPOT}|end zone)`), (_, a, y, to) =>
      `${a} ${yd(y)} kickoff to the ${to}`)
    .replace(re(String.raw`^(${NAME}) sacked at (?:the )?(?:${SPOT}) for (-?\d+) yards?`), (_, a, y) => `${a} sacked for a ${yd(y)} loss`)
    .replace(/\bfor (-?\d+) yards?/gi, (_, y) => (Number(y) < 0 ? `for a ${yd(y)} loss` : `for ${yd(y)}`))
    .replace(/\b(\d+) yards?,? enforced at\b/gi, "$1 yd, enforced at")
    .replace(/\breturned (?:for )?(\d+) yards?/gi, (_, y) => `returned ${yd(y)}`);
  t = t
    .replace(/,?\s*TOUCHDOWN\.?/g, " for a touchdown").replace(/\bfor a touchdown for a touchdown\b/g, "for a touchdown")
    .replace(/\bINTERCEPTED\b/g, "intercepted").replace(/\bFUMBLES\b/g, "fumbles").replace(/\bRECOVERED\b/g, "recovered")
    .replace(/\bPENALTY\b/g, "Penalty").replace(/\bNo Play\b/gi, "no play").replace(/\bSAFETY\b/g, "safety")
    .replace(/\bTouchback\b/g, "touchback").replace(/\bMUFFS\b/g, "muffs").replace(/\bTWO-POINT CONVERSION ATTEMPT\b/g, "Two-point try")
    .replace(/\bATTEMPT SUCCEEDS\b/g, "good").replace(/\bATTEMPT FAILS\b/g, "failed").replace(/\bDECLINED\b/g, "declined");
  return t.replace(/\s{2,}/g, " ").replace(/\s+([,.;])/g, "$1").replace(/\s*-\s*no play/i, ", no play")
    .replace(/[.,;]+\s*$/, "").replace(/^\W+/, "").trim();
}

function cleanPlay(raw) {
  const text = String(raw ?? "").trim();
  if (!text) return "";
  // "... The Replay Official reviewed the ... and the play was REVERSED. <new play>"
  const review = text.match(/\s*(?:The )?Replay Official reviewed [^.]*?(?:and )?the play was (REVERSED|Upheld|confirmed)[^.]*\.?\s*/i)
    ?? text.match(/\s*(?:The )?(?:ruling|play) (?:on the field )?(?:was|is) (?:REVERSED|Upheld|confirmed)\.?\s*/i);
  if (review) {
    const reversed = /REVERSED/i.test(review[0]);
    const before = text.slice(0, review.index);
    const after = text.slice(review.index + review[0].length);
    const main = core(reversed && after.trim() ? after : before);
    const what = reversed && /TOUCHDOWN/.test(before) && !/TOUCHDOWN/.test(after) ? "touchdown" : "call";
    return `${main} (${reversed ? what + " reversed on review" : "upheld on review"})`;
  }
  return core(text) || text;
}

export { cleanPlay };
