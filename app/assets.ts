import { createAssetResolver } from "pitlane/assets"
import manifest from "pitlane/assets/manifest"

export const assets = createAssetResolver(manifest)
const scriptEntry = await assets.getScriptEntry("app/entry.browser.ts")
const stylesheetHref = await assets.getHref("app/styles/app.css")
const stylesheets = await assets.getStylesheets("app/router.ts")

export const documentAssets = { scriptEntry, stylesheets: [stylesheetHref, ...stylesheets] }
