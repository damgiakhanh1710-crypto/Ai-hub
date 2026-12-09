/* AI HUB — Batch 2 Component Tests */

import {
  createToolCard,
  setCardFavorite
} from "../components/tool-card.js";

import {
  createSearchBar
} from "../components/search-bar.js";

import { setQuiet } from "../core/core.js";

const panel = document.createElement("section");
panel.className = "preview-panel";

const heading = document.createElement("h2");
heading.textContent = "Batch 2 — Component Tests";

const status = document.createElement("p");
status.setAttribute("role", "status");
status.setAttribute("aria-live", "polite");
status.textContent = "Running Batch 2 tests...";

const results = document.createElement("div");
results.id = "batch2-test-results";

panel.append(heading, status, results);

document.querySelector(".preview-shell")?.append(panel);

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function addResult(name, error = null) {
  const row = document.createElement("div");
  row.className = error ? "test-row test-fail" : "test-row test-pass";

  const label = document.createElement("strong");
  label.textContent = error ? "FAIL" : "PASS";

  const description = document.createElement("span");
  description.textContent = ` ${name}`;

  row.append(label, description);

  if (error) {
    const detail = document.createElement("small");
    detail.textContent = error.message || String(error);
    row.append(detail);
  }

  results.append(row);
}

const tests = [];

function test(name, callback) {
  try {
    callback();
    tests.push({ name, error: null });
  } catch (error) {
    tests.push({ name, error });
  }
}

async function testAsync(name, callback) {
  try {
    await callback();
    tests.push({ name, error: null });
  } catch (error) {
    tests.push({ name, error });
  }
}

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function run() {
  const validTool = {
    id: "test-ai",
    name: "Test AI",
    description: "A test AI tool.",
    category: "Productivity",
    pricing: "Free",
    officialUrl: "https://example.com"
  };

  test("Tool Card creates valid card", () => {
    const card = createToolCard(validTool);
    assert(card instanceof HTMLElement, "Card was not created.");
    assert(card.querySelector("h3")?.textContent === "Test AI",
      "Tool name is incorrect.");
  });

  test("Tool Card rejects unsafe URL", () => {
    const card = createToolCard({
      ...validTool,
      officialUrl: "http://example.com"
    });
    assert(card === null, "Unsafe URL was accepted.");
  });

  test("Tool Card favorite state updates", () => {
    const card = createToolCard(validTool);
    assert(setCardFavorite(card, true), "Favorite update failed.");
    assert(
      card.querySelector("button")?.getAttribute("aria-pressed") === "true",
      "Favorite state is incorrect."
    );
  });

  test("Tool Card emits favorite event", () => {
    const card = createToolCard(validTool);
    let received = false;

    card.addEventListener("aihub:favorite-toggle", event => {
      received = event.detail.toolId === "test-ai" &&
        event.detail.isFavorite === true;
    });

    card.querySelector('[data-role="favorite"]').click();

    assert(received, "Favorite event was not emitted.");
  });

  test("Search Bar creates accessible input", () => {
    const search = createSearchBar();
    assert(search !== null, "Search Bar was not created.");
    assert(
      search.element.querySelector('input[type="search"]') !== null,
      "Search input is missing."
    );
    search.destroy();
  });

  test("Search Bar setValue and getValue", () => {
    const search = createSearchBar();
    search.setValue("ChatGPT");

    assert(search.getValue() === "ChatGPT", "Value mismatch.");
    search.destroy();
  });

  test("Search Bar emits on explicit setValue", () => {
    const search = createSearchBar();
    let received = "";

    search.element.addEventListener("aihub:search", event => {
      received = event.detail.query;
    });

    search.setValue("Gemini", { emit: true });

    assert(received === "Gemini", "Search event missing.");
    search.destroy();
  });

  await testAsync("Search Bar debounce emits latest query", async () => {
    const search = createSearchBar({ delay: 30 });
    let received = "";

    search.element.addEventListener("aihub:search", event => {
      received = event.detail.query;
    });

    const input = search.element.querySelector("input");
    input.value = "Chat";
    input.dispatchEvent(new Event("input", { bubbles: true }));

    input.value = "ChatGPT";
    input.dispatchEvent(new Event("input", { bubbles: true }));

    await wait(70);

    assert(received === "ChatGPT", "Latest query was not emitted.");
    search.destroy();
  });

  await testAsync("Search Bar handles Vietnamese IME composition", async () => {
    const search = createSearchBar({ delay: 30 });
    const received = [];
    const input = search.element.querySelector("input");

    search.element.addEventListener("aihub:search", event => {
      received.push(event.detail.query);
    });

    input.dispatchEvent(new Event("compositionstart"));
    input.value = "xin chào";
    input.dispatchEvent(new Event("input", { bubbles: true }));

    await wait(60);

    assert(received.length === 0, "Search emitted during composition.");

    input.dispatchEvent(new Event("compositionend"));
    await wait(60);

    assert(
      received.length === 1 && received[0] === "xin chào",
      "Composed Vietnamese query was not emitted correctly."
    );

    search.destroy();
  });

  test("Search Bar destroy is idempotent", () => {
    const search = createSearchBar();
    search.destroy();
    search.destroy();

    assert(!search.element.isConnected, "Search Bar was not removed.");
  });

  tests.forEach(result => {
    addResult(result.name, result.error);
  });

  const passed = tests.filter(result => !result.error).length;
  const failed = tests.length - passed;

  status.textContent = `Batch 2: ${passed}/${tests.length} tests passed.`;
  status.dataset.state = failed === 0 ? "success" : "error";
}

run().catch(error => {
  status.textContent = `Batch 2 test error: ${error.message}`;
  status.dataset.state = "error";
});
