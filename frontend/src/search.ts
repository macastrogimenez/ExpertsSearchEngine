import type { LoaderFunctionArgs } from 'react-router-dom'

type Expert = {
  uuid: string
  name: string | null
  first_name: string | null
  last_name: string | null
  job_title: string | null
  email: string | null
  matched_document_count: number
}

export async function loadSearchResults({ request, params }: LoaderFunctionArgs) {
  const query = (new URL(request.url).searchParams.get('q') ?? params.query ?? '').trim()
  if (!query) return { query, experts: [] }

  const search = new URLSearchParams({ q: query })
  try {
    const response = await fetch(`/api/search?${search}`, { signal: request.signal })
    if (!response.ok) return { query, error: `Search failed (HTTP ${response.status}).` }

    const experts: Expert[] = await response.json()
    if (!Array.isArray(experts)) return { query, error: 'The search service returned an unexpected response.' }

    return { query, experts }
  } catch {
    return { query, error: 'Could not load search results.' }
  }
}
