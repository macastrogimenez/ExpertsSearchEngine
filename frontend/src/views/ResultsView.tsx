import { FiUser } from 'react-icons/fi'
import { Link, useLoaderData, useRevalidator } from 'react-router-dom'
import personPhotoLinks from '../assets/person_photo_links_complete.csv?raw'
import type { loadSearchResults } from '../search'

const photoUrlsByUuid = new Map(
  personPhotoLinks.trim().split(/\r?\n/).slice(1).map((row) => {
    const [uuid, photoUrl] = row.split(',')
    return [uuid.toLowerCase(), photoUrl] as const
  }),
)

export default function ResultsView() {
  const { query, experts, error } = useLoaderData<typeof loadSearchResults>()
  const { state, revalidate } = useRevalidator()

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

      {query && experts?.length === 0 && <p>No matching experts found.</p>}

      {Boolean(experts?.length) && (
        <ul className="flex flex-col gap-3">
          {experts?.map((expert) => {
            const photoUrl = photoUrlsByUuid.get(expert.uuid.toLowerCase())

            return (
              <li key={expert.uuid} className="flex items-start gap-4 rounded-box border border-base-300 p-4">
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
                    {expert.name || [expert.first_name, expert.last_name].filter(Boolean).join(' ') || 'Unnamed expert'}
                  </h2>
                  {expert.job_title && <p>{expert.job_title}</p>}
                  {expert.email && (
                    <a href={`mailto:${expert.email}`} className="link link-primary self-start break-all">
                      {expert.email}
                    </a>
                  )}
                  <p className="text-sm text-base-content/70">
                    {expert.matched_document_count} matching {expert.matched_document_count === 1 ? 'document' : 'documents'}
                  </p>
                  <Link to={`/experts/${expert.uuid}`}>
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
