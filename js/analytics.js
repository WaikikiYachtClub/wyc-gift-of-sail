/**
 * Analytics hook. No buyer names, emails, gift messages, or card data.
 * Replace `sink` with your tag once the club chooses a tool.
 * Events land on window.dataLayer and window.WYC_ANALYTICS_EVENTS.
 */
(function (root) {
  var BLOCKED = /email|name|message|phone|recipient|buyer|card|cvv|cvc|pan|address|body|note/i;

  function sanitize(props) {
    var clean = {};
    if (!props) return clean;
    Object.keys(props).forEach(function (key) {
      if (BLOCKED.test(key)) return;
      var value = props[key];
      if (value == null) return;
      if (typeof value === "string") {
        if (value.indexOf("@") !== -1) return;
        if (/\d(?:[ -]?\d){12,}/.test(value)) return;
        clean[key] = value.slice(0, 80);
      } else if (typeof value === "number" || typeof value === "boolean") {
        clean[key] = value;
      }
    });
    return clean;
  }

  function track(eventName, props) {
    var payload = Object.assign({ event: eventName }, sanitize(props));
    root.dataLayer = root.dataLayer || [];
    root.dataLayer.push(payload);
    root.WYC_ANALYTICS_EVENTS = root.WYC_ANALYTICS_EVENTS || [];
    root.WYC_ANALYTICS_EVENTS.push(payload);
    if (typeof root.gtag === "function") {
      root.gtag("event", eventName, sanitize(props));
    }
  }

  root.WYCAnalytics = { track: track, sanitize: sanitize };
})(typeof globalThis !== "undefined" ? globalThis : this);
