/**
 * Capture campaign tags once per tab and append them to checkout links.
 * Only the five standard utm_* fields are kept.
 */
(function (root) {
  var KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
  var STORAGE = "wyc_utm";

  function readFromUrl(search) {
    var params = new URLSearchParams(search || "");
    var found = {};
    KEYS.forEach(function (key) {
      var value = params.get(key);
      if (value) found[key] = value.slice(0, 120);
    });
    return found;
  }

  function load() {
    try {
      var saved = JSON.parse(sessionStorage.getItem(STORAGE) || "{}");
      var fresh = readFromUrl(root.location ? root.location.search : "");
      var merged = Object.assign({}, saved, fresh);
      if (Object.keys(fresh).length) {
        sessionStorage.setItem(STORAGE, JSON.stringify(merged));
      }
      return merged;
    } catch (err) {
      return readFromUrl(root.location ? root.location.search : "");
    }
  }

  function appendToUrl(url, utm) {
    if (!url) return url;
    var parsed = new URL(url, root.location ? root.location.href : "https://example.com/");
    Object.keys(utm || {}).forEach(function (key) {
      if (KEYS.indexOf(key) !== -1 && utm[key]) {
        parsed.searchParams.set(key, utm[key]);
      }
    });
    return parsed.toString();
  }

  function asLines(utm) {
    var lines = [];
    KEYS.forEach(function (key) {
      if (utm && utm[key]) lines.push(key + ": " + utm[key]);
    });
    return lines;
  }

  root.WYCUtm = {
    KEYS: KEYS,
    load: load,
    appendToUrl: appendToUrl,
    asLines: asLines,
    readFromUrl: readFromUrl
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
