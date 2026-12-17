/** DUP-06: paging rules shared by the TMS infinite load queries. */
import type { PagedResponse } from "@/types/api.types";
import type { LoadResponse } from "@/types/loads/load.dto";
import type { TmsShipmentView } from "@/types/tms-flow/tmsFlow.types";

type PageInfo = Pick<PagedResponse<unknown>, "items" | "totalItems" | "totalPages" | "currentPage">;

/**
 * Next page number, or undefined at the end. A short page always ends the
 * list; otherwise trust totalPages, then totalItems.
 */
export function nextDispatchPageParam(
  lastPage: PageInfo,
  loadedPageCount: number,
  pageSize: number,
): number | undefined {
  const current = lastPage.currentPage || loadedPageCount;
  if (lastPage.items.length < pageSize) return undefined;
  if (lastPage.totalPages > 0) {
    return current < lastPage.totalPages ? current + 1 : undefined;
  }
  if (lastPage.totalItems > current * pageSize) {
    return current + 1;
  }
  return undefined;
}

/** One page of a list sorted and filtered on the client (fallback when the server endpoint is missing). */
export function sliceFallbackPage(
  shipments: readonly TmsShipmentView[],
  pageNumber: number,
  pageSize: number,
): { page: PagedResponse<LoadResponse>; shipments: TmsShipmentView[] } {
  const start = (pageNumber - 1) * pageSize;
  const slice = shipments.slice(start, start + pageSize);
  const totalItems = shipments.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  return {
    page: {
      items: slice.map((item) => item.raw),
      totalItems,
      totalPages,
      currentPage: pageNumber,
      pageSize,
    },
    shipments: slice,
  };
}
