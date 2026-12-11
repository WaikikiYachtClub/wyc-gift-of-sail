/**
 * Gift request form.
 * Card numbers are never collected. A Stripe URL in config sends the
 * buyer to hosted checkout. Until that URL is set, the button is an
 * honest request to the club desk.
 */
(function () {
  var form = document.getElementById("gift-form");
  if (!form || !window.WYC_CONFIG) return;

  var config = window.WYC_CONFIG;
  var stripeReady = typeof config.STRIPE_CHECKOUT_URL === "string" && config.STRIPE_CHECKOUT_URL.indexOf("http") === 0;
  var status = document.getElementById("checkout-status");
  var submit = document.getElementById("gift-submit");
  var modeNote = document.getElementById("checkout-mode");

  if (modeNote) {
    modeNote.hidden = false;
    if (stripeReady) {
      modeNote.textContent = "Card payment happens on the club’s hosted checkout page. This form does not collect a card number. Email the gift details to the desk so the certificate can be matched to the payment.";
    } else {
      modeNote.textContent = "Payment is not open on this page. Request your gift certificate emails the club desk. It does not take payment and it does not reserve a lesson date.";
    }
  }

  if (submit) {
    submit.textContent = stripeReady ? "Continue to secure checkout" : "Request your gift certificate";
  }

  function fieldError(input, message) {
    var slot = form.querySelector("[data-error-for='" + input.id + "']");
    input.setAttribute("aria-invalid", message ? "true" : "false");
    if (slot) slot.textContent = message || "";
    return !message;
  }

  function validate() {
    var ok = true;
    var buyer = form.buyer_name;
    var email = form.buyer_email;
    var recipient = form.recipient_name;
    var quantity = form.quantity;
    var delivery = form.querySelector("input[name='delivery']:checked");

    ok = fieldError(buyer, buyer.value.trim().length ? "" : "Enter the buyer’s name.") && ok;
    ok = fieldError(email, /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim()) ? "" : "Enter a valid email for the buyer.") && ok;
    ok = fieldError(recipient, recipient.value.trim().length ? "" : "Enter the recipient’s name.") && ok;
    var qty = Number(quantity.value);
    ok = fieldError(quantity, qty >= 1 && qty <= 10 ? "" : "Enter a quantity from 1 to 10. For a larger order, call (808) 753-3364.") && ok;
    var deliverySlot = form.querySelector("[data-error-for='delivery']");
    if (!delivery) {
      ok = false;
      if (deliverySlot) deliverySlot.textContent = "Choose email or print.";
    } else if (deliverySlot) {
      deliverySlot.textContent = "";
    }
    return ok;
  }

  function payload() {
    var delivery = form.querySelector("input[name='delivery']:checked");
    return {
      buyerName: form.buyer_name.value.trim(),
      buyerEmail: form.buyer_email.value.trim(),
      recipientName: form.recipient_name.value.trim(),
      message: form.gift_message.value.trim(),
      delivery: delivery ? delivery.value : "",
      quantity: String(Number(form.quantity.value))
    };
  }

  function requestBody(data) {
    var utm = window.WYCUtm ? window.WYCUtm.load() : {};
    var lines = [
      "Gift of Sail certificate request",
      "This is a request to the club desk. No card number was collected on the gift page.",
      stripeReady ? "The buyer was also sent toward hosted checkout." : "Payment is not open on the gift page. This is not a paid order.",
      "",
      "Buyer name: " + data.buyerName,
      "Buyer email: " + data.buyerEmail,
      "Recipient name: " + data.recipientName,
      "Quantity: " + data.quantity,
      "Delivery: " + (data.delivery === "print" ? "Print" : "Email"),
      "Gift message: " + (data.message || "(none)"),
      "Price shown on the page: " + (config.PRICE_LABEL || "PRICE TBD"),
      "Covers: up to 5 people",
      "Membership: not required",
      "Gift of Sail phone: " + (config.GIFT_PHONE_DISPLAY || "(808) 753-3364"),
      "",
      "Please confirm how the certificate will be delivered."
    ];
    var tags = window.WYCUtm ? window.WYCUtm.asLines(utm) : [];
    if (tags.length) {
      lines.push("");
      lines.push("Campaign tags:");
      tags.forEach(function (line) { lines.push(line); });
    }
    return lines.join("\n");
  }

  function mailtoUrl(data) {
    var subject = "Gift of Sail certificate request";
    var body = requestBody(data);
    return "mailto:" + config.CLUB_EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
  }

  function stripeUrl(data) {
    var utm = window.WYCUtm ? window.WYCUtm.load() : {};
    var url = window.WYCUtm ? window.WYCUtm.appendToUrl(config.STRIPE_CHECKOUT_URL, utm) : config.STRIPE_CHECKOUT_URL;
    var parsed = new URL(url);
    if (data.buyerEmail) parsed.searchParams.set("prefilled_email", data.buyerEmail);
    return parsed.toString();
  }

  function showResult(data) {
    var mail = mailtoUrl(data);
    var tooLong = mail.length > 1800;
    var html = "";
    html += "<h3>Certificate request ready</h3>";
    if (stripeReady) {
      html += "<p>This continues to secure checkout for card payment. This page still has not charged anything. Email the gift details as well so the desk can issue the certificate. The hosted page may not ask for the recipient’s name.</p>";
    } else {
      html += "<p><strong>This is a request, not a payment.</strong> Nothing has been charged, and no lesson date is held. For a phone order, call (808) 753-3364.</p>";
    }
    html += "<pre class='request-preview'></pre>";
    html += "<div class='form-actions'>";
    if (!tooLong) {
      html += "<a class='button' id='send-request' href='#'>Email this request to the club desk</a>";
    } else {
      html += "<p>This note is too long for an email link. Copy it and send it to " + config.CLUB_EMAIL + ".</p>";
    }
    html += "<button type='button' class='button button--ghost' id='copy-request'>Copy request</button>";
    if (stripeReady) {
      html += "<a class='button button--navy' id='stripe-continue' href='#'>Continue to secure checkout</a>";
    }
    html += "</div>";
    status.hidden = false;
    status.innerHTML = html;
    status.querySelector(".request-preview").textContent = requestBody(data);

    var send = document.getElementById("send-request");
    if (send) {
      send.addEventListener("click", function (event) {
        event.preventDefault();
        if (window.WYCAnalytics) {
          window.WYCAnalytics.track("request_email_opened", {
            delivery: data.delivery,
            quantity: Number(data.quantity),
            stripe_ready: stripeReady
          });
        }
        window.location.href = mail;
      });
    }
    var copy = document.getElementById("copy-request");
    if (copy) {
      copy.addEventListener("click", function () {
        var text = requestBody(data);
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () {
            copy.textContent = "Copied";
          });
        }
      });
    }
    var stripe = document.getElementById("stripe-continue");
    if (stripe) {
      stripe.addEventListener("click", function (event) {
        event.preventDefault();
        if (window.WYCAnalytics) {
          window.WYCAnalytics.track("stripe_redirect", {
            delivery: data.delivery,
            quantity: Number(data.quantity)
          });
        }
        window.location.href = stripeUrl(data);
      });
    }
    status.focus();
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (!validate()) {
      var first = form.querySelector("[aria-invalid='true']");
      if (first) first.focus();
      return;
    }
    var data = payload();
    if (window.WYCAnalytics) {
      window.WYCAnalytics.track("gift_form_submit", {
        delivery: data.delivery,
        quantity: Number(data.quantity),
        stripe_ready: stripeReady
      });
    }
    showResult(data);
  });
})();
