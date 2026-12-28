const { test } = require("node:test")
const assert = require("node:assert/strict")
const { readFileSync } = require("node:fs")
const ts = require("typescript")

// Exercise the same URL selection used by the navigation after hydration.
const source = readFileSync("components/future/AccountLink.tsx", "utf8")
const { outputText } = ts.transpileModule(source, {
	fileName: "AccountLink.tsx",
	compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
})
const moduleExports = {}
new Function("exports", "require", outputText)(moduleExports, require)
const { accountHref } = moduleExports
const config = readFileSync("config/userArea.ts", "utf8")
const base = config.match(/https:\/\/futurewells\.co\/user-area\/register[^"]*/)[0]
const site = new URL(base).searchParams.get("utm_source")

test("account navigation keeps a unique record, with no guessing on a directory or conflicting page", () => {
	assert.equal(site, "futurewellskansas.com")
	const u = new URL(base)
	u.searchParams.set("source", "organic_conversion_cta")
	u.searchParams.set("source_page_type", "field")
	u.searchParams.set("returnTo", "/user-area/search?" + new URLSearchParams({ state: "KS", field: "Salt & Sand" }))
	const path = "/fields/salt-and-sand"
	const href = new URL(accountHref(base, path, [u.href, u.href]))
	assert.equal(href.searchParams.get("utm_source"), site)
	assert.equal(href.searchParams.get("returnTo"), u.searchParams.get("returnTo"))
	assert.equal(href.searchParams.get("cta_location"), "public_navigation")
	assert.equal(accountHref(base, "/fields", [u.href]), base)
	assert.equal(accountHref(base, path, [u.href, u.href + "&source_entity_id=2"]), base)
	assert.equal(accountHref(base, path, ["https://example.org/", "broken"]), base)
})
