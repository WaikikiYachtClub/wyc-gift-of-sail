/**
 * Decide whether a FormSubmit AJAX response actually delivered the email.
 * "success" is the string "true" or "false", and a non-empty string is truthy,
 * so a plain if (data.success) would treat a refusal as a success.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.WYCEmail = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  function wasDelivered(data) {
    return !!data && (data.success === true || data.success === "true");
  }

  function needsActivation(data) {
    var message = data && data.message ? String(data.message) : "";
    return /activ/i.test(message);
  }

  return {
    wasDelivered: wasDelivered,
    needsActivation: needsActivation
  };
});
