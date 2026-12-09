import type { LoaderFunctionArgs } from 'react-router-dom'
import type { SemanticExpert, SSResponse } from '../types/experts'

type Expert = {
  uuid: string
  name: string | null
  first_name: string | null
  last_name: string | null
  job_title: string | null
  email: string | null
  matched_document_count: number
}

type SearchResults = { query: string } & (
  | { isSemantic: true; experts: SemanticExpert[]; error?: never }
  | { isSemantic: false; experts: Expert[]; error?: never }
  | { isSemantic: boolean; experts?: never; error: string }
)

export async function loadSearchResults({ request, params }: LoaderFunctionArgs): Promise<SearchResults> {
  const { searchParams } = new URL(request.url)
  const query = (searchParams.get('q') ?? params.query ?? '').trim()
  const isSemantic = (searchParams.get('s') ?? params.semantic ?? '').trim() === 'true'
  if (!query) {
    return isSemantic
      ? { query, experts: [], isSemantic: true }
      : { query, experts: [], isSemantic: false }
  }

  const search = new URLSearchParams({ q: query })
  try {
    const endpoint = isSemantic ? 'semanticSearch' : 'search'
    const response = await fetch(`/api/${endpoint}?${search}`, { signal: request.signal })
    if (!response.ok) return { query, isSemantic, error: `Search failed (HTTP ${response.status}).` }

    if (isSemantic) {
      const payload: SSResponse = await response.json()
      const experts = payload?.experts
      if (!Array.isArray(experts) || !experts.every((expert) =>
        typeof expert?.expert_id === 'string' && Array.isArray(expert.evidence)
      )) {
        return { query, isSemantic, error: 'The search service returned an unexpected response.' }
      }
      return { query, experts, isSemantic: true }
    }

    const experts: Expert[] = await response.json()
    if (!Array.isArray(experts)) return { query, isSemantic, error: 'The search service returned an unexpected response.' }
    return { query, experts, isSemantic: false }
  } catch {
    return { query, isSemantic, error: 'Could not load search results.' }
  }
}
