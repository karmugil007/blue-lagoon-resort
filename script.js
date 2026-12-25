/* =========================================================
   Blue Lagoon Beach Resort — static frontend behaviour
   - Shows one page at a time based on the URL hash (#home, #weddings, ...)
   - Experiences dropdown, mobile menu toggle
   - Gallery category filter
   - Hero "Resort Video" pause toggle
   - Enquiry forms (no backend: submit is intercepted)
   ========================================================= */

(function () {
  "use strict";

  var DEFAULT_PAGE = "home";
  var pages = Array.prototype.slice.call(document.querySelectorAll("main > section.page"));
  var navLinks = Array.prototype.slice.call(document.querySelectorAll("[data-nav]"));
  var EXPERIENCE_PAGES = ["weddings", "team-outings", "garden"];

  /* ---------- Page routing (hash-based) ---------- */
  function getPageId() {
    var id = window.location.hash.replace("#", "");
    var exists = pages.some(function (p) { return p.id === id; });
    return exists ? id : DEFAULT_PAGE;
  }

  function showPage(id) {
    pages.forEach(function (page) {
      page.hidden = page.id !== id;
    });
    updateActiveNav(id);
    closeMobileMenu();
    closeDropdown();
    window.scrollTo(0, 0);
  }

  function updateActiveNav(id) {
    navLinks.forEach(function (link) {
      var key = link.getAttribute("data-nav");
      var isActive =
        key === id ||
        (key === "experiences" && EXPERIENCE_PAGES.indexOf(id) !== -1) ||
        (key === "home" && id === "home");
      link.classList.toggle("is-active", isActive);
    });
  }

  window.addEventListener("hashchange", function () {
    showPage(getPageId());
  });

  /* ---------- Experiences dropdown ---------- */
  var dropdownWrap = document.querySelector(".nav-dropdown");
  var dropdownBtn = dropdownWrap && dropdownWrap.querySelector(".nav-button");
  var dropdownMenu = dropdownWrap && dropdownWrap.querySelector(".dropdown-menu");

  function closeDropdown() {
    if (!dropdownBtn || !dropdownMenu) return;
    dropdownMenu.classList.remove("is-open");
    dropdownBtn.setAttribute("aria-expanded", "false");
  }

  if (dropdownBtn && dropdownMenu) {
    dropdownBtn.addEventListener("click", function (event) {
      event.stopPropagation();
      var open = !dropdownMenu.classList.contains("is-open");
      dropdownMenu.classList.toggle("is-open", open);
      dropdownBtn.setAttribute("aria-expanded", String(open));
    });

    document.addEventListener("click", function (event) {
      if (!dropdownWrap.contains(event.target)) closeDropdown();
    });
  }

  /* ---------- Mobile menu ---------- */
  var menuToggle = document.getElementById("menu-toggle");
  var mainNav = document.getElementById("main-nav");

  function closeMobileMenu() {
    if (!mainNav || !menuToggle) return;
    mainNav.classList.remove("is-open");
    menuToggle.setAttribute("aria-expanded", "false");
  }

  if (menuToggle && mainNav) {
    menuToggle.addEventListener("click", function () {
      var open = !mainNav.classList.contains("is-open");
      mainNav.classList.toggle("is-open", open);
      menuToggle.setAttribute("aria-expanded", String(open));
    });
  }

  /* ---------- Hero "Resort Video" pause toggle ---------- */
  var heroPause = document.getElementById("hero-pause");
  var heroPauseIcon = document.getElementById("hero-pause-icon");

  if (heroPause && heroPauseIcon) {
    heroPause.addEventListener("click", function () {
      var paused = heroPause.getAttribute("aria-pressed") === "true";
      heroPause.setAttribute("aria-pressed", String(!paused));
      heroPauseIcon.textContent = paused ? "pause_circle" : "play_circle";
    });
  }

  /* ---------- Gallery filter ---------- */
  var filterButtons = Array.prototype.slice.call(document.querySelectorAll(".filter-btn"));
  var galleryItems = Array.prototype.slice.call(document.querySelectorAll(".g-item"));

  filterButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      var filter = button.getAttribute("data-filter");

      filterButtons.forEach(function (b) {
        b.classList.toggle("is-active", b === button);
      });

      galleryItems.forEach(function (item) {
        var categories = (item.getAttribute("data-category") || "").split(" ");
        var show = filter === "all" || categories.indexOf(filter) !== -1;
        item.classList.toggle("is-hidden", !show);
      });
    });
  });

  /* ---------- FAQ: simple open/close chevron state ---------- */
  Array.prototype.slice.call(document.querySelectorAll(".faq-item")).forEach(function (item) {
    item.setAttribute("role", "button");
    item.setAttribute("tabindex", "0");
    item.setAttribute("aria-expanded", "false");

    function toggle() {
      var open = item.classList.toggle("is-open");
      item.setAttribute("aria-expanded", String(open));
      var icon = item.querySelector(".material-symbols-outlined");
      if (icon) icon.style.transform = open ? "rotate(180deg)" : "none";
    }

    item.addEventListener("click", toggle);
    item.addEventListener("keydown", function (event) {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        toggle();
      }
    });
  });

  /* ---------- Enquiry forms (no backend in a static site) ---------- */
  Array.prototype.slice.call(document.querySelectorAll("form[data-form]")).forEach(function (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
    });
  });

  /* ---------- Init ---------- */
  showPage(getPageId());
})();
