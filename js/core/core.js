
/* AI HUB core utilities
   Stage 2 — Batch 1
   Safe DOM helpers, URL validation, events and lifecycle cleanup.
*/

export const SITE_ROOT = new URL("../../", import.meta.url);
export const SITE_ROOT_HREF = SITE_ROOT.href;

export function setQuiet(callback) {
  const original = console.warn;
  console.warn = () => {};
  try {
    return callback();
  } finally {
    console.warn = original;
  }
}

export function warn(message, error) {
  try {
    console.warn(`[AI HUB] ${message}`, error || "");
  } catch {
    // Logging must never break the application.
  }
}

function isPlainObject(value) {
  return value !== null &&
    typeof value === "object" &&
    (Object.getPrototypeOf(value) === Object.prototype ||
      Object.getPrototypeOf(value) === null);
}

export function describeError(error) {
  if (error instanceof Error) return error.message.slice(0, 200);
  return String(error ?? "Unknown error").slice(0, 200);
}

export function resolveFromRoot(path) {
  try {
    if (typeof path !== "string" || !path || path.length > 500) {
      warn("Invalid internal path.");
      return null;
    }

    if (
      path.startsWith("/") ||
      path.includes("\\") ||
      path.includes("%") ||
      path.includes(":") ||
      path.includes("?") ||
      path.includes("#") ||
      /[\u0000-\u001f\u007f]/.test(path)
    ) {
      warn("Rejected unsafe internal path.");
      return null;
    }

    const segments = path.split("/");
    if (
      !["assets", "data"].includes(segments[0]) ||
      segments.some(segment =>
        !segment ||
        segment === "." ||
        segment === ".." ||
        !/^[a-z0-9._-]+$/.test(segment)
      )
    ) {
      warn("Rejected internal path outside allow-list.");
      return null;
    }

    const resolved = new URL(path, SITE_ROOT);
    if (
      resolved.origin !== SITE_ROOT.origin ||
      !resolved.pathname.startsWith(SITE_ROOT.pathname)
    ) {
      warn("Internal path escaped site root.");
      return null;
    }

    return resolved.href;
  } catch (error) {
    warn("Could not resolve internal path.", error);
    return null;
  }
}

export function safeHttpsUrl(value) {
  try {
    if (
      typeof value !== "string" ||
      !value ||
      value.length > 2048 ||
      /\s|\\|[\u0000-\u001f\u007f]/.test(value)
    ) return null;

    const url = new URL(value);
    if (
      url.protocol !== "https:" ||
      !url.hostname ||
      url.username ||
      url.password
    ) return null;

    return url.href;
  } catch {
    return null;
  }
}

const ALLOWED_TAGS = new Set([
  "a", "article", "aside", "button", "div", "figure",
  "figcaption", "h1", "h2", "h3", "h4", "img",
  "input", "label", "li", "nav", "ol", "p",
  "section", "small", "span", "strong", "svg",
  "path", "ul", "time"
]);

const ALLOWED_ATTRS = new Set([
  "alt", "aria-label", "aria-hidden", "aria-expanded",
  "aria-pressed", "aria-describedby", "class", "disabled",
  "checked", "required", "hidden", "href", "src",
  "id", "name", "role", "target", "rel", "type",
  "value", "placeholder", "title", "viewBox", "width",
  "height", "fill", "stroke", "stroke-width",
  "stroke-linecap", "stroke-linejoin", "d",
  "datetime", "for", "tabindex", "maxlength",
  "autocomplete", "spellcheck"
]);

function appendChild(parent, child) {
  if (child === null || child === undefined || child === false) return;

  if (Array.isArray(child)) {
    child.forEach(item => appendChild(parent, item));
    return;
  }

  if (child instanceof Node) {
    parent.appendChild(child);
    return;
  }

  parent.appendChild(document.createTextNode(String(child)));
}

export function h(tag, attrs, ...children) {
  try {
    if (
      typeof tag !== "string" ||
      !ALLOWED_TAGS.has(tag.toLowerCase())
    ) {
      warn("Rejected unsupported HTML tag.");
      return null;
    }

    if (!isPlainObject(attrs)) {
      children.unshift(attrs);
      attrs = {};
    }

    const element = document.createElement(tag);

    for (const [key, value] of Object.entries(attrs)) {
      if (
        !ALLOWED_ATTRS.has(key) &&
        !key.startsWith("data-")
      ) continue;

      if (key.toLowerCase().startsWith("on") || key === "style") {
        continue;
      }

      if (value === null || value === undefined) continue;

      if (["disabled", "checked", "required", "hidden"].includes(key)) {
        if (value === true) element.setAttribute(key, "");
        continue;
      }

      if (
        key.startsWith("aria-") ||
        key.startsWith("data-") ||
        key === "spellcheck"
      ) {
        element.setAttribute(key, String(value));
        continue;
      }

      if (key === "href" || key === "src") {
        const safe = safeHttpsUrl(value);
        if (safe) element.setAttribute(key, safe);
        continue;
      }

      if (key === "target" && value === "_blank") {
        element.setAttribute("target", "_blank");
        element.setAttribute("rel", "noopener noreferrer");
        continue;
      }

      if (key === "rel" && attrs.target === "_blank") continue;

      if (typeof value === "string" || typeof value === "number") {
        element.setAttribute(key, String(value));
      }
    }

    children.forEach(child => appendChild(element, child));
    return element;
  } catch (error) {
    warn("Could not create DOM element.", error);
    return null;
  }
}

export function createIcon(name, options = {}) {
  try {
    const paths = {
      search: "M11 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM14 14l6 6",
      close: "M18 6 6 18M6 6l12 12",
      heart: "M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"
    };

    if (!paths[name]) return null;

    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");

    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", paths[name]);
    svg.appendChild(path);

    if (options.className) svg.setAttribute("class", String(options.className));
    return svg;
  } catch (error) {
    warn("Could not create icon.", error);
    return null;
  }
}

export function emit(target, name, detail = {}) {
  try {
    if (
      !(target instanceof EventTarget) ||
      typeof name !== "string" ||
      !/^aihub:[a-z0-9-]+$/.test(name)
    ) return false;

    return target.dispatchEvent(new CustomEvent(name, {
      bubbles: true,
      detail: isPlainObject(detail) ? detail : {}
    }));
  } catch (error) {
    warn("Could not dispatch event.", error);
    return false;
  }
}

export function debounce(callback, delay = 200) {
  if (typeof callback !== "function") {
    return { cancel() {}, flush() {}, pending() { return false; } };
  }

  let timer = null;
  let latestArgs = [];

  const run = () => {
    timer = null;
    callback(...latestArgs);
  };

  const debounced = (...args) => {
    latestArgs = args;
    clearTimeout(timer);
    timer = setTimeout(run, Math.max(0, Number(delay) || 0));
  };

  debounced.cancel = () => {
    clearTimeout(timer);
    timer = null;
    latestArgs = [];
  };

  debounced.flush = () => {
    if (timer !== null) {
      clearTimeout(timer);
      run();
    }
  };

  debounced.pending = () => timer !== null;

  return debounced;
}

export function uid(prefix = "aihub") {
  const safePrefix = String(prefix)
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "")
    .slice(0, 30) || "aihub";

  const random = globalThis.crypto?.randomUUID?.()
    ?.replace(/-/g, "") ||
    `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;

  return `${safePrefix}-${random}`;
}

export function createScope() {
  let destroyed = false;
  let controller = null;
  const cleanups = [];

  try {
    if (typeof AbortController === "function") {
      controller = new AbortController();
    }
  } catch {
    controller = null;
  }

  function listen(target, type, handler, options = {}) {
    if (
      destroyed ||
      !target ||
      typeof target.addEventListener !== "function" ||
      typeof handler !== "function"
    ) return false;

    let registeredWithSignal = false;

    if (controller) {
      try {
        target.addEventListener(type, handler, {
          ...options,
          signal: controller.signal
        });
        registeredWithSignal = true;
      } catch {
        // Retry without signal for older or unusual implementations.
      }
    }

    if (!registeredWithSignal) {
      try {
        target.addEventListener(type, handler, options);
      } catch (error) {
        warn("Could not register event listener.", error);
        return false;
      }
    }

    cleanups.push(() => {
      try {
        target.removeEventListener(type, handler, options);
      } catch {
        // Cleanup must continue.
      }
    });

    return true;
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true;

    try {
      controller?.abort();
    } catch {
      // Manual cleanup below remains authoritative.
    }

    cleanups.splice(0).forEach(cleanup => {
      try {
        cleanup();
      } catch {
        // Continue cleaning remaining listeners.
      }
    });
  }

  return {
    listen,
    destroy,
    get destroyed() {
      return destroyed;
    }
  };
      }
          
