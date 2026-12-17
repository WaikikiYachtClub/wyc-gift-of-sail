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
  var stripeUrlRaw = (config.STRIPE_CHECKOUT_URL || "").trim();
  var stripeReady = stripeUrlRaw.indexOf("https://") === 0;
  var status = document.getElementById("checkout-status");
  var submit = document.getElementById("gift-submit");
  var modeNote = document.getElementById("checkout-mode");

  if (modeNote) {
    modeNote.hidden = false;
    if (stripeReady) {
      modeNote.textContent = "Secure payment by Stripe. Card numbers are entered on Stripe, not on this page. This form emails your gift details first.";
    } else {
      modeNote.textContent = "Secure card payment is not open yet. This form emails your gift details. Contact the Foundation at (808) 829-9132 to complete payment. Card numbers are never entered on this page.";
    }
  }

  if (submit) {
    submit.textContent = stripeReady ? "Continue to secure checkout" : "Request your gift certificate";
  }

  var orderEmail = config.ORDER_EMAIL || "adultsailing@waikikiyachtclub.com";
  form.action = "https://formsubmit.co/" + orderEmail;
  form.method = "post";
  form.querySelectorAll("[data-order-email]").forEach(function (node) {
    node.textContent = orderEmail;
  });
  form.querySelectorAll("a[data-order-mail]").forEach(function (node) {
    node.href = "mailto:" + orderEmail;
  });
  var priceField = form.querySelector("input[name='Price shown on the page']");
  if (priceField && config.PRICE_LABEL) priceField.value = config.PRICE_LABEL;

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
    ok = fieldError(quantity, qty >= 1 && qty <= 10 ? "" : "Enter a quantity from 1 to 10. For a larger order, contact the Foundation at (808) 829-9132.") && ok;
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
      ? "Card numbers are entered on Stripe, not in this email. Reference: " + orderRef
      : "Stripe checkout is not connected. Contact the Foundation at (808) 829-9132 to complete payment. No card number was collected.";
    fields["Order by"] = "December 25 for holiday delivery";
    if (orderRef) fields["Reference"] = orderRef;
    var utm = window.WYCUtm ? window.WYCUtm.load() : {};
    Object.keys(utm).forEach(function (key) {
      if (utm[key]) fields[key] = utm[key];
    });
    return fields;
  }

  function phoneLink() {
    var display = config.GIFT_PHONE_DISPLAY || "(808) 829-9132";
    var tel = config.GIFT_PHONE_TEL || "+18088299132";
    return "<a href='tel:" + tel + "'>" + display + "</a>";
  }

  var orderRef = "";

  function stripeUrl() {
    if (!stripeReady) return "";
    var utm = window.WYCUtm ? window.WYCUtm.load() : {};
    var url = window.WYCUtm ? window.WYCUtm.appendToUrl(stripeUrlRaw, utm) : stripeUrlRaw;
    var parsed = new URL(url);
    if (form.buyer_email.value.trim()) parsed.searchParams.set("prefilled_email", form.buyer_email.value.trim());
    if (orderRef) parsed.searchParams.set("client_reference_id", orderRef);
    if (parsed.protocol !== "https:") return "";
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
      link.textContent = "Secure payment by Stripe";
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
    if (stripeReady && stripeUrl()) {
      showMessage(
        "Request sent",
        "<p><strong>Your gift details were emailed.</strong> Continue to secure payment by Stripe. Card numbers are entered on Stripe, not on this page.</p><p>Contact the Foundation at " + phoneLink() + ".</p>",
        true
      );
    } else {
      showMessage(
        "Request sent",
        "<p><strong>Your gift details were emailed.</strong> Contact the Foundation at " + phoneLink() + " to complete payment. Card numbers are never entered on this page.</p>",
        false
      );
    }
  }

  function showFailure() {
    showMessage(
      "We couldn’t send that email",
      "<p>Nothing was charged. Please contact the Foundation at " + phoneLink() + " to order or ask a question.</p>",
      false
    );
  }

  function honeyFilled() {
    var honey = form.querySelector("input[name='_honey']");
    return !!(honey && honey.value.trim());
  }

  function addUtmFields() {
    var utm = window.WYCUtm ? window.WYCUtm.load() : {};
    Object.keys(utm).forEach(function (key) {
      if (!utm[key] || !/^utm_[a-z]+$/.test(key)) return;
      var existing = form.querySelector("input[type='hidden'][data-utm='" + key + "']");
      if (!existing) {
        existing = document.createElement("input");
        existing.type = "hidden";
        existing.name = key;
        existing.setAttribute("data-utm", key);
        form.appendChild(existing);
      }
      existing.value = utm[key];
    });
  }

  function sendRequest() {
    var orderEmail = config.ORDER_EMAIL || "adultsailing@waikikiyachtclub.com";
    var endpoint = "https://formsubmit.co/ajax/" + encodeURIComponent(orderEmail);
    var controller = typeof AbortController === "function" ? new AbortController() : null;
    var timer;
    var timeout = new Promise(function (_, reject) {
      timer = setTimeout(function () {
        if (controller) controller.abort();
        reject(new Error("timeout"));
      }, 20000);
    });
    var request = fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: JSON.stringify(submissionFields()),
      signal: controller ? controller.signal : undefined
    }).then(function (response) {
      return response.json().catch(function () { return {}; });
    });
    return Promise.race([request, timeout]).then(function (data) {
      clearTimeout(timer);
      return data;
    }, function (error) {
      clearTimeout(timer);
      throw error;
    });
  }

  form.addEventListener("submit", function (event) {
    if (!validate()) {
      event.preventDefault();
      var first = form.querySelector("[aria-invalid='true']");
      if (first) first.focus();
      return;
    }
    if (!submit || submit.disabled) return;
    if (honeyFilled()) {
      event.preventDefault();
      showSuccess();
      return;
    }
    var reply = form.querySelector("input[name='_replyto']");
    if (reply) reply.value = form.buyer_email.value.trim();
    addUtmFields();
    var delivery = deliveryValue() === "Print" ? "print" : "email";
    var quantity = Number(form.quantity.value);
    if (window.WYCAnalytics) {
      window.WYCAnalytics.track("gift_form_submit", {
        delivery: delivery,
        quantity: quantity,
        stripe_ready: stripeReady
      });
    }
    if (!stripeReady) return;
    event.preventDefault();
    var originalLabel = submit.textContent;
    orderRef = "gos-" + Date.now().toString(36);
    submit.disabled = true;
    submit.textContent = "Sending…";
    sendRequest().then(function (data) {
      var delivered = window.WYCEmail && window.WYCEmail.wasDelivered(data);
      if (delivered) {
        if (window.WYCAnalytics) window.WYCAnalytics.track("gift_request_emailed", { delivery: delivery, quantity: quantity });
        if (stripeReady && stripeUrl()) {
          showSuccess();
          form.reset();
          if (form.quantity) form.quantity.value = "1";
        } else {
          window.location.assign("thank-you.html");
        }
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
