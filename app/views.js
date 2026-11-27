// HTML for every page, built from the deal data. Every value that came from
// the data is escaped before it goes into the page, so a stray character in a
// title can never break the markup.

import { VERDICT_LABELS, categoriesOf, discountPercent, sameProduct, saving, storesOf, summary } from "./filters.js";

const escape = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const usd = (n) => `$${Number(n).toLocaleString("en-US", { minimumFractionDigits: n % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 })}`;
const checkedWhen = (iso) =>
  new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "UTC" }) +
  " UTC";

function verdictBadge(deal) {
  return `<span class="verdict verdict-${escape(deal.verdict)}">${escape(VERDICT_LABELS[deal.verdict] ?? deal.verdict)}</span>`;
}

function priceLine(deal) {
  const per = deal.per === "month" ? " /mo" : "";
  return `<p class="price"><strong>${usd(deal.price)}${per}</strong> <s>${usd(deal.was)}${per}</s> <span class="off">${discountPercent(deal)}% off</span></p>
  <p class="save">You save ${usd(saving(deal))}${deal.per === "month" ? " a month" : ""}</p>`;
}

export function dealCard(deal) {
  return `<article class="card">
  <h3><a href="#/deal/${encodeURIComponent(deal.id)}">${escape(deal.title)}</a></h3>
  <p class="meta">${escape(deal.store)} &middot; ${escape(deal.category)}</p>
  ${verdictBadge(deal)}
  ${priceLine(deal)}
  <p class="checked">Price checked ${checkedWhen(deal.checked)}</p>
  <p><a class="store-link" href="${escape(deal.url)}" target="_blank" rel="noopener">View at ${escape(deal.store)} &rarr;</a></p>
</article>`;
}

export function dealRows(deals) {
  if (deals.length === 0) {
    return `<p class="empty">No deal matches those filters. Try clearing the search or lowering the minimum discount.</p>`;
  }
  return `<div class="grid">${deals.map(dealCard).join("")}</div>`;
}

// The list page: headline numbers, the working search and filters, then the
// deals. The controls carry the current state so a link can open the page
// already filtered (used by the screenshots and by sharing a search).
export function listPage(deals, all, state) {
  const stats = summary(all);
  const options = (items, current) =>
    items.map((v) => `<option${v === current ? " selected" : ""}>${escape(v)}</option>`).join("");
  return `<section class="hero">
  <h1>Black Friday deals worth your money</h1>
  <p class="lede">${stats.total} deals checked today, ${stats.avgOff}% off on average, ${usd(stats.totalSaving)} in total savings &mdash; including ${stats.lows} all-time lows. Every price was read at the store or in a deals source that names it.</p>
  <p class="stats"><span><strong>${stats.total}</strong> deals</span><span><strong>${stats.avgOff}%</strong> average discount</span><span><strong>${usd(stats.totalSaving)}</strong> total savings</span><span><strong>${stats.lows}</strong> all-time lows</span></p>
</section>
<form class="controls" id="controls">
  <label>Search <input type="search" name="q" value="${escape(state.q ?? "")}" placeholder="AirPods, TV, laptop&hellip;" autocomplete="off"></label>
  <label>Category <select name="category"><option>All</option>${options(categoriesOf(all), state.category ?? "All")}</select></label>
  <label>Store <select name="store"><option>All</option>${options(storesOf(all), state.store ?? "All")}</select></label>
  <label>At least <select name="minOff">${[0, 20, 30, 40, 50].map((n) => `<option value="${n}"${Number(state.minOff ?? 0) === n ? " selected" : ""}>${n === 0 ? "Any discount" : `${n}% off`}</option>`).join("")}</select></label>
  <label>Sort <select name="sort">
    <option value="best"${state.sort === "best" ? " selected" : ""}>Best deals first</option>
    <option value="discount"${state.sort === "discount" ? " selected" : ""}>Biggest % off</option>
    <option value="saving"${state.sort === "saving" ? " selected" : ""}>Biggest saving</option>
    <option value="price-low"${state.sort === "price-low" ? " selected" : ""}>Lowest price</option>
    <option value="price-high"${state.sort === "price-high" ? " selected" : ""}>Highest price</option>
  </select></label>
</form>
<p class="count" id="count">${deals.length} of ${all.length} deals</p>
<div id="results">${dealRows(deals)}</div>
<p class="note">Prices move on Black Friday: always check the price at checkout. Deals end when the store says so; the end date on each card is what the source stated.</p>`;
}

// One deal's page: the full story, the honest verdict with its evidence,
// the same product at other stores, and the source of the price.
export function dealPage(deal, all) {
  const others = sameProduct(all, deal);
  const compare =
    others.length === 0
      ? ""
      : `<section class="compare"><h2>Same product, other stores</h2>
  <ul>${others
    .map(
      (o) =>
        `<li><a href="#/deal/${encodeURIComponent(o.id)}">${escape(o.store)}</a> &mdash; <strong>${usd(o.price)}</strong> <s>${usd(o.was)}</s> (${discountPercent(o)}% off) ${verdictBadge(o)}</li>`,
    )
    .join("")}</ul>
  <p class="note">The cheapest store for this product today is <strong>${escape(cheapestOf([deal, ...others]).store)}</strong> at <strong>${usd(cheapestOf([deal, ...others]).price)}</strong>.</p></section>`;
  return `<p><a href="#/">&larr; All deals</a></p>
<article class="detail">
  <h1>${escape(deal.title)}</h1>
  <p class="meta">${escape(deal.store)} &middot; ${escape(deal.category)} &middot; ends ${escape(deal.ends)}</p>
  ${verdictBadge(deal)}
  ${priceLine(deal)}
  <h2>Is it really a deal?</h2>
  <p>${escape(deal.evidence)}</p>
  <h2>Where the price came from</h2>
  <p>Sale price ${usd(deal.price)} and usual price ${usd(deal.was)} were read ${checkedWhen(deal.checked)} in: ${escape(deal.source)}.</p>
  <p><a class="store-link" href="${escape(deal.url)}" target="_blank" rel="noopener">View it at ${escape(deal.store)} &rarr;</a></p>
</article>
${compare}`;
}

function cheapestOf(list) {
  return [...list].sort((a, b) => a.price - b.price)[0];
}

export function missingPage() {
  return `<h1>Deal not found</h1>
<p>There is no deal at this address. <a href="#/">See all deals</a>.</p>`;
}
