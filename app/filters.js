// Filtering and sorting for the deal list. Pure functions over the deals
// array: given a query, they return the deals a shopper should see, in the
// order they asked for. No DOM here, so the same code can be tested on its
// own with node.

export const VERDICT_LABELS = {
  "all-time-low": "All-time low",
  "strong": "Strong deal",
  "good": "Good deal",
  "modest": "Modest cut",
  "routine": "Routine sale",
};

// Rank of each verdict, best first, used by the default "best deals first"
// sort. An all-time low beats a strong deal even when the strong deal's
// percentage is higher, because a record price is the rarer signal.
export const VERDICT_RANK = {
  "all-time-low": 0,
  "strong": 1,
  "good": 2,
  "modest": 3,
  "routine": 4,
};

export function discountPercent(deal) {
  if (!deal.was || deal.was <= 0) return 0;
  return Math.round((1 - deal.price / deal.was) * 100);
}

export function saving(deal) {
  return Math.max(0, deal.was - deal.price);
}

// The distinct categories and stores in the data, in first-seen order, for
// the filter controls.
export function categoriesOf(deals) {
  return [...new Set(deals.map((d) => d.category))];
}

export function storesOf(deals) {
  return [...new Set(deals.map((d) => d.store))];
}

// state: { q, category, store, minOff, sort }
//   q        free text, matched against title, store and category
//   category "All" or one category
//   store    "All" or one store
//   minOff   0, 20, 30, 40 or 50 (minimum discount percent)
//   sort     "best" | "discount" | "saving" | "price-low" | "price-high"
export function filterDeals(deals, state) {
  const q = (state.q ?? "").trim().toLowerCase();
  const shown = deals.filter((d) => {
    if (q && !`${d.title} ${d.store} ${d.category}`.toLowerCase().includes(q)) return false;
    if (state.category && state.category !== "All" && d.category !== state.category) return false;
    if (state.store && state.store !== "All" && d.store !== state.store) return false;
    if (state.minOff && discountPercent(d) < state.minOff) return false;
    return true;
  });
  return sortDeals(shown, state.sort ?? "best");
}

export function sortDeals(deals, sort) {
  const list = [...deals];
  switch (sort) {
    case "discount":
      return list.sort((a, b) => discountPercent(b) - discountPercent(a));
    case "saving":
      return list.sort((a, b) => saving(b) - saving(a));
    case "price-low":
      return list.sort((a, b) => a.price - b.price);
    case "price-high":
      return list.sort((a, b) => b.price - a.price);
    case "best":
    default:
      // Best verdict first, then biggest discount, then biggest saving.
      return list.sort(
        (a, b) =>
          VERDICT_RANK[a.verdict] - VERDICT_RANK[b.verdict] ||
          discountPercent(b) - discountPercent(a) ||
          saving(b) - saving(a),
      );
  }
}

// Deals for the same product at another store, for the "also at" comparison
// on a deal's page. Two deals are the same product when their titles match
// after stripping nothing: titles are written identically across stores.
export function sameProduct(deals, deal) {
  return deals.filter((d) => d.id !== deal.id && d.title === deal.title);
}

// Headline numbers for the page header. The total saving counts one-off
// purchases only: the three streaming deals save money every month, so their
// monthly saving is reported on their own cards instead of being folded
// into a one-off total, which would overstate it.
export function summary(deals) {
  const total = deals.length;
  const avgOff = total === 0 ? 0 : Math.round(deals.reduce((s, d) => s + discountPercent(d), 0) / total);
  const totalSaving = deals.filter((d) => d.per === "each").reduce((s, d) => s + saving(d), 0);
  const lows = deals.filter((d) => d.verdict === "all-time-low").length;
  return { total, avgOff, totalSaving, lows };
}
