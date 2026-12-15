import { useState } from "react";
import type { ReactNode } from "react";

function ExpertCardSection<T>({ title, items, cardsPerPage = 10, renderCard }: {
    title: string;
    items: T[];
    cardsPerPage?: number;
    renderCard: (item: T) => ReactNode;
}) {
    const [page, setPage] = useState(0);
    const pageCount = Math.ceil(items.length / cardsPerPage);
    const start = page * cardsPerPage;

    return (
        <section className="flex w-full flex-col items-center gap-4 px-4 py-4">
            <h2 className="text-center text-2xl font-semibold sm:text-3xl">{title}</h2>
            <div className="flex w-full flex-wrap gap-4">
                {items.slice(start, start + cardsPerPage).map(renderCard)}
            </div>
            {pageCount > 1 && (
                <nav aria-label={`${title} pagination`} className="flex flex-wrap items-center justify-center gap-2">
                    <button type="button" className="btn btn-sm" disabled={page === 0} onClick={() => setPage(page - 1)}>
                        Previous
                    </button>
                    <span aria-live="polite">Page {page + 1} of {pageCount}</span>
                    <button type="button" className="btn btn-sm" disabled={page === pageCount - 1} onClick={() => setPage(page + 1)}>
                        Next
                    </button>
                </nav>
            )}
        </section>
    );
}

export default ExpertCardSection;
