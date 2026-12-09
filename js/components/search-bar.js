/* AI HUB — Search Bar
   Stage 2 — Batch 2
   Accessible search input with debounce and IME support.
*/

import {
  h,
  createIcon,
  emit,
  debounce,
  createScope,
  uid,
  warn
} from "../core/core.js";

const DEFAULT_DELAY = 200;
const DEFAULT_MAX_LENGTH = 100;

function cleanText(value, maxLength) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLength);
}

function normalizeQuery(value) {
  return value.trim().replace(/\s+/g, " ");
}

export function createSearchBar({
  label = "Search AI tools",
  placeholder = "Search tools...",
  value = "",
  delay = DEFAULT_DELAY,
  maxLength = DEFAULT_MAX_LENGTH
} = {}) {
  let scope;

  try {
    const safeLabel = cleanText(label, 100) || "Search";
    const safePlaceholder = cleanText(placeholder, 120);
    const safeDelay = Number.isFinite(delay)
      ? Math.max(0, Math.min(2000, delay))
      : DEFAULT_DELAY;
    const safeMaxLength = Number.isInteger(maxLength)
      ? Math.max(1, Math.min(200, maxLength))
      : DEFAULT_MAX_LENGTH;

    const initialValue = typeof value === "string"
      ? value.slice(0, safeMaxLength)
      : "";

    let lastEmittedQuery = normalizeQuery(initialValue);
    let isComposing = false;
    let destroyed = false;

    const root = h("div", {
      class: "ah-search-bar",
      "data-search-bar": ""
    });

    const labelId = uid("ah-search-label");
    const inputId = uid("ah-search-input");

    const fieldLabel = h("label", {
      class: "ah-sr-only",
      id: labelId,
      for: inputId
    }, safeLabel);

    const field = h("div", {
      class: "ah-search-bar__field"
    });

    const searchIcon = createIcon("search");

    const input = h("input", {
      class: "ah-search-bar__input",
      id: inputId,
      type: "search",
      name: "aihub-search",
      placeholder: safePlaceholder,
      value: initialValue,
      maxlength: String(safeMaxLength),
      autocomplete: "off",
      spellcheck: "false",
      "aria-label": safeLabel
    });

    const clearButton = h("button", {
      class: "ah-search-bar__clear ah-icon-button",
      type: "button",
      "aria-label": "Clear search",
      title: "Clear search",
      hidden: initialValue.length === 0
    });

    const clearIcon = createIcon("close");

    if (!root || !fieldLabel || !field || !input || !clearButton) {
      warn("Could not create Search Bar.");
      return null;
    }

    if (searchIcon) field.appendChild(searchIcon);
    if (clearIcon) clearButton.appendChild(clearIcon);

    field.append(input, clearButton);
    root.append(fieldLabel, field);

    scope = createScope();

    function updateClearButton() {
      clearButton.hidden = input.value.length === 0;
    }

    function emitSearch() {
      if (destroyed || isComposing) return;

      const query = normalizeQuery(input.value);

      if (query === lastEmittedQuery) return;

      lastEmittedQuery = query;

      emit(root, "aihub:search", { query });
    }

    const scheduleSearch = debounce(emitSearch, safeDelay);

    function handleInput() {
      updateClearButton();

      if (!isComposing) scheduleSearch();
    }

    scope.listen(input, "input", handleInput);

    scope.listen(input, "compositionstart", () => {
      isComposing = true;
      scheduleSearch.cancel();
    });

    scope.listen(input, "compositionend", () => {
      isComposing = false;
      updateClearButton();
      scheduleSearch();
    });

    scope.listen(input, "keydown", event => {
      if (
        event.key !== "Enter" ||
        isComposing ||
        event.isComposing
      ) return;

      event.preventDefault();
      scheduleSearch.cancel();
      emitSearch();
    });

    scope.listen(clearButton, "click", () => {
      scheduleSearch.cancel();

      const hadValue = input.value.length > 0;

      input.value = "";
      updateClearButton();

      if (hadValue) emitSearch();

      input.focus();
    });

    return {
      element: root,

      getValue() {
        return input.value;
      },

      setValue(nextValue, options = {}) {
        if (destroyed) return false;

        const next = typeof nextValue === "string"
          ? nextValue.slice(0, safeMaxLength)
          : "";

        scheduleSearch.cancel();
        input.value = next;
        updateClearButton();

        if (options?.emit === true) {
          emitSearch();
        } else {
          lastEmittedQuery = normalizeQuery(next);
        }

        return true;
      },

      clear() {
        if (destroyed) return false;

        scheduleSearch.cancel();

        const hadValue = input.value.length > 0;

        input.value = "";
        updateClearButton();

        if (hadValue) emitSearch();

        return true;
      },

      focus() {
        if (destroyed) return false;

        input.focus();
        return true;
      },

      destroy() {
        if (destroyed) return;

        destroyed = true;
        scheduleSearch.cancel();
        scope.destroy();
        root.remove();
      }
    };
  } catch (error) {
    if (scope) scope.destroy();

    warn("Could not create Search Bar.", error);
    return null;
  }
       }
