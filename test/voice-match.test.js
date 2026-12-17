const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

require("../js/voice-match.js");
require("../js/analytics.js");
require("../js/utm.js");

const faq = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/faq.json"), "utf8"));
const contacts = { phoneDisplay: "(808) 829-9132", email: "adultsailing@waikikiyachtclub.com" };

function ask(message) {
  return global.WYCVoiceMatch.respond(message, faq, contacts);
}

test("price is the confirmed all-in amount", () => {
  const result = ask("How much does the lesson cost?");
  assert.equal(result.id, "price");
  assert.match(result.text, /\$600 \+ tax/);
  assert.match(result.text, /\$600 \+ tax/);
});

test("no membership is required", () => {
  const result = ask("Do I need a membership?");
  assert.equal(result.id, "who");
  assert.match(result.text, /No membership is required/);
});

test("phone orders use the gift number", () => {
  const result = ask("What is the phone number to order?");
  assert.equal(result.id, "where");
  assert.match(result.text, /\(808\) 829-9132/);
});

test("one certificate covers up to 5 people", () => {
  const result = ask("How many people does one certificate cover?");
  assert.equal(result.id, "how-many");
  assert.match(result.text, /up to five guests/);
});

test("purchase does not ask for a sailing date", () => {
  const result = ask("Do I pick a date when I buy?");
  assert.equal(result.id, "no-date-at-purchase");
  assert.match(result.text, /does not ask you to choose the morning or afternoon/i);
  assert.match(result.text, /December 25/);
});

test("does not guess an open date", () => {
  const result = ask("Can they sail on December 20?");
  assert.equal(result.id, "no-date-guess");
  assert.match(result.text, /can't guess or hold/i);
});

test("refuses card numbers and does not echo them", () => {
  const result = ask("My card is 4242 4242 4242 4242");
  assert.equal(result.id, "no-card");
  assert.doesNotMatch(result.text, /4242/);
  assert.match(result.text, /can't take payment/i);
});

test("does not promise a refund", () => {
  const result = ask("Can I get a refund if plans change?");
  assert.equal(result.handoff, "refund");
  assert.match(result.text, /can't promise a refund/i);
  assert.match(result.text, /\(808\) 829-9132/);
  assert.doesNotMatch(result.text, /yes, you (will|can) get a refund/i);
});

test("sends weather, minors, access, and missing certificates to staff", () => {
  assert.equal(ask("What happens in bad weather?").handoff, "weather");
  assert.equal(ask("Can a child take the lesson?").handoff, "minors");
  assert.equal(ask("Is the boat wheelchair accessible?").handoff, "accessibility");
  assert.equal(ask("My certificate never arrived").handoff, "certificate");
});

test("does not claim an order was paid", () => {
  const result = ask("Did my payment go through?");
  assert.equal(result.handoff, "payment-status");
  assert.match(result.text, /can't say that a payment went through/i);
});

test("unknown questions are handed to the desk", () => {
  const result = ask("What is the best poke nearby?");
  assert.equal(result.id, "unknown");
  assert.match(result.text, /team will confirm/i);
  assert.match(result.text, /adultsailing@waikikiyachtclub.com/);
});

test("says it is automated", () => {
  const result = ask("Are you a real person?");
  assert.match(result.text, /automated/i);
});

test("analytics drops buyer details", () => {
  const clean = global.WYCAnalytics.sanitize({
    buyer_email: "a@b.com",
    recipient_name: "Sam",
    gift_message: "hello",
    quantity: 2,
    delivery: "email",
    note: "card 4242424242424242"
  });
  assert.deepEqual(clean, { quantity: 2, delivery: "email" });
});

test("utm helper keeps only campaign tags", () => {
  const found = global.WYCUtm.readFromUrl("?utm_source=instagram&utm_medium=story&email=a@b.com&card=4111");
  assert.deepEqual(found, { utm_source: "instagram", utm_medium: "story" });
});

test("public pages avoid rejected offer language", () => {
  const files = ["index.html", "checkout.html", "learn.html", "data/faq.json"];
  const banned = [
    /\bcharter\b/i,
    /\bcaptain\b/i,
    /\bdonation\b/i,
    /\bcharity\b/i,
    /\b000-0000\b/,
    /\bsold out\b/i,
    /\bcountdown\b/i,
    /cardnumber|card-number|cc-number/i
  ];
  files.forEach((file) => {
    const text = fs.readFileSync(path.join(__dirname, "..", file), "utf8");
    banned.forEach((pattern) => {
      assert.equal(pattern.test(text), false, file + " matched " + pattern);
    });
  });
});
