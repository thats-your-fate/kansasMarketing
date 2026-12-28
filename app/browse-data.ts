type KansasBrowsePage = {
	recent_activity: KansasActivityEvent[]
	top_counties: SummaryEntry[]
	top_operators: SummaryEntry[]
	top_fields: SummaryEntry[]
}

export type SummaryEntry = {
	key: string
	display_name: string
	well_count: number
}

export type KansasActivityEvent = {
	id: string
	event_type: string
	title: string
	event_date: string | null
	observed_at: string
	api14: string | null
	api_raw: string | null
	kgs_kid: string | null
	well_name: string | null
	county: string | null
	operator: string | null
	field_name: string | null
	lease_name: string | null
}

export const browseError = "We couldn't load this list right now. Please try again in a few minutes."

// Only this public, unfiltered request is shared. Next can bundle the two pages
// separately, so keep one entry per Node process, never request headers or cookies.
type BrowseCache = {
	url: string
	data?: KansasBrowsePage
	expires: number
	pending?: Promise<KansasBrowsePage | null>
}
const server = globalThis as typeof globalThis & { kansasBrowse?: BrowseCache }

function hasEntries(entries: SummaryEntry[]) {
	return Array.isArray(entries) && entries.length > 0 && entries.every(item =>
		typeof item?.display_name === "string" && item.display_name.trim() &&
		Number.isSafeInteger(item.well_count) && item.well_count > 0
	)
}

async function requestBrowse(url: string): Promise<KansasBrowsePage | null> {
	try {
		const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(15_000) })
		if (!response.ok) return null
		const { data } = await response.json() as { data?: KansasBrowsePage }
		if (!data || !hasEntries(data.top_counties) || !hasEntries(data.top_operators) ||
			!hasEntries(data.top_fields) || !Array.isArray(data.recent_activity) ||
			!data.recent_activity.every(event => typeof event?.id === "string")) return null
		return data
	} catch {
		return null
	}
}

export async function loadBrowseData(apiBaseUrl: string): Promise<KansasBrowsePage | null> {
	const url = `${apiBaseUrl}/api/ks/browse`
	if (server.kansasBrowse?.url !== url) server.kansasBrowse = { url, expires: 0 }
	const cache = server.kansasBrowse
	if (cache.data && Date.now() < cache.expires) return cache.data
	if (cache.pending) return cache.pending
	cache.pending = requestBrowse(url)
	try {
		const data = await cache.pending
		if (data) {
			cache.data = data
			cache.expires = Date.now() + 300_000
		}
		return data
	} finally {
		cache.pending = undefined
	}
}
