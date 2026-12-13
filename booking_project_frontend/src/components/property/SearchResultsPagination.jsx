// Imports needed: usePropertySearchFilters (default) from '../../hooks/usePropertySearchFilters'

// TODO: Export a default function `SearchResultsPagination()` that:
//   1. Calls usePropertySearchFilters() to get filters and setPage.
//      Derives currentPage from filters.page.
//   2. Renders a DaisyUI join centred below the results with three buttons:
//      - "« Previous": disabled when currentPage <= 1; onClick calls setPage(currentPage - 1)
//      - "Page {currentPage}": non-interactive display button (pointer-events-none)
//      - "Next »": onClick calls setPage(currentPage + 1)
//      Style the active/hover state with green colours to match the rest of the UI.

import { usePropertySearchFilters } from '../../hooks/usePropertySearchFilters'

export default function SearchResultsPagination({ hasNext }) {
    const { filters, setPage } = usePropertySearchFilters()
    const currentPage = filters.page

    return (
        <div className="flex justify-center mt-6">
            <div className="join">
                <button
                    className="join-item btn hover:bg-green-600 hover:text-white"
                    disabled={currentPage <= 1}
                    onClick={() => setPage(currentPage - 1)}
                >
                    « Previous
                </button>
                <button className="join-item btn bg-green-600 text-white pointer-events-none" tabIndex={-1}>
                    Page {currentPage}
                </button>
                <button
                    className="join-item btn hover:bg-green-600 hover:text-white"
                    disabled={!hasNext}
                    onClick={() => setPage(currentPage + 1)}
                >
                    Next »
                </button>
            </div>
        </div>
    )
}
