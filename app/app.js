// Bargain Beacon — the deal finder itself. Renders the deal board from deals.js,
// wires up search, category / store / discount / verdict filters and sorting,
// and shows one deal at a time on #/deal/<id> routes. Everything runs from
// the files in app/; nothing is fetched from the network at run time.
//
// window.__shotReady flips to true once the current view is on screen, so a
// screenshot script knows when to capture.

import { CATEGORIES, CHECKED_LABEL, DEALS, STORES } from "./deals.js";
import { priceCheckHtml } from "./compare.js";

const board = document.getElementById("board");
const countLine = document.getElementById("count-line");
const searchBox = document.getElementById("search");
const categoryPick = document.getElementById("category");
const storePick = document.getElementById("store");
const discountPick = document.getElementById("discount");
const verdictPick = document.getElementById("verdict");
const sortPick = document.getElementById("sort");

const VERDICT_LABEL = {
  "new-low": "New low",
  strong: "Strong price",
  routine: "Routine sale",
};

function money(n) {
  return "$" + n.toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
}

function offPct(d) {
  return Math.round((1 - d.sale / d.was) * 100);
}

function saved(d) {
  return d.was - d.sale;
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
}

function fillOptions(select, values, allLabel) {
  select.innerHTML =
    `<option value="">${esc(allLabel)}</option>` +
    values.map((v) => `<option value="${esc(v)}">${esc(v)}</option>`).join("");
}

function stateFromControls() {
  return {
    q: searchBox.value.trim().toLowerCase(),
    category: categoryPick.value,
    store: storePick.value,
    minOff: Number(discountPick.value || 0),
    verdict: verdictPick.value,
    sort: sortPick.value,
  };
}

function applyFilters(list, s) {
  let out = list.filter((d) => {
    if (s.q && !(d.name + " " + d.store + " " + d.category).toLowerCase().includes(s.q)) return false;
    if (s.category && d.category !== s.category) return false;
    if (s.store && d.store !== s.store) return false;
    if (s.minOff && offPct(d) < s.minOff) return false;
    if (s.verdict && d.verdict !== s.verdict) return false;
    return true;
  });
  const by = {
    off: (a, b) => offPct(b) - offPct(a),
    saved: (a, b) => saved(b) - saved(a),
    price: (a, b) => a.sale - b.sale,
    name: (a, b) => a.name.localeCompare(b.name),
  }[s.sort] || ((a, b) => offPct(b) - offPct(a));
  return [...out].sort(by);
}

function cardHtml(d) {
  const pct = offPct(d);
  return `<article class="card verdict-${d.verdict}">
    <div class="card-top">
      <span class="store">${esc(d.store)}</span>
      <span class="cat">${esc(d.category)}</span>
    </div>
    <h3><a href="#/deal/${esc(d.id)}">${esc(d.name)}</a></h3>
    <p class="prices"><span class="sale">${money(d.sale)}</span>
      <s class="was">${money(d.was)}</s>
      <span class="pct">−${pct}%</span></p>
    <p class="save">You save ${money(saved(d))}</p>
    <p class="signal"><span class="chip">${VERDICT_LABEL[d.verdict]}</span> ${esc(d.evidence)}</p>
    <p class="checked">Checked ${esc(CHECKED_LABEL)}</p>
    <p class="source">Source: ${esc(d.source)}</p>
    <a class="go" href="${esc(d.url)}" target="_blank" rel="noopener">View at ${esc(d.store)} ↗</a>
  </article>`;
}

function renderList() {
  const s = stateFromControls();
  const shown = applyFilters(DEALS, s);
  countLine.textContent =
    shown.length === DEALS.length
      ? `Showing all ${DEALS.length} deals · sorted by ${sortPick.options[sortPick.selectedIndex].text.toLowerCase()}`
      : `Showing ${shown.length} of ${DEALS.length} deals`;
  board.innerHTML =
    shown.length === 0
      ? `<p class="empty">No deal matches those filters. Try widening the discount or clearing the search.</p>`
      : `<div class="grid">${shown.map(cardHtml).join("")}</div>`;
  document.title = "Bargain Beacon — Black Friday Deal Finder";
}

function renderDetail(id) {
  const d = DEALS.find((x) => x.id === id);
  if (!d) {
    board.innerHTML = `<p class="empty">There is no deal at this address. <a href="#/">See all ${DEALS.length} deals</a>.</p>`;
    document.title = "Deal not found — Bargain Beacon";
    return;
  }
  const pct = offPct(d);
  const same = DEALS.filter((x) => x.category === d.category && x.id !== d.id).slice(0, 4);
  board.innerHTML = `<p class="back"><a href="#/">← All ${DEALS.length} deals</a></p>
  <article class="detail verdict-${d.verdict}">
    <div class="card-top"><span class="store">${esc(d.store)}</span><span class="cat">${esc(d.category)}</span></div>
    <h2>${esc(d.name)}</h2>
    <p class="prices big"><span class="sale">${money(d.sale)}</span>
      <s class="was">${money(d.was)}</s><span class="pct">−${pct}%</span></p>
    <p class="save">You save ${money(saved(d))} off the usual price.</p>
    <p class="signal"><span class="chip">${VERDICT_LABEL[d.verdict]}</span> ${esc(d.evidence)}</p>
    <p>${esc(d.note)}</p>
    <dl class="facts">
      <dt>Store</dt><dd>${esc(d.store)}</dd>
      <dt>Category</dt><dd>${esc(d.category)}</dd>
      <dt>Checked</dt><dd>${esc(CHECKED_LABEL)}</dd>
      <dt>Source</dt><dd>${esc(d.source)}</dd>
    </dl>
    <a class="go big" href="${esc(d.url)}" target="_blank" rel="noopener">View at ${esc(d.store)} ↗</a>
    <p class="warn">Prices move all day on Black Friday — check the price at checkout before you buy.</p>
  </article>
  ${same.length ? `<h2 class="more-h">More ${esc(d.category)} deals</h2><div class="grid">${same.map(cardHtml).join("")}</div>` : ""}`;
  document.title = `${d.name} — ${money(d.sale)} at ${d.store} | Bargain Beacon`;
}

function render() {
  window.__shotReady = false;
  const hash = location.hash || "#/";
  const dealMatch = hash.match(/^#\/deal\/([^/?]+)/);
  const qMatch = hash.match(/^#\/q\/(.+)/);
  const offMatch = hash.match(/^#\/off\/(\d+)/);
  if (dealMatch) {
    renderDetail(decodeURIComponent(dealMatch[1]));
  } else {
    if (qMatch) searchBox.value = decodeURIComponent(qMatch[1]);
    if (offMatch) discountPick.value = offMatch[1];
    renderList();
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

fillOptions(categoryPick, CATEGORIES, "All categories");
fillOptions(storePick, STORES, "All stores");
fillOptions(
  verdictPick,
  ["new-low", "strong", "routine"],
  "Any verdict",
);
document.getElementById("price-check").innerHTML = priceCheckHtml();
document.getElementById("deal-total").textContent = String(DEALS.length);
document.getElementById("store-total").textContent = String(STORES.length);
document.getElementById("newlow-total").textContent = String(DEALS.filter((d) => d.verdict === "new-low").length);
document.getElementById("saving-total").textContent = money(
  DEALS.reduce((sum, d) => sum + saved(d), 0),
);

for (const el of [searchBox, categoryPick, storePick, discountPick, verdictPick, sortPick]) {
  el.addEventListener("input", () => {
    if (location.hash.startsWith("#/deal/")) location.hash = "#/";
    else renderList();
  });
}
window.addEventListener("hashchange", render);
render();
