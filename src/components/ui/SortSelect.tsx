"use client";

export default function SortSelect({ defaultValue }: { defaultValue: string }) {
  return (
    <select
      name="sort"
      aria-label="Sort listings"
      defaultValue={defaultValue}
      onChange={(e) => {
        const form = e.target.form;
        if (form) form.requestSubmit();
      }}
      className="exown-sort-control cursor-pointer rounded-lg border border-border-subtle bg-surface px-3 py-2 text-sm font-semibold text-foreground"
    >
      <option value="">Newest First</option>
      <option value="trending">Trending</option>
      <option value="price_asc">Price: Low to High</option>
      <option value="price_desc">Price: High to Low</option>
    </select>
  );
}
