// Bargain Beacon: the deal finder itself. Hash routes, so every view is a
// link a shopper can share:
//
//   #/                                  the list, filters in the query
//   #/?q=airpods&category=Audio&minOff=30&sort=discount
//   #/deal/<id>                         one deal, with its cross-store compare
//
// The filters re-render live as the shopper types or picks, and the URL is
// kept in step so a filtered view can be bookmarked. window.__shotReady is
// false while a page renders and true once it is on screen, so a screenshot
// script knows when to capture.

import { deals } from "./data.js";
import { filterDeals } from "./filters.js";
import { dealCard, dealPage, listPage, missingPage } from "./views.js";

const app = document.getElementById("app");

function readState() {
  const hash = location.hash.replace(/^#\/?/, "");
  const [path, query] = hash.split("?");
  const params = new URLSearchParams(query ?? "");
  return {
    path,
    state: {
      q: params.get("q") ?? "",
      category: params.get("category") ?? "All",
      store: params.get("store") ?? "All",
      minOff: Number(params.get("minOff") ?? 0) || 0,
      sort: params.get("sort") ?? "best",
    },
  };
}

function writeState(state) {
  const params = new URLSearchParams();
  if (state.q) params.set("q", state.q);
  if (state.category && state.category !== "All") params.set("category", state.category);
  if (state.store && state.store !== "All") params.set("store", state.store);
  if (state.minOff) params.set("minOff", String(state.minOff));
  if (state.sort && state.sort !== "best") params.set("sort", state.sort);
  const query = params.toString();
  history.replaceState(null, "", `#/${query ? `?${query}` : ""}`);
}

function bindControls(state) {
  const form = document.getElementById("controls");
  if (!form) return;
  form.addEventListener("input", () => {
    const data = new FormData(form);
    const next = {
      q: String(data.get("q") ?? ""),
      category: String(data.get("category") ?? "All"),
      store: String(data.get("store") ?? "All"),
      minOff: Number(data.get("minOff") ?? 0) || 0,
      sort: String(data.get("sort") ?? "best"),
    };
    writeState(next);
    const shown = filterDeals(deals, next);
    document.getElementById("results").innerHTML =
      shown.length === 0
        ? `<p class="empty">No deal matches those filters. Try clearing the search or lowering the minimum discount.</p>`
        : `<div class="grid">${shown.map(dealCard).join("")}</div>`;
    document.getElementById("count").textContent = `${shown.length} of ${deals.length} deals`;
  });
  form.addEventListener("submit", (event) => event.preventDefault());
}

function render() {
  window.__shotReady = false;
  const { path, state } = readState();
  const match = path.match(/^deal\/([^/?]+)/);
  if (match) {
    const found = deals.find((d) => d.id === decodeURIComponent(match[1]));
    document.title = `${found ? found.title : "Deal not found"} | Bargain Beacon`;
    app.innerHTML = found ? dealPage(found, deals) : missingPage();
  } else {
    const shown = filterDeals(deals, state);
    document.title = "Bargain Beacon | Black Friday deals checked today";
    app.innerHTML = listPage(shown, deals, state);
    bindControls(state);
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

// The list page renders from the router; the live filter re-renders only
// the results, using the same card markup from views.js.
window.addEventListener("hashchange", render);
render();
