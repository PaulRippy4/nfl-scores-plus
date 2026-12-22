// @ts-nocheck
// Tapping the script in the app shows a preview of the widget (pick a size at the top).
import { Widget, Script } from "scripting"

async function main() {
  console.log("--- taps ---")
  // The last widget taps (newest first): when, which button, how long it took, and the result.
  for (const x of Storage.get("nfl-plus:log") || [])
    console.log(new Date(x.at).toLocaleTimeString() + "  " + x.action + "  " + (x.ms / 1000).toFixed(1) + " s  " + x.result + "  " + x.game)
  // The last widget draws (newest first): when, which size, placeholder or not, data time, and what it showed.
  console.log("--- draws ---")
  for (const x of Storage.get("nfl-plus:draws") || [])
    console.log(new Date(x.at).toLocaleTimeString() + "  " + x.family + (x.busy ? "  loading" : "") + "  data " + (x.data ? new Date(x.data).toLocaleTimeString() : "-") + "  " + x.game + (x.err ? "  error: " + x.err : ""))
  // Running the script in the app also updates every widget right away (iOS doesn't count these).
  Widget.reloadAll()
  await Widget.preview({ family: "systemLarge" })
  Script.exit()
}
main()
