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
      modeNote.textContent = "Payment is not open on this page. Request your gift certificate emails the club. It does not take payment and it does not reserve a lesson date.";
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

  function labelText(input) {
    var label = form.querySelector("label[for='" + input.id + "']");
    if (label) return label.textContent.replace(/\s+/g, " ").replace(/\(optional\)/i, "").trim();
    if (input.name === "delivery") return "Certificate delivery";
    return input.name;
  }

  function deliveryValue() {
    var chosen = form.querySelector("input[name='delivery']:checked");
    if (!chosen) return "";
    return chosen.value === "print" ? "Print" : "Email";
  }

  function submissionFields() {
    var fields = {
      _subject: "Gift of Sail certificate request",
      _template: "table",
      _captcha: "false",
      _honey: "",
      _replyto: form.buyer_email.value.trim(),
      email: form.buyer_email.value.trim()
    };
    Array.prototype.forEach.call(form.elements, function (input) {
      if (!input.name || input.disabled || input.type === "submit" || input.type === "button") return;
      if (input.name.charAt(0) === "_") return;
      if (input.type === "radio" && !input.checked) return;
      var value = input.name === "delivery" ? deliveryValue() : String(input.value || "").trim();
      fields[labelText(input)] = value || "(none)";
    });
    fields["Price shown on the page"] = config.PRICE_LABEL || "";
    fields["Covers"] = "up to 5 people";
    fields["Membership"] = "not required";
    fields["Payment"] = stripeReady
      ? "Hosted checkout is configured separately. No card number was collected on this page."
      : "This is not a paid order. No card number was collected and no lesson date was chosen.";
    var utm = window.WYCUtm ? window.WYCUtm.load() : {};
    Object.keys(utm).forEach(function (key) {
      if (utm[key]) fields[key] = utm[key];
    });
    return fields;
  }

  function phoneLink() {
    var display = config.GIFT_PHONE_DISPLAY || "(808) 753-3364";
    var tel = config.GIFT_PHONE_TEL || "+18087533364";
    return "<a href='tel:" + tel + "'>" + display + "</a>";
  }

  function stripeUrl() {
    var utm = window.WYCUtm ? window.WYCUtm.load() : {};
    var url = window.WYCUtm ? window.WYCUtm.appendToUrl(config.STRIPE_CHECKOUT_URL, utm) : config.STRIPE_CHECKOUT_URL;
    var parsed = new URL(url);
    if (form.buyer_email.value.trim()) parsed.searchParams.set("prefilled_email", form.buyer_email.value.trim());
    return parsed.toString();
  }

  function showMessage(title, html, offerStripe) {
    status.hidden = false;
    status.innerHTML = "<h3>" + title + "</h3>" + html;
    if (offerStripe && stripeReady) {
      var actions = document.createElement("div");
      actions.className = "form-actions";
      var link = document.createElement("a");
      link.className = "button button--navy";
      link.href = stripeUrl();
      link.textContent = "Continue to secure checkout";
      link.addEventListener("click", function () {
        if (window.WYCAnalytics) {
          window.WYCAnalytics.track("stripe_redirect", {
            delivery: deliveryValue() === "Print" ? "print" : "email",
            quantity: Number(form.quantity.value)
          });
        }
      });
      actions.appendChild(link);
      status.appendChild(actions);
    }
    status.focus();
  }

  function showSuccess() {
    showMessage(
      "Request sent",
      "<p><strong>Your gift certificate request was emailed to the club.</strong> This is not a payment, and no lesson date is held. The club will follow up at the email you entered.</p><p>To order by phone, call " + phoneLink() + ".</p>",
      true
    );
  }

  function showFailure() {
    showMessage(
      "We couldn’t send that email",
      "<p>Nothing was charged, and no lesson date is held. Please call " + phoneLink() + " to order or ask a question.</p>",
      false
    );
  }

  function sendRequest() {
    var orderEmail = config.ORDER_EMAIL || "aanderson@waikikiyachtclub.com";
    var endpoint = "https://formsubmit.co/ajax/" + encodeURIComponent(orderEmail);
    return fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: JSON.stringify(submissionFields())
    }).then(function (response) {
      return response.json().catch(function () { return {}; });
    });
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (!validate()) {
      var first = form.querySelector("[aria-invalid='true']");
      if (first) first.focus();
      return;
    }
    if (!submit || submit.disabled) return;
    var originalLabel = submit.textContent;
    submit.disabled = true;
    submit.textContent = "Sending…";
    var delivery = deliveryValue() === "Print" ? "print" : "email";
    var quantity = Number(form.quantity.value);
    if (window.WYCAnalytics) {
      window.WYCAnalytics.track("gift_form_submit", {
        delivery: delivery,
        quantity: quantity,
        stripe_ready: stripeReady
      });
    }
    sendRequest().then(function (data) {
      var delivered = window.WYCEmail && window.WYCEmail.wasDelivered(data);
      if (delivered) {
        if (window.WYCAnalytics) window.WYCAnalytics.track("gift_request_emailed", { delivery: delivery, quantity: quantity });
        showSuccess();
        form.reset();
        if (form.quantity) form.quantity.value = "1";
      } else {
        if (window.WYCAnalytics) window.WYCAnalytics.track("gift_request_email_failed", { delivery: delivery, quantity: quantity });
        showFailure();
      }
    }).catch(function () {
      if (window.WYCAnalytics) window.WYCAnalytics.track("gift_request_email_failed", { delivery: delivery, quantity: quantity });
      showFailure();
    }).then(function () {
      submit.disabled = false;
      submit.textContent = originalLabel;
    });
  });
})();
