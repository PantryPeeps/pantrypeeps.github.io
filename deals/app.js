"use strict";

const categories = ["Pantry Food", "Pets", "Household", "Hygiene"];
const pricingLabel = "Check today’s pricing for the item";
const weekPanel = document.querySelector("#weeks");
const count = document.querySelector("#result-count");
const buttons = [...document.querySelectorAll("[data-store]")];
const categoryFilter = document.querySelector("#category-filter");
const searchInput = document.querySelector("#deal-search");
const toolbar = document.querySelector(".toolbar");
const dateFormat = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
let store = "all";
let searchTerm = "";
let deals = [];

function element(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content) node.textContent = content;
  return node;
}

function normalizeSearchText(value) {
  return String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

function weekLabel(isoDate) {
  const start = new Date(isoDate + "T00:00:00Z");
  return "Week of " + dateFormat.format(start);
}

function dealCard(deal) {
  const card = element("article", "card");
  card.id = deal.slug;
  if (deal.layout === "promotion") card.classList.add("promotion-card");
  if (deal.layout === "promotion" && Array.isArray(deal.promotion_items) && deal.promotion_items.length) {
    card.classList.add("promotion-examples");
    const product = element("div", "product promotion-visual");
    product.append(element("div", "promo-heading", deal.promotion_heading), element("div", "promo-example-label", deal.promotion_subheading));
    const tiles = element("div", "promo-tiles");
    for (const item of deal.promotion_items) {
      const tile = element("div", "promo-tile");
      const img = element("img", "promo-example-image");
      img.src = item.image;
      img.alt = item.name;
      img.loading = "lazy";
      tile.append(img, element("div", "promo-tile-label", item.name), element("div", "promo-tile-size", item.size));
      tiles.append(tile);
    }
    product.append(tiles);
    card.append(product);
  } else if (deal.layout === "promotion") {
    const product = element("div", "product promotion-visual");
    const title = element("div", "promo-heading", "BUILD YOUR OWN BARGAIN");
    product.append(title, element("div", "promo-example-label", "EXAMPLE SELECTIONS"));
    const tiles = element("div", "promo-tiles");
    const names = ["Elf on the Shelf", "Rice Krispies Holly Jolly Minis", "Twinings Winter Spice", "Twinings Calm & Cozy", "Twinings Ultra Spice Chai"];
    names.forEach((name, i) => {
      const tile = element("div", "promo-tile");
      const img = element("div", "promo-tile-image");
      img.style.backgroundImage = 'url("' + deal.image + '")';
      img.style.backgroundPosition = (i * 25) + "% center";
      img.setAttribute("role", "img");
      img.setAttribute("aria-label", name);
      tile.append(img, element("div", "promo-tile-label", name));
      tiles.append(tile);
    });
    product.append(tiles, element("div", "promo-example-label", "MANY MORE ITEMS AVAILABLE"));
    card.append(product);
  } else if (Array.isArray(deal.choice_images) && deal.choice_images.length) {
    const product = element("div", "product choices");
    const choices = element("div", "choice-grid");
    for (const item of deal.choice_images) {
      const choice = element("div", "choice");
      const img = element("img");
      img.src = item.image;
      img.alt = item.alt || "";
      img.loading = "lazy";
      choice.append(img);
      if (item.alt) choice.append(element("span", "", item.alt));
      choices.append(choice);
    }
    product.append(choices);
    card.append(product);
  } else if (deal.image) {
    const product = element("div", "product");
    const img = element("img");
    img.src = deal.image;
    img.alt = deal.layout === "promotion" ? "Example selections: Elf on the Shelf Graham Snacks, Rice Krispies Holly Jolly Minis, Twinings Winter Spice, Calm & Cozy, and Ultra Spice Chai" : "";
    img.loading = "lazy";
    product.append(img);
    card.append(product);
  } else {
    card.append(element("div", "product-empty"));
  }

  const productVisual = card.querySelector(".product, .product-empty");
  if (productVisual && deal.deal_badge && deal.layout !== "promotion") {
    productVisual.append(element("span", "deal-badge deal-badge-" + deal.deal_type, deal.deal_badge));
  }

  const body = element("div", "card-content");
  body.append(
    element("span", "store " + deal.retailer.toLowerCase(), deal.retailer),
    element("h4", "", deal.title),
    element("p", "size", deal.size),
    element("p", "note", deal.note)
  );
  if (card.classList.contains("promotion-examples")) {
    body.append(element("p", "promotion-terms", deal.deal_info));
  } else {
  const callout = element("div", "deal-callout deal-callout-" + (deal.deal_type || "info"));
  callout.append(
    element("strong", "deal-callout-title", deal.deal_badge || "Deal information"),
    element("span", "", deal.deal_info || ("Check " + deal.retailer + " for current pricing and offer availability."))
  );
  body.append(callout);
  }
  if (deal.layout !== "promotion") body.append(element("p", "pricing-label", pricingLabel));
  const action = element("div", "card-action");
  if (deal.url) {
    const link = element("a", "retailer-link", card.classList.contains("promotion-examples") ? "Explore Eligible Deals on " + deal.retailer : deal.layout === "promotion" ? "Shop Eligible Items on " + deal.retailer : "Check Today’s Price on " + deal.retailer);
    link.href = deal.url;
    link.target = "_blank";
    link.rel = "nofollow sponsored noopener";
    action.append(link);
    if (deal.affiliate) action.append(element("span", "ad", "#ad"));
  } else {
    action.append(element("span", "pending", "Retailer link pending"));
  }
  body.append(action);
  card.append(body);
  return card;
}

function render() {
  const visibleDeals = deals.filter(deal =>
    (store === "all" || store === deal.retailer) &&
    (!categoryFilter.value || categoryFilter.value === deal.category) &&
    (!searchTerm || normalizeSearchText([deal.title, deal.retailer, deal.category, deal.note, deal.slug, ...(deal.search_terms || [])].join(" ")).includes(searchTerm))
  );
  const pinnedDeals = visibleDeals.filter(deal => deal.pinned === true);
  const weeklyDeals = visibleDeals.filter(deal => deal.pinned !== true);
  const weeks = [...new Set(weeklyDeals.map(deal => deal.week))].sort().reverse();
  count.textContent = visibleDeals.length + (visibleDeals.length === 1 ? " deal" : " deals");
  buttons.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.store === store)));
  weekPanel.replaceChildren();
  if (visibleDeals.length === 0) {
    weekPanel.append(element("p", "empty", "No deals match these filters."));
  }

  if (pinnedDeals.length) {
    const section = element("section", "pinned-deals");
    const heading = element("h2", "pinned-deals-heading", "📌 PINNED DEAL");
    heading.id = "pinned-deals-heading";
    section.setAttribute("aria-labelledby", heading.id);
    const grid = element("div", "grid pinned-grid");
    for (const deal of pinnedDeals) {
      const card = dealCard(deal);
      card.classList.add("pinned-card");
      grid.append(card);
    }
    section.append(heading, grid);
    weekPanel.append(section);
  }

  for (const week of weeks) {
    const section = element("section", "week");
    const heading = element("h2", "week-title", weekLabel(week));
    heading.id = "week-" + week;
    section.setAttribute("aria-labelledby", heading.id);
    section.append(heading);

    for (const category of categories) {
      const groupDeals = weeklyDeals.filter(deal => deal.week === week && deal.category === category);
      if (groupDeals.length === 0) continue;
      const group = element("section", "group");
      const grid = element("div", "grid");
      group.append(element("h3", "", category), grid);
      groupDeals.forEach(deal => grid.append(dealCard(deal)));
      section.append(group);
    }
    weekPanel.append(section);
  }
}

function showLinkedDeal() {
  const id = location.hash === "#ad" ? new URL(location.href).searchParams.get("deal") || "" : location.hash.slice(1);
  if (!/^[-a-z0-9]+$/.test(id)) return;
  const deal = deals.find(item => item.slug === id);
  if (!deal) { document.documentElement.classList.remove("deal-link-loading"); return; }
  const storeMismatch = store !== "all" && store !== deal.retailer;
  const categoryMismatch = categoryFilter.value && categoryFilter.value !== deal.category;
  if (storeMismatch || categoryMismatch) {
    if (storeMismatch) store = "all";
    if (categoryMismatch) categoryFilter.value = "";
    render();
  }
  const card = document.getElementById(id);
  if (!card) { document.documentElement.classList.remove("deal-link-loading"); return; }
  // Position the linked card immediately, before showing the page.
  const root = document.documentElement;
  const priorScrollBehavior = root.style.scrollBehavior;
  root.style.scrollBehavior = "auto";
  card.scrollIntoView({ behavior: "instant", block: "start" });
  card.classList.add("linked-card");
  root.classList.remove("deal-link-loading");
  root.style.scrollBehavior = priorScrollBehavior;
  setTimeout(() => card.classList.remove("linked-card"), 2500);
}

async function start() {
  const inlineData = document.querySelector("#preview-deals");
  try {
    if (inlineData) {
      deals = JSON.parse(inlineData.textContent);
    } else {
      const response = await fetch("deals.json?v=" + Date.now(), { cache: "no-store" });
      if (!response.ok) throw new Error("Deal data could not be downloaded");
      deals = await response.json();
    }

  } catch {
    count.textContent = "Deals couldn’t load. Refresh to try again.";
    document.documentElement.classList.remove("deal-link-loading");
    return;
  }
  render();
  showLinkedDeal();
  document.documentElement.classList.remove("deal-link-loading");
}

function applyFilters() {
  if (location.hash && !["#deals", "#"].includes(location.hash)) {
    const url = new URL(location.href); url.searchParams.delete("deal"); url.hash = "deals"; history.replaceState(null, "", url);
  }
  render();
}

for (const category of categories) {
  categoryFilter.add(new Option(category, category));
}
categoryFilter.addEventListener("change", applyFilters);
searchInput.addEventListener("input", () => {
  searchTerm = normalizeSearchText(searchInput.value);
  applyFilters();
});
buttons.forEach(button => button.addEventListener("click", () => {
  store = button.dataset.store;
  applyFilters();
}));

// Keep linked cards clear of the sticky controls when they wrap.
new ResizeObserver(() => {
  document.documentElement.style.setProperty("--toolbar-height", toolbar.offsetHeight + "px");
}).observe(toolbar);
window.addEventListener("hashchange", showLinkedDeal);
start();
