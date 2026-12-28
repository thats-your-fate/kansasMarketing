"use client"

import { useEffect, useState, type ReactNode } from "react"
import { usePathname } from "next/navigation"

// Reuse the record's validated registration path, including its state-specific
// identifier. Never infer a company from a slug or choose between records.
export function accountHref(fallback: string, pathname: string, links: string[]) {
	const family = pathname.match(/^\/(?:[a-z-]+\/)?(operators|counties|fields|wells)\/[^/]+/)?.[1]
	if (!family) return fallback
	const kind = family === "counties" ? "county" : family.slice(0, -1)
	const target = new URL(fallback)
	const choices = new Set<string>()
	for (const href of links) {
		let record: URL
		try { record = new URL(href) } catch { continue }
		const params = record.searchParams
		if (record.origin !== target.origin || record.pathname !== "/user-area/register" ||
			params.get("source") !== "organic_conversion_cta" || params.get("source_page_type") !== kind ||
			params.get("state") !== target.searchParams.get("state") ||
			params.get("utm_source") !== target.searchParams.get("utm_source") || !params.get("returnTo")) continue
		record.pathname = target.pathname
		params.set("cta_location", target.searchParams.get("source") || "public_navigation")
		choices.add(record.href)
	}
	return choices.size === 1 ? Array.from(choices)[0] : fallback
}

export function AccountLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
	const path = usePathname()
	const [record, setRecord] = useState<{ path: string; base: string; href: string }>()
	useEffect(() => {
		const links = document.querySelectorAll<HTMLAnchorElement>(".fwt-record-inline-cta a[href]")
		const next = accountHref(href, path, Array.from(links, link => link.href))
		setRecord({ path, base: href, href: next })
	}, [href, path])
	const url = record?.path === path && record.base === href ? record.href : href
	return <a className={className} href={url}>{children}</a>
}
