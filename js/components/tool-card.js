
/* AI HUB — Tool Card
   Stage 2 — Batch 2
   Accessible tool card with safe links and favorite state.
*/

import {
  h,
  createIcon,
  emit,
  safeHttpsUrl,
  resolveFromRoot,
  createScope,
  warn
} from "../core/core.js";

const cardScopes = new WeakMap();

function isRecord(value) {
  return value !== null &&
    typeof value === "object" &&
    !Array.isArray(value);
}

function cleanText(value, maxLength = 500) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLength);
}

function getInitials(name) {
  const words = name.trim().split(/\s+/).filter(Boolean);

  if (words.length > 1) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }

  return (words[0] || "AI").slice(0, 2).toUpperCase();
}

function normalizePricing(value) {
  if (typeof value === "string") {
    const text = cleanText(value, 40);
    return text || "Pricing unknown";
  }

  if (isRecord(value) && typeof value.label === "string") {
    return cleanText(value.label, 40) || "Pricing unknown";
  }

  return "Pricing unknown";
}

function resolveLogo(value) {
  if (typeof value !== "string" || !value.trim()) return null;

  const path = value.trim();

  if (path.startsWith("https://")) {
    return safeHttpsUrl(path);
  }

  return resolveFromRoot(path);
}

function createText(tag, className, value) {
  return h(tag, { class: className }, value);
}

export function createToolCard(tool, options = {}) {
  try {
    if (!isRecord(tool)) {
      warn("Tool Card requires a valid tool object.");
      return null;
    }

    const id = cleanText(tool.id, 100);
    const name = cleanText(tool.name, 100);
    const description = cleanText(tool.description, 500);
    const category = cleanText(tool.category, 60) || "Uncategorized";
    const officialUrl = safeHttpsUrl(tool.officialUrl);

    if (!id || !name || !officialUrl) {
      warn("Tool Card requires an ID, name and valid HTTPS official URL.");
      return null;
    }

    const pricing = normalizePricing(tool.pricing);
    const logoUrl = resolveLogo(tool.logo);
    const isFavorite = typeof options.isFavorite === "boolean"
      ? options.isFavorite
      : tool.isFavorite === true;

    const card = h("article", {
      class: "ah-tool-card",
      "data-tool-card": "",
      "data-tool-id": id,
      "data-favorite": String(isFavorite),
      "data-tool-name": name
    });

    if (!card) return null;

    const scope = createScope();
    cardScopes.set(card, scope);

    const header = h("div", { class: "ah-tool-card__header" });
    const identity = h("div", { class: "ah-tool-card__identity" });
    const logoBox = h("div", { class: "ah-tool-card__logo" });

    const fallback = createText(
      "span",
      "ah-tool-card__initials",
      getInitials(name)
    );

    logoBox.appendChild(fallback);

    if (logoUrl) {
      const logo = h("img", {
        class: "ah-tool-card__logo-image",
        src: logoUrl,
        alt: `${name} logo`,
        "data-role": "logo"
      });

      if (logo) {
        logo.loading = "lazy";
        logo.decoding = "async";
        fallback.hidden = true;
        logoBox.appendChild(logo);

        scope.listen(logo, "error", () => {
          logo.hidden = true;
          fallback.hidden = false;
        }, { once: true });
      }
    }

    const title = createText("h3", "ah-tool-card__name", name);

    identity.append(logoBox, title);

    const favoriteButton = h("button", {
      class: "ah-tool-card__favorite ah-icon-button",
      type: "button",
      "data-role": "favorite",
      "aria-label": isFavorite
        ? `Remove ${name} from favorites`
        : `Add ${name} to favorites`,
      "aria-pressed": String(isFavorite),
      title: isFavorite
        ? "Remove from favorites"
        : "Add to favorites"
    });

    if (!favoriteButton) {
      scope.destroy();
      return null;
    }

    const heartIcon = createIcon("heart");
    if (heartIcon) favoriteButton.appendChild(heartIcon);

    const favoriteText = h("span", {
      class: "ah-sr-only",
      "data-role": "favorite-label"
    }, isFavorite ? "Remove from favorites" : "Add to favorites");

    if (favoriteText) favoriteButton.appendChild(favoriteText);

    header.append(identity, favoriteButton);

    const descriptionText = createText(
      "p",
      "ah-tool-card__description",
      description || "No description available."
    );

    const metadata = h("div", {
      class: "ah-tool-card__metadata"
    });

    const categoryBadge = createText(
      "span",
      "ah-tool-card__category ah-chip",
      category
    );

    const pricingBadge = createText(
      "span",
      "ah-tool-card__pricing ah-badge",
      pricing
    );

    metadata.append(categoryBadge, pricingBadge);

    const footer = h("div", { class: "ah-tool-card__footer" });

    const officialLink = h("a", {
      class: "ah-tool-card__link",
      href: officialUrl,
      target: "_blank",
      rel: "noopener noreferrer"
    }, "Visit official website");

    const newTabNote = createText(
      "span",
      "ah-sr-only",
      " (opens in a new tab)"
    );

    if (officialLink && newTabNote) {
      officialLink.appendChild(newTabNote);
    }

    let hostname = "";

    try {
      hostname = new URL(officialUrl).hostname;
    } catch {
      hostname = "Official website";
    }

    const hostText = createText(
      "small",
      "ah-tool-card__hostname",
      hostname
    );

    footer.append(officialLink, hostText);

    card.append(header, descriptionText, metadata, footer);

    scope.listen(favoriteButton, "click", () => {
      const nextState = favoriteButton.getAttribute("aria-pressed") !== "true";

      if (!setCardFavorite(card, nextState)) return;

      emit(card, "aihub:favorite-toggle", {
        toolId: id,
        isFavorite: nextState
      });
    });

    return card;
  } catch (error) {
    warn("Could not create Tool Card.", error);
    return null;
  }
}

export function setCardFavorite(cardEl, isFavorite) {
  try {
    if (
      !(cardEl instanceof Element) ||
      !cardEl.matches("[data-tool-card]") ||
      typeof isFavorite !== "boolean"
    ) {
      return false;
    }

    const button = cardEl.querySelector('[data-role="favorite"]');
    const label = cardEl.querySelector('[data-role="favorite-label"]');

    if (!button) return false;

    const name = cardEl.getAttribute("data-tool-name") || "tool";
    const labelText = isFavorite
      ? `Remove ${name} from favorites`
      : `Add ${name} to favorites`;

    button.setAttribute("aria-pressed", String(isFavorite));
    button.setAttribute("aria-label", labelText);
    button.setAttribute(
      "title",
      isFavorite ? "Remove from favorites" : "Add to favorites"
    );

    if (label) {
      label.textContent = labelText;
    }

    button.dataset.favorite = String(isFavorite);
    cardEl.dataset.favorite = String(isFavorite);

    return true;
  } catch (error) {
    warn("Could not update Tool Card favorite state.", error);
    return false;
  }
    }
    
