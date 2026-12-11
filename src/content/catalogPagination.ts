export const PAGE_SIZE = 12;

// Invalid, repeated, or unsafe values fall back to page 1; valid overflow clamps.
export function paginate<T>(items: readonly T[], requested: string | string[] | undefined) {
  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const parsed =
    typeof requested === "string" && /^[1-9]\d*$/.test(requested) ? Number(requested) : NaN;
  const page = Number.isSafeInteger(parsed) && parsed > 0 ? Math.min(parsed, totalPages) : 1;
  return {
    page,
    totalPages,
    showPagination: items.length > PAGE_SIZE,
    items: items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
  };
}
