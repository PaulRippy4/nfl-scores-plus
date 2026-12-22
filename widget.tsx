// @ts-nocheck
// The Home Screen and Lock Screen widget.
import { widget } from "./widget_def"
import { makeRuntime } from "./runtime"
import { setIntent } from "./dsl"
import { NFLPlusAction } from "./app_intents"

setIntent(NFLPlusAction)
makeRuntime(widget, "nfl-plus").show(NFLPlusAction)
