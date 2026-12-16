# Waikiki Yacht Club — Gift of Sail

Static site for the Gift of Sail certificate: a three-hour introductory sailing lesson at Waikiki Yacht Club.

**Preview:** https://waikikiyachtclub.github.io/wyc-gift-of-sail/

| Page | URL |
| --- | --- |
| Gift | https://waikikiyachtclub.github.io/wyc-gift-of-sail/ |
| Request a certificate | https://waikikiyachtclub.github.io/wyc-gift-of-sail/checkout.html |
| Learn to sail | https://waikikiyachtclub.github.io/wyc-gift-of-sail/learn.html |

GitHub Pages serves this repository from the site root. Asset and page links are relative so they keep working under the `/wyc-gift-of-sail/` path.

Requesting a certificate emails every field on the form to aanderson@waikikiyachtclub.com through FormSubmit. Stripe is still not connected, so the form does not take payment. The first submission sends Alex an Activate Form email. He clicks that link once. FormSubmit then delivers that request and later ones. Until he clicks it, the page tells the visitor to call (808) 753-3364.

Gift requests email annakala@hawaii.edu through FormSubmit. The first submission to that new address sends Anna an Activate Form email. She clicks it once. Until then, the page asks the visitor to call (808) 753-3364. Card numbers are not collected on this site. When a Stripe Payment Link is placed in js/config.js as STRIPE_CHECKOUT_URL, payment continues on Stripe after the email is sent. Until that link is set, Anna calls to take payment.
