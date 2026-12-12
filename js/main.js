(function () {
  var config = window.WYC_CONFIG || {};

  document.querySelectorAll("[data-price]").forEach(function (node) {
    node.textContent = config.PRICE_LABEL || "PRICE TBD";
  });

  document.querySelectorAll("[data-club-phone]").forEach(function (node) {
    node.textContent = config.CLUB_PHONE_DISPLAY || node.textContent;
  });
  document.querySelectorAll("[data-club-email]").forEach(function (node) {
    node.textContent = config.CLUB_EMAIL || node.textContent;
  });
  document.querySelectorAll("a[data-tel]").forEach(function (node) {
    if (config.CLUB_PHONE_TEL) node.href = "tel:" + config.CLUB_PHONE_TEL;
  });
  document.querySelectorAll("[data-gift-phone]").forEach(function (node) {
    node.textContent = config.GIFT_PHONE_DISPLAY || node.textContent;
  });
  document.querySelectorAll("a[data-gift-tel]").forEach(function (node) {
    if (config.GIFT_PHONE_TEL) node.href = "tel:" + config.GIFT_PHONE_TEL;
  });
  document.querySelectorAll("a[data-mail]").forEach(function (node) {
    if (config.CLUB_EMAIL) node.href = "mailto:" + config.CLUB_EMAIL;
  });
  document.querySelectorAll("a[data-sailing-mail]").forEach(function (node) {
    if (config.SAILING_EMAIL) {
      node.href = "mailto:" + config.SAILING_EMAIL;
      node.textContent = config.SAILING_EMAIL;
    }
  });
  document.querySelectorAll("a[data-adult-lessons]").forEach(function (node) {
    if (config.ADULT_LESSONS_URL) node.href = config.ADULT_LESSONS_URL;
  });
  document.querySelectorAll("a[data-youth-sailing]").forEach(function (node) {
    if (config.YOUTH_SAILING_URL) node.href = config.YOUTH_SAILING_URL;
  });

  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  document.querySelectorAll("[data-track]").forEach(function (node) {
    node.addEventListener("click", function () {
      if (!window.WYCAnalytics) return;
      window.WYCAnalytics.track("cta_click", {
        location: node.getAttribute("data-track-location") || "unknown",
        kind: node.getAttribute("data-track") || "cta"
      });
    });
  });

  if (window.WYCUtm && window.WYCAnalytics) {
    var utm = window.WYCUtm.load();
    window.WYCAnalytics.track("page_view", Object.assign({
      path: window.location.pathname.split("/").pop() || "index.html"
    }, utm));
  }

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (!reduce.matches) {
    document.documentElement.style.scrollBehavior = "smooth";
  }
})();
