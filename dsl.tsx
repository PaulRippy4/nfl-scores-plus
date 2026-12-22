// @ts-nocheck
// The Claude widget layout functions (VStack({...}, ...), Text("..", {...}) and so on), drawn with Scripting's SwiftUI views,
// so the widget's own layout code runs here unchanged.
import {
  Path2D, PathShape, VStack as SV, HStack as SH, ZStack as SZ, Text as ST, Link as SL, Button as SB, Image as SI, Spacer as SS,
  Rectangle as SRect, RoundedRectangle as SRound, Circle as SCircle, Capsule as SCapsule, DateLabel,
} from "scripting"

// ---- colors: "#RRGGBBAA" becomes rgba(), {light, dark} stays dynamic, "secondary" is the system's secondary label ----
export function cc(c) {
  if (c == null) return undefined
  if (typeof c === "object") return { light: cc(c.light), dark: cc(c.dark) }
  if (c === "secondary") return "secondaryLabel"
  const m = /^#([0-9a-f]{6})([0-9a-f]{2})$/i.exec(c)
  if (m) { const n = parseInt(m[1], 16); return `rgba(${n >> 16 & 255}, ${n >> 8 & 255}, ${n & 255}, ${(parseInt(m[2], 16) / 255).toFixed(3)})` }
  return c
}

// ---- shared modifiers ----
const ALIGN = { leading: "leading", trailing: "trailing", center: "center", top: "top", bottom: "bottom",
  topLeading: "topLeading", topTrailing: "topTrailing", bottomLeading: "bottomLeading", bottomTrailing: "bottomTrailing" }
function mods(o = {}) {
  const m: any = {}
  const fr: any = {}
  if (o.width != null) { fr.minWidth = o.width; fr.maxWidth = o.width }
  if (o.height != null) { fr.minHeight = o.height; fr.maxHeight = o.height }
  if (o.maxWidth != null && o.width == null) fr.maxWidth = o.maxWidth
  if (o.maxHeight != null && o.height == null) fr.maxHeight = o.maxHeight
  if (Object.keys(fr).length) { if (o.frameAlign) fr.alignment = ALIGN[o.frameAlign] || "center"; m.frame = fr }
  const pad = o.padding ?? o.margin
  if (pad != null) m.padding = pad
  if (o.offset) m.offset = { x: o.offset.x || 0, y: o.offset.y || 0 }
  if (o.hidden) m.opacity = 0
  if (o.fixedSize) m.fixedSize = o.fixedSize
  if (o.layoutPriority != null) m.layoutPriority = o.layoutPriority
  if (o.cornerRadius) m.clipShape = { type: "rect", cornerRadius: o.cornerRadius }
  if (o.tint) m.tint = cc(o.tint)
  if (o.design) m.fontDesign = o.design
  if (o.containerBackground) { const l = o.containerBackground.linear; m.widgetBackground = cc(l ? l[0] : o.containerBackground) }
  return m
}
const kids = list => list.flat(Infinity).filter(k => k != null && k !== false && k !== true)

// ---- stacks ----
export function VStack(o, ...c) {
  const a = o?.align === "leading" ? "leading" : o?.align === "trailing" ? "trailing" : "center"
  return <SV alignment={a} spacing={o?.spacing ?? 0} foregroundStyle={cc(o?.color)} {...mods(o)}>{kids(c)}</SV>
}
export function HStack(o, ...c) {
  const a = o?.align === "top" ? "top" : o?.align === "bottom" ? "bottom" : "center"
  return <SH alignment={a} spacing={o?.spacing ?? 0} foregroundStyle={cc(o?.color)} {...mods(o)}>{kids(c)}</SH>
}
export function ZStack(o, ...c) {
  return <SZ alignment={ALIGN[o?.align] || "center"} foregroundStyle={cc(o?.color)} {...mods(o)}>{kids(c)}</SZ>
}
// A list: the header row, then the rows, all full width.
export function List(o, ...c) { return <SV alignment="leading" spacing={o?.spacing ?? 0} frame={{ maxWidth: "infinity", maxHeight: "infinity", alignment: "top" }}>{kids(c)}</SV> }
export function Header(o, ...c) { return HStack({ ...o, maxWidth: o?.width == null ? "infinity" : undefined }, ...c) }
export function Spacer(o) { return <SS minLength={o?.minLength} /> }

// ---- text ----
const WEIGHT = { regular: "regular", medium: "medium", semibold: "semibold", bold: "bold", heavy: "heavy", light: "light", thin: "thin", black: "black" }
export function Text(s, o = {}) {
  if (s && typeof s === "object" && s.date != null) {
    const d = s
    return <DateLabel date={new Date(d.date)} style={d.style === "relative" ? "relative" : d.style === "timer" ? "timer" : d.style === "date" ? "date" : "time"}
      font={d.font} fontWeight={WEIGHT[d.weight]} foregroundStyle={cc(d.color)} lineLimit={1} {...mods(d)} />
  }
  return <ST font={o.font} fontWeight={WEIGHT[o.weight]} foregroundStyle={cc(o.color)} lineLimit={o.lineLimit ?? undefined}
    minScaleFactor={o.minScale} monospacedDigit={o.monospacedDigit || undefined}
    multilineTextAlignment={o.frameAlign === "trailing" ? "trailing" : "leading"} {...mods(o)}>{String(s)}</ST>
}

// ---- icons: Phosphor names from the Claude widgets, as SF Symbols ----
const SYMBOL = { "arrow-clockwise": "arrow.clockwise", "caret-left": "chevron.left", "caret-right": "chevron.right", "caret-up": "chevron.up",
  "caret-down": "chevron.down", television: "tv", football: "football.fill", bell: "bell.fill" }
export function Icon(name, o = {}) {
  return <SI systemName={SYMBOL[name] || name} font={o.font} foregroundStyle={cc(o.color)} {...mods(o)} />
}

// ---- network images: the widget loads them first (see runtime), then draws them here ----
export const IMAGES = new Map(), WANTED = new Set()
export function Image(url, o = {}) {
  const img = IMAGES.get(url)
  if (!img) { WANTED.add(url); return <SRect fill="rgba(0,0,0,0)" {...mods(o)} /> }
  return <SI image={img} resizable scaleToFit {...mods(o)} />
}

// ---- links and buttons ----
let intentFor = null, family = "large"
export function setIntent(f) { intentFor = f }
export function setFamily(f) { family = f }
export function Link(url, child) { return <SL url={url} buttonStyle="plain">{child}</SL> }
export function Button(o, child) {
  const m = mods(o)
  if (!intentFor) return <SV {...m}>{child}</SV>
  return <SB intent={intentFor(JSON.stringify({ action: o.action, args: o.args ?? null, family }))} buttonStyle="plain" {...m}>{child}</SB>
}

// ---- shapes ----
function shapeProps(o = {}) {
  const p: any = { ...mods(o) }
  if (o.fill) p.fill = cc(o.fill)
  const line = o.border || (o.stroke ? { color: o.stroke, width: o.lineWidth ?? 1 } : null)
  if (line && !o.fill) p.stroke = { shapeStyle: cc(line.color), strokeStyle: { lineWidth: line.width ?? 1 } }
  else if (line) p.overlay = { content: <BorderOf o={o} line={line} />, alignment: "center" }
  return p
}
function BorderOf({ o, line }) {
  const s = { stroke: { shapeStyle: cc(line.color), strokeStyle: { lineWidth: line.width ?? 1 } } }
  return o.radius != null ? <SRound cornerRadius={o.radius} {...s} /> : o.__capsule ? <SCapsule {...s} /> : <SRect {...s} />
}
export function Rectangle(o) { return <SRect {...shapeProps(o)} /> }
export function RoundedRectangle(o) { return <SRound cornerRadius={o?.radius ?? 8} {...shapeProps(o)} /> }
export function Circle(o) { return <SCircle {...shapeProps(o)} /> }
export function Capsule(o) { return <SCapsule {...shapeProps({ ...o, __capsule: true })} /> }

// Smooth through each observation without overshooting local extremes.
export function Chart(o) {
  const data = o.data.filter(Number.isFinite)
  if (!data.length) return null
  const width = Math.floor(o.width), height = o.height, color = cc(o.color)
  const dx = (width-14)/Math.max(1,data.length-1)
  const x = i => 7+i*dx
  const y = v => 7+(height-14)*(1-Math.max(0,Math.min(100,v))/100)
  const parts = []
  for(let i=0;i<width-4;i+=7)
    parts.push(<SCapsule fill="rgba(255,255,255,0.34)" frame={{width:4,height:1}} offset={{x:i,y:y(50)-0.5}} />)
  let drawn = false
  if (typeof Path2D === "function" && PathShape) {
    try {
      const path = new Path2D()
      const ys = data.map(y)
      const slope = ys.map((v,i)=>{
        const a=v-ys[i-1], b=ys[i+1]-v
        return a*b>0 ? 2*a*b/(a+b) : 0
      })
      path.move({x:x(0),y:ys[0]})
      for(let i=1;i<ys.length;i++)
        path.addCurve({x:x(i),y:ys[i]},
          {x:x(i-1)+dx/3,y:ys[i-1]+slope[i-1]/3},
          {x:x(i)-dx/3,y:ys[i]-slope[i]/3})
      parts.push(<PathShape path={path} frame={{width,height}}
        stroke={{shapeStyle:color,strokeStyle:{lineWidth:2.5,lineCap:"round",lineJoin:"round"}}} />)
      drawn = true
    } catch {}
  }
  // Retain a connected plot on older Scripting builds.
  if (!drawn)
  for (let i=1;i<data.length;i++) {
    const left=x(i-1), right=x(i), from=y(data[i-1]), to=y(data[i])
    parts.push(<SRect fill={color} frame={{width:right-left+2,height:2}} offset={{x:left-1,y:from-1}} />)
    if (from!==to) parts.push(<SRect fill={color} frame={{width:2,height:Math.abs(to-from)+2}} offset={{x:right-1,y:Math.min(from,to)-1}} />)
  }
  const last=data.length-1
  parts.push(<SCircle fill="rgba(255,211,72,0.24)" frame={{width:14,height:14}} offset={{x:x(last)-7,y:y(data[last])-7}} />)
  parts.push(<SCircle fill={color} frame={{width:7,height:7}} offset={{x:x(last)-3.5,y:y(data[last])-3.5}} />)
  return <SZ alignment="topLeading" frame={{width,height,alignment:"topLeading"}}>{parts}</SZ>
}
