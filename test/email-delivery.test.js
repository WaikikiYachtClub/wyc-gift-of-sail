const test = require("node:test");
const assert = require("node:assert/strict");

require("../js/email-delivery.js");

test("counts only an explicit true delivery as sent", () => {
  assert.equal(global.WYCEmail.wasDelivered({ success: "true" }), true);
  assert.equal(global.WYCEmail.wasDelivered({ success: true }), true);
  assert.equal(global.WYCEmail.wasDelivered({ success: "false" }), false);
  assert.equal(global.WYCEmail.wasDelivered({}), false);
  assert.equal(global.WYCEmail.wasDelivered(null), false);
});

test("recognizes the one-time activation refusal", () => {
  assert.equal(global.WYCEmail.needsActivation({
    success: "false",
    message: "This form needs Activation. We've sent you an email containing an Activate Form link."
  }), true);
  assert.equal(global.WYCEmail.needsActivation({ success: "true", message: "OK" }), false);
});
