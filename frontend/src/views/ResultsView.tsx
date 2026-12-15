import { FiUser } from 'react-icons/fi'
import { Link, useLoaderData, useRevalidator } from 'react-router-dom'
import type { loadSearchResults } from '../services/search'
import photoUrlsByUuid from '../services/photos'

type ExpertCard = {
  uuid: string
  name: string
  jobTitle?: string | null
  email?: string | null
  documentCount: number
  semantic?: { rank: number; score: number }
}

export default function ResultsView() {
  const { query, experts, error, isSemantic } = useLoaderData<typeof loadSearchResults>()
  const { state, revalidate } = useRevalidator()
  const photos = photoUrlsByUuid()
  const cards: ExpertCard[] | undefined = isSemantic
    ? experts?.map((expert) => ({
        uuid: expert.expert_id,
        name: expert.name || 'Unnamed expert',
        documentCount: expert.evidence.length,
        semantic: { rank: expert.rank, score: expert.aggregate_score },
      }))
    : experts?.map((expert) => ({
        uuid: expert.uuid,
        name: expert.name || [expert.first_name, expert.last_name].filter(Boolean).join(' ') || 'Unnamed expert',
        jobTitle: expert.job_title,
        email: expert.email,
        documentCount: expert.matched_document_count,
      }))

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-12 sm:px-6">
      <header className="flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="min-w-0 break-words text-2xl font-semibold">
          {query ? <>Results for “{query}”</> : 'Search results'}
        </h1>
        <Link to="/" className="link link-primary">New search</Link>
      </header>

      {!query && <p>Enter a search term to find experts.</p>}

      {error && (
        <div className="flex flex-wrap items-center gap-4">
          <p role="alert">{error}</p>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => void revalidate()}
            disabled={state === 'loading'}
          >
            {state === 'loading' ? 'Retrying…' : 'Try again'}
          </button>
        </div>
      )}

      {query && cards?.length === 0 && <p>No matching experts found.</p>}

      {cards && cards.length > 0 && (
        <ul className="flex flex-col gap-3">
          {cards.map(({ uuid, name, jobTitle, email, documentCount, semantic }) => {
            const photoUrl = photos.get(uuid.toLowerCase())

            return (
              <li key={uuid} className="flex items-start gap-4 rounded-box border border-base-300 p-4">
                <div className="avatar shrink-0">
                  <div className="w-24 rounded">
                    {photoUrl ? (
                      <img alt="" src={photoUrl} loading="lazy" />
                    ) : (
                      <span aria-hidden="true" className="grid aspect-square place-items-center bg-base-200 text-base-content/60">
                        <FiUser className="size-12" />
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex min-w-0 flex-col gap-1">
                  <h2 className="break-words text-lg font-semibold">
                    {name}
                  </h2>
                  {jobTitle && <p>{jobTitle}</p>}
                  {email && (
                    <a href={`mailto:${email}`} className="link link-primary self-start break-all">
                      {email}
                    </a>
                  )}
                  {semantic && (
                    <p className="text-sm text-base-content/70">
                      Rank {semantic.rank} · Score {semantic.score.toFixed(2)}
                    </p>
                  )}
                  <p className="text-sm text-base-content/70">
                    {documentCount} matching {documentCount === 1 ? 'document' : 'documents'}
                  </p>
                  <Link to={`/experts/${uuid}`}>
                    View details
                  </Link>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </main>
  )
}
