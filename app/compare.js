// The price check: the same product at three stores, side by side, so a
// shopper can see at a glance which store is actually cheapest. The numbers
// come from PRICE_CHECK in deals.js — each price was read from a named
// source on Black Friday itself, 27 November 2026.

import { PRICE_CHECK } from "./deals.js";

function money(n) {
  return "$" + n.toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
}

export function priceCheckHtml() {
  const cheapest = Math.min(...PRICE_CHECK.rows.map((r) => r.price));
  const rows = PRICE_CHECK.rows
    .map(
      (r) => `<tr${r.price === cheapest ? ' class="cheapest"' : ""}>
      <td>${esc(r.store)}${r.price === cheapest ? ' <span class="best">cheapest</span>' : ""}</td>
      <td class="num">${money(r.price)}</td>
      <td>${esc(r.source)}</td>
    </tr>`,
    )
    .join("");
  return `<h2>Price check: ${esc(PRICE_CHECK.product)}</h2>
  <p>Same earbuds, three stores — checked on Black Friday, 27 Nov 2026.</p>
  <table class="check">
    <thead><tr><th>Store</th><th>Price</th><th>Where the price was read</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <p class="takeaway">${esc(PRICE_CHECK.takeaway)}</p>`;
}
