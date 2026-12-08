
/* AI HUB Navbar component */
(function () {
  "use strict";

  var mount = document.querySelector("[data-navbar]");
  if (!mount) return;

  var script = document.currentScript ||
    document.querySelector('script[src$="navbar.js"]');

  if (!script) return;

  var ROOT = new URL("../../", script.src);

  var ICONS = {
    home: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    terminal: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9l3 3-3 3M13 15h4"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    book: '<path d="M4 4h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4z"/><path d="M20 4h-6a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h7z"/>'
  };

  var LINKS = [
    { key: "home", label: "Home", href: "index.html", icon: "home" },
    { key: "directory", label: "Directory", href: "pages/directory.html", icon: "grid" },
    { key: "workspace", label: "Workspace", href: "pages/workspace.html", icon: "terminal" },
    { key: "reviews", label: "Reviews", href: "pages/reviews.html", icon: "star" },
    { key: "guides", label: "Guides", href: "pages/guides.html", icon: "book" }
  ];

  function clean(path) {
    return path
      .replace(/\/index\.html$/, "/")
      .replace(/\.html$/, "")
      .replace(/\/+$/, "");
  }

  var here = clean(location.pathname);
  var forced = mount.getAttribute("data-nav-active");

  var items = LINKS.map(function (link) {
    var url = new URL(link.href, ROOT);
    var isCurrent = forced
      ? link.key === forced
      : clean(url.pathname) === here;

    return {
      label: link.label,
      icon: ICONS[link.icon],
      href: url.href,
      current: isCurrent ? ' aria-current="page"' : ""
    };
  });

  var desktopLinks = items.map(function (i) {
    return '<li><a class="nav-link" href="' + i.href + '"' +
      i.current + ">" + i.label + "</a></li>";
  }).join("");

  var tabLinks = items.map(function (i) {
    return '<li><a class="tabbar__link" href="' + i.href + '"' +
      i.current + ">" +
      '<svg class="tabbar__icon" viewBox="0 0 24 24" aria-hidden="true">' +
      i.icon + "</svg>" +
      "<span>" + i.label + "</span></a></li>";
  }).join("");

  mount.innerHTML =
    '<header class="site-header">' +
      '<div class="site-header__inner container">' +
        '<a class="brand" href="' + items[0].href + '" aria-label="AI HUB home">' +
          '<span class="brand__mark">AI</span><span>HUB</span>' +
        '</a>' +
        '<nav class="nav-desktop" aria-label="Main"><ul>' +
          desktopLinks +
        '</ul></nav>' +
      '</div>' +
    '</header>' +
    '<nav class="tabbar" aria-label="Main (mobile)"><ul>' +
      tabLinks +
    '</ul></nav>';
})();
