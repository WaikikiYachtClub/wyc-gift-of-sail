# Waikiki Yacht Club — Gift of Sail

Static site for the Gift of Sail certificate: a three-hour introductory sailing lesson at Waikiki Yacht Club.

**Preview:** https://waikikiyachtclub.github.io/wyc-gift-of-sail/

| Page | URL |
| --- | --- |
| Gift | https://waikikiyachtclub.github.io/wyc-gift-of-sail/ |
| Request a certificate | https://waikikiyachtclub.github.io/wyc-gift-of-sail/checkout.html |
| Learn to sail | https://waikikiyachtclub.github.io/wyc-gift-of-sail/learn.html |

GitHub Pages serves this repository from the site root. Asset and page links are relative so they keep working under the `/wyc-gift-of-sail/` path.

Requesting a certificate is a normal browser POST of every field to https://formsubmit.co/adultsailing@waikikiyachtclub.com. The first submission shows FormSubmit's activation page. Stripe is still not connected, so the form does not take payment. The first submission to that address sends an Activate Form email. Someone at that inbox clicks the link once. Until then, the page asks the visitor to call (808) 829-9132. Card numbers are not collected on this site. When a Stripe Payment Link is placed in js/config.js as STRIPE_CHECKOUT_URL, payment continues on Stripe after the email is sent.
