import test from "node:test"
import assert from "node:assert/strict"
import { loadBrowseData, browseError } from "../app/browse-data.ts"

const sample = { key: "a", display_name: "A", well_count: 7 }
const data = { top_counties: [sample], top_operators: [sample], top_fields: [sample], recent_activity: [] }

test("public browse shares a single request, reuses only complete results and expires after five minutes", async t => {
	let now = 100
	t.mock.method(Date, "now", () => now)
	const request = t.mock.method(globalThis, "fetch", async (url, options) => {
		assert.equal(url, "http://example.test/api/ks/browse")
		assert.equal(options.headers, undefined)
		return Response.json({ data })
	})
	const load = () => loadBrowseData("http://example.test")
	assert.deepEqual(await Promise.all([load(), load()]), [data, data])
	now += 299999
	assert.deepEqual(await load(), data)
	assert.equal(request.mock.callCount(), 1)
	now++
	assert.deepEqual(await load(), data)
	assert.equal(request.mock.callCount(), 2)
})

test("failure, timeout and missing or zero groups are never turned into counts or cached", async t => {
	const load = () => loadBrowseData("http://unavailable.test")
	const request = t.mock.method(globalThis, "fetch", async () => Response.json({ data }))
	for (const result of [
		() => { throw new DOMException("timeout", "TimeoutError") },
		() => new Response(null, {status: 503}),
		() => new Response("invalid JSON"),
		() => Response.json({}),
		() => Response.json({data: { ...data, top_counties: [] }}),
		() => Response.json({data: { ...data, top_operators: null }}),
		() => Response.json({data: { ...data, top_fields: [{ ...sample, well_count: 0 }] }}),
		() => Response.json({data: { ...data, recent_activity: [null] }})
	]) {
		request.mock.mockImplementationOnce(result)
		assert.equal(await load(), null)
	}
	assert.deepEqual(await load(), data)
	assert.equal(browseError, "We couldn't load this list right now. Please try again in a few minutes.")
})
