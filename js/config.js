/**
 * Gift of Sail — public configuration.
 * Edit these values before promotion. Do not put API keys in this file.
 */
window.WYC_CONFIG = {
  /**
   * Stripe Payment Link or Checkout URL.
   * Leave "" until Finance connects a hosted payment page.
   * Example (do not invent one): "https://buy.stripe.com/your_link"
   * While this is empty, the site offers an honest certificate request
   * by email. It never pretends to take payment.
   */
  STRIPE_CHECKOUT_URL: "",

  /**
   * All-in price confirmed by the club. Tax is additional, as labeled.
   * Shown beside every primary call to action.
   */
  PRICE_LABEL: "$600 + tax",

  CLUB_NAME: "Waikiki Yacht Club",
  CLUB_EMAIL: "adultsailing@waikikiyachtclub.com",
  /**
   * Gift certificate requests are emailed here from the static form.
   * This address is the recipient, not a secret. FormSubmit asks this
   * inbox to click Activate Form once before it delivers submissions.
   */
  ORDER_EMAIL: "adultsailing@waikikiyachtclub.com",
  SAILING_EMAIL: "adultsailing@waikikiyachtclub.com",
  CLUB_PHONE_DISPLAY: "(808) 955-4405",
  CLUB_PHONE_TEL: "+18089554405",
  /** Gift of Sail questions and phone orders. The club desk number stays CLUB_PHONE_*. */
  GIFT_PHONE_DISPLAY: "(808) 829-9132",
  GIFT_PHONE_TEL: "+18088299132",

  ADDRESS_STREET: "1599 Ala Moana Blvd",
  ADDRESS_LOCALITY: "Honolulu",
  ADDRESS_REGION: "HI",
  ADDRESS_POSTAL: "96814",
  ADDRESS_COUNTRY: "US",

  CLUB_SITE_URL: "https://www.waikikiyachtclub.com",
  ADULT_LESSONS_URL: "https://www.waikikiyachtclub.com/adult-sailing-lessons",
  YOUTH_SAILING_URL: "https://www.waikikiyachtclub.com/youth-sailing",

  /**
   * Voice assistant.
   * "browser" uses the Web Speech API plus FAQ matching. No network, no key.
   * "openai-realtime" or "elevenlabs" uses VOICE_RELAY_URL when you have a
   * server-side relay. The key stays on that server, never in this repo.
   * If the relay URL is empty, the page stays on the browser assistant.
   */
  VOICE_PROVIDER: "browser",
  VOICE_RELAY_URL: "",
  VOICE_PROVIDER_NAME: ""
};
