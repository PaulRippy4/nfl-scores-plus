// @ts-nocheck
// The one App Intent behind every button on the widget (refresh, pages, days, weeks).
import { AppIntentManager, AppIntentProtocol } from "scripting"
import { widget } from "./widget_def"
import { makeRuntime } from "./runtime"

export const NFLPlusAction = AppIntentManager.register({
  name: "NFLPlusAction",
  protocol: AppIntentProtocol.AppIntent,
  perform: async (json: string) => { await makeRuntime(widget, "nfl-plus").act(json) },
})
