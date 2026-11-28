/* Live skincare product examples from Open Beauty Facts. */
const API = "https://world.openbeautyfacts.org/cgi/search.pl";
const CACHE_KEY = "facet-product-cache-v1";
const CACHE_TTL = 24 * 60 * 60 * 1000;
const REQUEST_TIMEOUT = 8000;
const FIELDS = "product_name,brands,image_front_small_url,image_front_url,code";
const STOP_WORDS = new Set(["and", "for", "the", "with", "your", "skin", "face", "step", "optional", "spf", "30", "50", "2%", "10%"]);
const memory = new Map();
const pending = new Map();

const QUERY_RULES = [
  [/spf|sun ?screen|mineral spf/i, "sunscreen spf 50"],
  [/salicylic/i, "salicylic acid serum"],
  [/niacinamide/i, "niacinamide serum"],
  [/vitamin c/i, "vitamin c serum"],
  [/retinoid|retinol/i, "retinol serum"],
  [/azelaic/i, "azelaic acid serum"],
  [/hyaluronic|hydrating serum/i, "hyaluronic acid serum"],
  [/barrier serum/i, "barrier repair serum"],
  [/barrier cream/i, "barrier repair cream"],
  [/ceramide|rich moistur/i, "ceramide moisturizer"],
  [/face oil/i, "rosehip face oil"],
  [/double cleanse/i, "cleansing balm"],
  [/fragrance-free moistur/i, "face moisturiser sensitive"],
  [/gel moistur|light moistur|moistur/i, "light moisturizer"],
  [/cream cleanse|gel cleanse|gentle cleanse|fragrance-free cleanse|cleanse/i, "gentle cleanser"],
];

function esc(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function decodeEntities(value) {
  return String(value || "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function cleanStep(step) {
  return String(step || "").replace(/\(.*?\)/g, " ").replace(/\s+/g, " ").trim();
}

export function productQueryForStep(step) {
  const text = cleanStep(step);
  for (const [pattern, query] of QUERY_RULES) {
    if (pattern.test(text)) return query;
  }
  return text.split(/\s+/).slice(0, 3).join(" ").toLowerCase();
}

function bottlePlaceholder() {
  return (
    '<svg viewBox="0 0 64 84" aria-hidden="true" focusable="false">' +
      '<rect x="18" y="2" width="28" height="14" rx="5" fill="#c98a5b"/>' +
      '<rect x="8" y="18" width="48" height="62" rx="12" fill="#9c5438"/>' +
      '<rect x="15" y="37" width="34" height="4" rx="2" fill="#ffe3c9" opacity=".63"/>' +
      '<rect x="15" y="46" width="23" height="3" rx="2" fill="#ffe3c9" opacity=".34"/>' +
    '</svg>'
  );
}

export function skinShelfHTML(skinKey, skin, phase) {
  const steps = (skin && skin[phase] || []).slice(0, 4);
  const label = (skin && skin.label) || "Skin";
  const zone = skinKey === "oily" || skinKey === "combination"
    ? "T-zone focus"
    : skinKey === "dry" || skinKey === "sensitive"
      ? "Barrier focus"
      : "Balanced focus";
  const cards = steps.map((step, index) => {
    const display = cleanStep(step.step) || "Skincare step";
    const query = productQueryForStep(step.step);
    return (
      '<article class="skin-product" data-product-query="' + esc(query) + '">' +
        '<div class="skin-product-media">' +
          '<span class="skin-product-shimmer" aria-hidden="true"></span>' +
          '<span class="skin-product-fallback" aria-hidden="true">' + bottlePlaceholder() + '</span>' +
          '<a class="skin-product-link" href="https://world.openbeautyfacts.org/" target="_blank" rel="noopener noreferrer" aria-label="Open this product on Open Beauty Facts" hidden>↗</a>' +
        '</div>' +
        '<div class="skin-product-copy">' +
          '<span class="skin-product-step">Step 0' + (index + 1) + '</span>' +
          '<b>' + esc(display) + '</b>' +
          '<small class="skin-product-name">Finding a live product…</small>' +
        '</div>' +
      '</article>'
    );
  }).join("");

  return (
    '<div class="skin-shelf" data-skin-phase="' + esc(phase) + '">' +
      '<div class="skin-shelf-head">' +
        '<span>FACET / ' + esc(phase.toUpperCase()) + ' SHELF</span>' +
        '<a class="skin-shelf-live" href="https://world.openbeautyfacts.org/" target="_blank" rel="noopener noreferrer"><i></i>Live images · Open Beauty Facts</a>' +
      '</div>' +
      '<div class="skin-products" data-count="' + steps.length + '">' + cards + '</div>' +
      '<div class="skin-shelf-foot"><span>' + esc(label) + ' skin · ' + esc(phase.toUpperCase()) + '</span><span>' + zone + '</span></div>' +
    '</div>'
  );
}

function readCache(query) {
  try {
    const all = JSON.parse(localStorage.getItem(CACHE_KEY) || "{}") || {};
    const entry = all[query];
    if (entry && entry.product && Date.now() - entry.at < CACHE_TTL) return entry.product;
  } catch (error) {
    /* Storage can be private or full; live fetching still works. */
  }
  return null;
}

function writeCache(query, product) {
  try {
    const all = JSON.parse(localStorage.getItem(CACHE_KEY) || "{}") || {};
    all[query] = { at: Date.now(), product: product };
    localStorage.setItem(CACHE_KEY, JSON.stringify(all));
  } catch (error) {
    /* Ignore quota/private-mode failures. */
  }
}

function chooseProduct(products, query) {
  const candidates = (products || []).filter((product) => product && (product.image_front_url || product.image_front_small_url));
  if (!candidates.length) return null;
  const normalize = (value) => value.toLowerCase().replace(/moisturis/g, "moisturiz");
  const tokens = normalize(query).split(/[^a-z0-9]+/).filter((token) => token.length > 2 && !STOP_WORDS.has(token));
  const ranked = candidates.map((product, index) => {
    const text = normalize((product.product_name || "") + " " + (product.brands || ""));
    let score = 0;
    tokens.forEach((token) => { if (text.includes(token)) score += 4; });
    if (/face|facial|skin/.test(text)) score += 1;
    return { product, score, index };
  });
  ranked.sort((a, b) => b.score - a.score || a.index - b.index);
  const best = ranked[0].product;
  return {
    name: decodeEntities(best.product_name) || "Skincare product",
    brand: decodeEntities(best.brands),
    image: best.image_front_url || best.image_front_small_url,
    url: "https://world.openbeautyfacts.org/product/" + encodeURIComponent(best.code || ""),
  };
}

async function requestProduct(query) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);
  try {
    const url = API + "?search_terms=" + encodeURIComponent(query) +
      "&search_simple=1&action=process&json=1&page_size=8&fields=" + encodeURIComponent(FIELDS);
    const response = await fetch(url, {
      cache: "no-store",
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
    if (!response.ok) throw new Error("Product lookup failed");
    const data = await response.json();
    const product = chooseProduct(data.products, query);
    if (product) writeCache(query, product);
    return product || readCache(query);
  } catch (error) {
    return readCache(query);
  } finally {
    clearTimeout(timer);
  }
}

function getProduct(query) {
  if (memory.has(query)) return Promise.resolve(memory.get(query));
  if (pending.has(query)) return pending.get(query);
  const promise = requestProduct(query).then((product) => {
    memory.set(query, product);
    pending.delete(query);
    return product;
  });
  pending.set(query, promise);
  return promise;
}

async function hydrateCard(card) {
  if (card.dataset.loading === "1" || card.dataset.hydrated === "1") return;
  const query = card.dataset.productQuery;
  if (!query) return;
  card.dataset.loading = "1";
  const product = await getProduct(query);
  card.dataset.loading = "0";
  card.dataset.hydrated = "1";
  const media = card.querySelector(".skin-product-media");
  const name = card.querySelector(".skin-product-name");
  const link = card.querySelector(".skin-product-link");
  if (!product || !product.image) {
    card.classList.add("is-missing");
    if (name) name.textContent = "No live photo found";
    return;
  }
  const image = new Image();
  image.alt = "Product photo: " + [product.brand, product.name].filter(Boolean).join(" ");
  image.loading = "lazy";
  image.decoding = "async";
  image.referrerPolicy = "no-referrer";
  image.addEventListener("load", () => card.classList.add("is-loaded"));
  image.addEventListener("error", () => {
    image.remove();
    card.classList.add("is-missing");
    if (name) name.textContent = "Photo unavailable";
  });
  image.src = product.image;
  if (media) media.prepend(image);
  if (name) name.textContent = [product.brand, product.name].filter(Boolean).join(" · ");
  if (link && product.url) {
    link.href = product.url;
    link.hidden = false;
  }
}

export async function hydrateSkinShelves(root = document) {
  const cards = Array.from(root.querySelectorAll ? root.querySelectorAll(".skin-product[data-product-query]") : []);
  await Promise.all(cards.map(hydrateCard));
}
