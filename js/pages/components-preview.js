
/* AI HUB Component Preview
   Stage 2 — Batch 1
   Self-tests for core utilities.
*/

import {
  SITE_ROOT_HREF,
  setQuiet,
  resolveFromRoot,
  safeHttpsUrl,
  h,
  createIcon,
  emit,
  debounce,
  uid,
  createScope,
  describeError
} from "../core/core.js";

const status = document.querySelector("#test-status");
const results = document.querySelector("#test-results");

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function test(name, callback) {
  try {
    callback();
    return { name, pass: true };
  } catch (error) {
    return {
      name,
      pass: false,
      error: describeError(error)
    };
  }
}

function addRow(result) {
  const row = document.createElement("div");
  row.className = result.pass ? "test-row test-pass" : "test-row test-fail";

  const title = document.createElement("strong");
  title.textContent = result.pass ? "PASS" : "FAIL";

  const name = document.createElement("span");
  name.textContent = ` ${result.name}`;

  row.append(title, name);

  if (!result.pass) {
    const detail = document.createElement("small");
    detail.textContent = result.error;
    row.appendChild(detail);
  }

  results.appendChild(row);
}

function runSyncTests() {
  const output = [];

  output.push(test("Site root is available", () => {
    assert(
      typeof SITE_ROOT_HREF === "string" &&
      SITE_ROOT_HREF.startsWith("https://"),
      "Site root must be an HTTPS URL."
    );
  }));

  output.push(test("Internal path accepts allowed directory", () => {
    const result = resolveFromRoot("assets/example.png");
    assert(result !== null, "Expected valid internal path.");
  }));

  output.push(test("Internal path rejects traversal", () => {
    assert(resolveFromRoot("assets/../index.html") === null,
      "Traversal path should be rejected.");
  }));

  output.push(test("Internal path rejects unsupported directory", () => {
    assert(resolveFromRoot("js/core/core.js") === null,
      "Unsupported directory should be rejected.");
  }));

  output.push(test("Internal path rejects encoded path", () => {
    assert(resolveFromRoot("assets/%2e%2e/index.html") === null,
      "Encoded path should be rejected.");
  }));

  output.push(test("HTTPS URL accepts secure URL", () => {
    assert(
      safeHttpsUrl("https://example.com/path") !== null,
      "Valid HTTPS URL should be accepted."
    );
  }));

  output.push(test("HTTPS URL rejects HTTP", () => {
    assert(safeHttpsUrl("http://example.com") === null,
      "HTTP URL should be rejected.");
  }));

  output.push(test("HTTPS URL rejects credentials", () => {
    assert(safeHttpsUrl("https://user:pass@example.com") === null,
      "Credentials should be rejected.");
  }));

  output.push(test("DOM builder creates safe text", () => {
    const element = h("p", {}, "<script>alert(1)</script>");
    assert(element instanceof HTMLElement, "Expected HTML element.");
    assert(element.textContent === "<script>alert(1)</script>",
      "Content must remain text, not HTML.");
    assert(element.querySelector("script") === null,
      "No script element should be created.");
  }));

  output.push(test("DOM builder rejects unsupported tags", () => {
    assert(h("script", {}) === null, "Script tag should be rejected.");
  }));

  output.push(test("DOM builder rejects inline handlers", () => {
    const element = h("button", {
      onclick: "alert(1)",
      class: "test-button"
    }, "Test");

    assert(element !== null, "Button should be created.");
    assert(!element.hasAttribute("onclick"),
      "Inline handler must not be added.");
  }));

  output.push(test("DOM builder handles boolean attributes", () => {
    const element = h("button", {
      disabled: true,
      hidden: false
    }, "Test");

    assert(element.hasAttribute("disabled"),
      "True boolean attribute should be present.");
    assert(!element.hasAttribute("hidden"),
      "False boolean attribute should be omitted.");
  }));

  output.push(test("DOM builder serializes ARIA and data booleans", () => {
    const element = h("div", {
      "aria-expanded": false,
      "data-active": true
    });

    assert(element.getAttribute("aria-expanded") === "false",
      "ARIA false must be serialized.");
    assert(element.getAttribute("data-active") === "true",
      "Data true must be serialized.");
  }));

  output.push(test("DOM builder protects external links", () => {
    const element = h("a", {
      href: "https://example.com",
      target: "_blank"
    }, "Open");

    assert(element.getAttribute("rel") === "noopener noreferrer",
      "External new-tab link must be protected.");
  }));

  output.push(test("Icon builder creates SVG", () => {
    const icon = createIcon("search");
    assert(icon instanceof SVGElement, "Expected SVG element.");
    assert(icon.getAttribute("aria-hidden") === "true",
      "Icon should be hidden from assistive technology.");
  }));

  output.push(test("Icon builder rejects unknown icon", () => {
    assert(createIcon("unknown-icon") === null,
      "Unknown icon should return null.");
  }));

  output.push(test("Event helper emits bubbling custom event", () => {
    const parent = document.createElement("div");
    const child = document.createElement("button");
    parent.appendChild(child);

    let received = false;

    parent.addEventListener("aihub:test", event => {
      received = event.detail.value === 42;
    });

    const dispatched = emit(child, "aihub:test", { value: 42 });

    assert(dispatched, "Event should dispatch.");
    assert(received, "Parent should receive bubbling event.");
  }));

  output.push(test("Event helper rejects invalid event names", () => {
    assert(emit(document, "click") === false,
      "Non-prefixed event should be rejected.");
  }));

  output.push(test("UID generates unique identifiers", () => {
    const first = uid("preview");
    const second = uid("preview");

    assert(first !== second, "IDs should be unique.");
    assert(first.startsWith("preview-"), "Prefix should be preserved.");
  }));

  return output;
}

async function runAsyncTests() {
  const output = [];

  output.push(await testAsync("Debounce runs latest call", async () => {
    let value = 0;
    const fn = debounce(number => {
      value = number;
    }, 30);

    fn(1);
    fn(2);
    fn(3);

    await wait(60);
    assert(value === 3, "Only latest call should run.");
  }));

  output.push(await testAsync("Debounce cancel works", async () => {
    let called = false;
    const fn = debounce(() => {
      called = true;
    }, 30);

    fn();
    fn.cancel();

    await wait(60);
    assert(!called, "Cancelled callback must not run.");
  }));

  output.push(await testAsync("Debounce flush works", async () => {
    let value = 0;
    const fn = debounce(() => {
      value = 1;
    }, 1000);

    fn();
    fn.flush();

    assert(value === 1, "Flush should run immediately.");
    assert(!fn.pending(), "No timer should remain.");
  }));

  output.push(test("Scope removes event listeners", () => {
    const scope = createScope();
    const element = document.createElement("button");
    let calls = 0;

    scope.listen(element, "click", () => calls++);
    element.click();

    assert(calls === 1, "Listener should run before destroy.");

    scope.destroy();
    element.click();

    assert(calls === 1, "Listener should be removed.");
  }));

  output.push(test("Scope destroy is idempotent", () => {
    const scope = createScope();

    scope.destroy();
    scope.destroy();

    assert(scope.destroyed === true,
      "Scope should remain destroyed.");
  }));

  output.push(test("Scope ignores listeners after destroy", () => {
    const scope = createScope();
    const element = document.createElement("button");
    let calls = 0;

    scope.destroy();
    const registered = scope.listen(element, "click", () => calls++);

    element.click();

    assert(registered === false,
      "Registration after destroy should fail.");
    assert(calls === 0, "Callback must not run.");
  }));

  output.push(test("Scope supports document and window listeners", () => {
    const scope = createScope();
    let calls = 0;

    scope.listen(document, "aihub-preview-test", () => calls++);
    document.dispatchEvent(new Event("aihub-preview-test"));

    assert(calls === 1, "Document listener should run.");

    scope.destroy();
    document.dispatchEvent(new Event("aihub-preview-test"));

    assert(calls === 1, "Document listener should be removed.");
  }));

  return output;
}

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function testAsync(name, callback) {
  try {
    await callback();
    return { name, pass: true };
  } catch (error) {
    return {
      name,
      pass: false,
      error: describeError(error)
    };
  }
}

async function run() {
  if (!status || !results) {
    console.error("[AI HUB] Preview test containers are missing.");
    return;
  }

  status.textContent = "Running component tests...";
  status.dataset.state = "loading";
  results.replaceChildren();

  try {
    const syncResults = setQuiet(runSyncTests);
    const asyncResults = await runAsyncTests();
    const allResults = [...syncResults, ...asyncResults];

    allResults.forEach(addRow);

    const passed = allResults.filter(result => result.pass).length;
    const failed = allResults.length - passed;

    status.textContent = failed === 0
      ? `Components loaded — ${passed}/${allResults.length} tests passed.`
      : `Tests completed — ${passed} passed, ${failed} failed.`;

    status.dataset.state = failed === 0 ? "success" : "error";
  } catch (error) {
    status.textContent = `Preview error: ${describeError(error)}`;
    status.dataset.state = "error";
    console.error("[AI HUB] Preview failed.", error);
  }
}

run().catch(error => {
  if (status) {
    status.textContent = `Fatal preview error: ${describeError(error)}`;
    status.dataset.state = "error";
  }
  console.error("[AI HUB] Fatal preview error.", error);
});
           
