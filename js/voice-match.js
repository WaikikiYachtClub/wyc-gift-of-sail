/**
 * FAQ matcher for the on-page assistant.
 * Answers only from the approved FAQ, plus fixed handoff lines.
 * Never echoes card numbers, guesses a date, promises a refund,
 * or claims an order was paid.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.WYCVoiceMatch = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  function normalize(value) {
    return String(value || "")
      .toLowerCase()
      .replace(/&/g, " and ")
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function looksLikeCard(value) {
    return /(?:\d[ -]?){13,19}/.test(String(value || ""));
  }

  function findFaq(faqs, id) {
    for (var i = 0; i < faqs.length; i += 1) {
      if (faqs[i].id === id) return faqs[i];
    }
    return null;
  }

  function contactLine(contacts) {
    var phone = (contacts && contacts.phoneDisplay) || "(808) 829-9132";
    var email = (contacts && contacts.email) || "adultsailing@waikikiyachtclub.com";
    return " Contact the Foundation at " + phone + " or email " + email + ".";
  }

  function handoff(id, text, contacts) {
    return {
      intent: "handoff",
      id: id,
      handoff: id,
      text: text + contactLine(contacts)
    };
  }

  function fromFaq(faq) {
    return {
      intent: "faq",
      id: faq.id,
      handoff: null,
      text: faq.answer
    };
  }

  function bestFaq(message, faqs) {
    var text = normalize(message);
    var best = null;
    var bestScore = 0;
    faqs.forEach(function (faq) {
      var score = 0;
      (faq.keywords || []).forEach(function (phrase) {
        if (text.indexOf(normalize(phrase)) !== -1) score += 4;
      });
      if (score > bestScore) {
        bestScore = score;
        best = faq;
      }
    });
    return bestScore >= 4 ? best : null;
  }

  function respond(message, faqFile, contacts) {
    var faqs = (faqFile && faqFile.items) || [];
    var raw = String(message || "");
    var text = normalize(raw);

    if (!text) {
      return {
        intent: "unknown",
        id: "empty",
        handoff: null,
        text: "Ask a question about the three-hour introductory sailing lesson, or contact the Foundation at (808) 829-9132."
      };
    }

    if (looksLikeCard(raw) || /\b(cvv|cvc|card number|expiry|expiration date)\b/.test(text)) {
      return {
        intent: "refuse",
        id: "no-card",
        handoff: "payment",
        text: "Please don't share card numbers here. I can't take payment. Card details belong only on a hosted checkout page, once the club has connected one." + contactLine(contacts)
      };
    }

    if (/\b(are you|you a|you an)\b/.test(text) && /\b(bot|human|real person|automated|ai|robot)\b/.test(text)) {
      return {
        intent: "faq",
        id: "disclosure",
        handoff: null,
        text: faqFile.assistantDisclosure || "I'm an automated assistant. I answer from the approved Gift of Sail questions."
      };
    }

    if (/\b(refund|money back|reimburse)\b/.test(text)) {
      return handoff(
        "refund",
        "I can't promise a refund. Weather, rescheduling, and refund questions go to the club staff.",
        contacts
      );
    }

    if (/\b(did (my|the) (payment|order|charge)|payment go through|was i charged|order (was )?paid|confirm (my )?payment|did it (go through|charge))\b/.test(text)) {
      return handoff(
        "payment-status",
        "I can't see orders, and I can't say that a payment went through.",
        contacts
      );
    }

    if (/\b(weather|wind|rain|storm|swell|rough)\b/.test(text)) {
      return handoff(
        "weather",
        "I can't set or promise a weather policy. The club staff handle weather and rescheduling.",
        contacts
      );
    }

    if (/\b(minor|minors|child|children|kid|kids|under 18|years old|year old|age limit|how old)\b/.test(text)) {
      return handoff(
        "minors",
        "Questions about minors and age rules go to the club staff. I can't confirm who may take part.",
        contacts
      );
    }

    if (/\b(accessib|wheelchair|disability|disabilities|mobility|ada)\b/.test(text)) {
      return handoff(
        "accessibility",
        "Accessibility questions go to the club staff. I can't describe boat access or facilities beyond what the desk confirms.",
        contacts
      );
    }

    if (/\b(certificate|voucher|gift card)\b/.test(text) && /\b(missing|lost|never (arrived|got|received)|didn't (arrive|get|receive)|did not (arrive|get|receive)|where is my)\b/.test(text)) {
      return handoff(
        "certificate",
        "I can't look up a certificate. The club desk can check a missing one.",
        contacts
      );
    }

    var asksToPickDateAtPurchase = /\b(pick|choose|select)\b/.test(text) && /\bdate\b/.test(text);
    var asksIfDateRequired = /\bdate\b/.test(text) && /\b(buy|purchase|order|checkout|when i)\b/.test(text);
    if (!asksToPickDateAtPurchase && !asksIfDateRequired) {
      var namesADay = /\b(january|february|march|april|june|july|august|september|october|november|december|monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|next week)\b/.test(text) || /\bmay\s+\d{1,2}\b/.test(text) || /\b\d{1,2}[/-]\d{1,2}\b/.test(text);
      var asksAvailability = /\b(available|availability|what date|which date|what day|which day|can they sail|can we sail|sail on|hold a date|book a date|reserve a date)\b/.test(text);
      if (namesADay || (asksAvailability && /\b(date|day|sail|lesson)\b/.test(text))) {
        return {
          intent: "refuse",
          id: "no-date-guess",
          handoff: null,
          text: "I can't guess or hold a lesson date. The gift does not include a date. The recipient arranges one later with the sailing team, based on availability the team confirms."
        };
      }
    }

    var direct = [
      { id: "price", test: /\b(price|cost|how much|tbd)\b/ },
      { id: "no-date-at-purchase", test: /\b(pick|choose|select)\b.*\bdate\b|\bdate\b.*\b(buy|purchase|checkout)\b/ },
      { id: "proceeds", test: /\b(proceeds|foundation|whaler|where does (the|my) money)\b/ },
      { id: "not-a-trip", test: /\b(sightseeing|charter|cruise|boat tour|diamond head|your course)\b/ },
      { id: "who", test: /\b(who can|eligibility|who is it for|redeem|membership|non-?member|non member)\b/ },
      { id: "how-many", test: /\b(how many (people|sailors)|party size|does it cover|certificate cover)\b/ },
      { id: "included", test: /\b(included|what do they get|come with)\b/ },
      { id: "delivery", test: /\b(email or print|when does (it|the certificate) arrive|how do i receive)\b/ },
      { id: "regular-class", test: /\b(for myself|adult class|regular class|youth sailing|learn to sail yourself)\b/ },
      { id: "where", test: /\b(address|where is the club|where are you|phone number|order by phone|call to order)\b/ },
      { id: "payment-how", test: /\b(how do i pay|how to pay|enter my card)\b/ },
      { id: "terms", test: /\b(expiration|transfer the gift|what are the terms)\b/ },
      { id: "what-is-it", test: /\b(what is (the )?gift|what am i buying|what is gift of sail)\b/ },
      { id: "how-it-works", test: /\b(how does (it|the gift) work|how it works)\b/ }
    ];

    for (var i = 0; i < direct.length; i += 1) {
      if (direct[i].test.test(text)) {
        var hit = findFaq(faqs, direct[i].id);
        if (hit) return fromFaq(hit);
      }
    }

    var scored = bestFaq(raw, faqs);
    if (scored) return fromFaq(scored);

    return {
      intent: "unknown",
      id: "unknown",
      handoff: "general",
      text: ((faqFile && faqFile.unknownAnswer) || "I don't have that in the approved answers. Our team will confirm.") + contactLine(contacts)
    };
  }

  return {
    normalize: normalize,
    looksLikeCard: looksLikeCard,
    respond: respond
  };
});
