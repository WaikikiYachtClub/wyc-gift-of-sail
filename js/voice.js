/**
 * On-page voice assistant.
 * Browser path: Web Speech API for speech in and out, text chat always
 * available, answers from data/faq.json via WYCVoiceMatch.
 * Hosted path: set VOICE_PROVIDER to "openai-realtime" or "elevenlabs"
 * and VOICE_RELAY_URL to your server. The relay holds the vendor key.
 */
(function () {
  var config = window.WYC_CONFIG || {};
  var provider = config.VOICE_PROVIDER || "browser";
  var relay = config.VOICE_RELAY_URL || "";
  var hosted = (provider === "openai-realtime" || provider === "elevenlabs") && relay.indexOf("http") === 0;

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (key) {
      if (key === "text") node.textContent = attrs[key];
      else if (key === "html") node.innerHTML = attrs[key];
      else node.setAttribute(key, attrs[key]);
    });
    (children || []).forEach(function (child) { node.appendChild(child); });
    return node;
  }

  var launcher = el("button", {
    class: "voice-launcher",
    type: "button",
    "aria-expanded": "false",
    "aria-controls": "voice-panel"
  });
  launcher.setAttribute("aria-label", "Ask about the gift. This assistant is automated.");
  launcher.innerHTML = "<span class='voice-launcher__mark' aria-hidden='true'></span><span>Ask about the gift</span>";

  var panel = el("section", {
    id: "voice-panel",
    class: "voice-panel",
    role: "dialog",
    "aria-modal": "true",
    "aria-labelledby": "voice-title",
    hidden: "hidden"
  });

  panel.innerHTML = [
    "<div class='voice-panel__head'>",
    "<img src='assets/images/burgee.png' alt='' width='48' height='34'>",
    "<div>",
    "<p class='eyebrow' id='voice-kicker'>Automated</p>",
    "<h2 id='voice-title'>Gift of Sail assistant</h2>",
    "</div>",
    "<button type='button' class='voice-close' aria-label='Close assistant'>&times;</button>",
    "</div>",
    "<p class='voice-disclosure' id='voice-disclosure'></p>",
    "<p class='voice-provider' id='voice-provider' hidden></p>",
    "<div class='voice-log' id='voice-log' role='log' aria-live='polite' aria-relevant='additions'></div>",
    "<div class='voice-chips' id='voice-chips'></div>",
    "<form class='voice-form' id='voice-form'>",
    "<label class='visually-hidden' for='voice-input'>Your question</label>",
    "<input id='voice-input' name='question' type='text' maxlength='400' autocomplete='off' placeholder='Ask about the lesson gift'>",
    "<button type='button' class='voice-mic' id='voice-mic' aria-pressed='false'>Speak</button>",
    "<button type='submit' class='button button--small'>Send</button>",
    "</form>",
    "<p class='voice-footnote'>Contact the Foundation at <a data-gift-tel href='tel:+18088299132'><span data-gift-phone>(808) 829-9132</span></a> · <a data-mail href='mailto:adultsailing@waikikiyachtclub.com'>adultsailing@waikikiyachtclub.com</a></p>"
  ].join("");

  document.body.appendChild(launcher);
  document.body.appendChild(panel);
  panel.querySelectorAll("[data-gift-phone]").forEach(function (node) {
    node.textContent = config.GIFT_PHONE_DISPLAY || node.textContent;
  });
  panel.querySelectorAll("a[data-gift-tel]").forEach(function (node) {
    if (config.GIFT_PHONE_TEL) node.href = "tel:" + config.GIFT_PHONE_TEL;
  });

  var log = panel.querySelector("#voice-log");
  var form = panel.querySelector("#voice-form");
  var input = panel.querySelector("#voice-input");
  var mic = panel.querySelector("#voice-mic");
  var disclosure = panel.querySelector("#voice-disclosure");
  var providerNote = panel.querySelector("#voice-provider");
  var chips = panel.querySelector("#voice-chips");
  var faqFile = null;
  var greeted = false;
  var recognition = null;
  var listening = false;

  var SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    mic.hidden = true;
  }

  function contacts() {
    return {
      phoneDisplay: config.GIFT_PHONE_DISPLAY || "(808) 829-9132",
      email: config.CLUB_EMAIL || "adultsailing@waikikiyachtclub.com"
    };
  }

  function addMessage(role, text) {
    var item = el("p", { class: "voice-msg voice-msg--" + role });
    var who = el("span", { class: "voice-msg__who", text: role === "user" ? "You" : "Assistant" });
    var body = el("span", { class: "voice-msg__text", text: text });
    item.appendChild(who);
    item.appendChild(body);
    log.appendChild(item);
    log.scrollTop = log.scrollHeight;
  }

  function speak(text) {
    if (!window.speechSynthesis || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    window.speechSynthesis.cancel();
    var utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = 1;
    window.speechSynthesis.speak(utterance);
  }

  function localAnswer(question) {
    if (!faqFile || !window.WYCVoiceMatch) {
      return {
        intent: "unknown",
        id: "unavailable",
        text: "The approved answers did not load. Call " + contacts().phoneDisplay + " or email " + contacts().email + "."
      };
    }
    return window.WYCVoiceMatch.respond(question, faqFile, contacts());
  }

  function hostedAnswer(question) {
    var safeQuestion = question
      .replace(/(?:\d[ -]?){12,}/g, "[removed]")
      .replace(/\S+@\S+/g, "[removed]");
    return fetch(relay, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        provider: provider,
        question: safeQuestion,
        page: "gift-of-sail"
      })
    }).then(function (response) {
      if (!response.ok) throw new Error("relay");
      return response.json();
    }).then(function (data) {
      var reply = data && typeof data.reply === "string" ? data.reply : "";
      if (!reply) throw new Error("empty");
      return { intent: "hosted", id: "hosted", text: reply };
    }).catch(function () {
      var fallback = localAnswer(question);
      fallback.text = "The hosted voice connection is not available, so this answer is from the on-page FAQ. " + fallback.text;
      return fallback;
    });
  }

  function ask(question) {
    var clean = question.trim();
    if (!clean) return;
    addMessage("user", clean.replace(/(?:\d[ -]?){12,}/g, "[removed]"));
    input.value = "";
    var safety = localAnswer(clean);
    var sensitive = safety.intent === "refuse" || safety.intent === "handoff" || safety.id === "no-card";
    var pending = hosted && !sensitive ? hostedAnswer(clean) : Promise.resolve(safety);
    pending.then(function (result) {
      addMessage("assistant", result.text);
      speak(result.text);
      if (window.WYCAnalytics) {
        window.WYCAnalytics.track("voice_answer", {
          intent: result.intent || "unknown",
          answer_id: result.id || "unknown",
          provider: hosted ? provider : "browser"
        });
      }
    });
  }

  function greet() {
    if (greeted) return;
    greeted = true;
    var text = (faqFile && faqFile.assistantDisclosure) || "I'm an automated assistant. I answer from the approved Gift of Sail questions.";
    disclosure.textContent = text;
    addMessage("assistant", text + " What would you like to know?");
    if (hosted) {
      providerNote.hidden = false;
      providerNote.textContent = "A hosted voice relay is configured (" + provider + "). Card data still does not belong in this chat.";
    } else if (provider !== "browser" && !hosted) {
      providerNote.hidden = false;
      providerNote.textContent = "Hosted voice is not connected. This assistant is using the on-page FAQ.";
    }
  }

  function openPanel() {
    panel.hidden = false;
    launcher.setAttribute("aria-expanded", "true");
    greet();
    input.focus();
    if (window.WYCAnalytics) window.WYCAnalytics.track("voice_open", { provider: hosted ? provider : "browser" });
  }

  function closePanel() {
    panel.hidden = true;
    launcher.setAttribute("aria-expanded", "false");
    if (recognition && listening) recognition.stop();
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    launcher.focus();
  }

  launcher.addEventListener("click", function () {
    if (panel.hidden) openPanel();
    else closePanel();
  });
  panel.querySelector(".voice-close").addEventListener("click", closePanel);
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && !panel.hidden) closePanel();
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    ask(input.value);
  });

  ["What is the gift?", "Do I pick a date?", "What does it cost?", "Who can use it?"].forEach(function (label) {
    var chip = el("button", { type: "button", class: "chip", text: label });
    chip.addEventListener("click", function () { ask(label); });
    chips.appendChild(chip);
  });

  if (SpeechRecognition) {
    recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.addEventListener("result", function (event) {
      var said = event.results[0][0].transcript;
      input.value = said;
      ask(said);
    });
    recognition.addEventListener("end", function () {
      listening = false;
      mic.setAttribute("aria-pressed", "false");
      mic.textContent = "Speak";
    });
    recognition.addEventListener("error", function () {
      listening = false;
      mic.setAttribute("aria-pressed", "false");
      mic.textContent = "Speak";
      addMessage("assistant", "I couldn't hear that. Type your question, or contact the Foundation at (808) 829-9132.");
    });
    mic.addEventListener("click", function () {
      if (listening) {
        recognition.stop();
        return;
      }
      listening = true;
      mic.setAttribute("aria-pressed", "true");
      mic.textContent = "Listening";
      openPanel();
      recognition.start();
    });
  }

  fetch("data/faq.json")
    .then(function (response) { return response.json(); })
    .then(function (data) {
      faqFile = data;
      disclosure.textContent = data.assistantDisclosure;
    })
    .catch(function () {
      disclosure.textContent = "I'm an automated assistant. The approved answers did not load. Please call the club desk.";
    });

  if (new URLSearchParams(window.location.search).get("assistant") === "open") {
    window.addEventListener("load", openPanel);
  }
})();
