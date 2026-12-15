import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { FiInfo } from 'react-icons/fi'
import { useNavigate, useNavigation, Link } from 'react-router-dom'


function SearchView (){
    const searchInput = useRef<HTMLInputElement>(null)
    const navigate = useNavigate()
    const navigation = useNavigation()
    const isSearching = navigation.location?.pathname === '/results'
    const [isSemantic, setSemantic] = useState(false);
    
    function submitSearch(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        const query = searchInput.current?.value.trim()
        const semantic = isSemantic.toString()
        
        if (!query) {
            searchInput.current?.focus()
            return
        }
        
        void navigate({ pathname: '/results', search: new URLSearchParams({ q: query, s: semantic }).toString() })
    }
    
    useEffect(() => {
        function focusSearch(event: KeyboardEvent) {
            if (!event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.key.toLowerCase() !== 'k') return
            
            event.preventDefault()
            searchInput.current?.focus()
        }
        
        window.addEventListener('keydown', focusSearch)
        return () => window.removeEventListener('keydown', focusSearch)
    }, [])
    
    return(
        <main className="mx-auto flex w-full max-w-2xl flex-col px-4 py-12 sm:px-6 sm:py-20">
            <form role="search" onSubmit={submitSearch}>
                <label className="input input-lg w-full">
                    <svg className="h-[1em] opacity-50" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true">
                        <g strokeLinejoin="round" strokeLinecap="round" strokeWidth="2.5" fill="none" stroke="currentColor">
                            <circle cx="11" cy="11" r="8" />
                            <path d="m21 21-4.3-4.3" />
                        </g>
                    </svg>
                    <input
                        ref={searchInput}
                        type="search"
                        className="min-w-0 grow"
                        placeholder="Search"
                        aria-label="Search for experts"
                        aria-keyshortcuts="Meta+K"
                        required
                    />
                    <kbd className="kbd kbd-sm" aria-hidden="true">⌘</kbd>
                    <kbd className="kbd kbd-sm" aria-hidden="true">K</kbd>
                </label>
                <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
                        <div className="group relative">
                            <button
                                type="button"
                                className="btn btn-ghost btn-circle btn-sm"
                                aria-label="Search mode information"
                                aria-describedby="search-mode-tooltip"
                            >
                                <FiInfo className="size-4" aria-hidden="true" />
                            </button>
                            <span
                                id="search-mode-tooltip"
                                role="tooltip"
                                className="invisible absolute left-0 top-full z-10 w-max max-w-56 rounded bg-neutral px-3 py-2 text-sm text-neutral-content shadow-md group-hover:visible group-focus-within:visible"
                            >
                                Keyword search is the default when semantic search is off.
                            </span>
                        </div>
                        <input type="checkbox" checked={isSemantic} className="toggle" aria-label="Semantic search" onInput={() => setSemantic(!isSemantic)}/>
                        <span>semantic search</span>
                    </div>
                    <button type="submit" className="btn btn-outline btn-primary sm:shrink-0" disabled={isSearching}>
                        {isSearching ? 'Searching…' : 'Search'}
                    </button>
                </div>
            </form>
            {/*chat with DarIA Guidance Agent*/}
                    <section className='flex justify-center m-16'>
                        <Link to="/chat">
                            <div className="aura aura-silver">
                                <div className="card bg-base-100">
                                    <div className="card-body">
                                        <p className='font-extralight'>Chat with the AI guidance agent</p>
                                    </div>
                                </div>
                            </div>
                        </Link>
                    </section>
                {/* </div>
            </div> */}
        </main>
    )
}

export default SearchView
