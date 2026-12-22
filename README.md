# Keep Councils Accountable

Independent, static civic information website. No backend, dependencies, or build step.

## Hosting
Create a new **public** GitHub repository named `keep-councils-accountable`. Add the four website files (`index.html`, `styles.css`, `data.js`, `app.js`) to the root of the main branch. In **Settings → Pages**, choose **Deploy from a branch**, select **main / (root)**, and save. The Pages URL will be shown there.

## Adding a request category
Add a new object to `KCA_TEMPLATES` inside `data.js` with a unique id, category, title, summary, subject, scope, credit, topics and body. Insert [Council Name Here] and [Your Name Here] where appropriate. The library and request editor are data-driven. Update general legal and jurisdictional guidance when adding topics with differing requirements.

## Council contacts
KCA_CONTACTS keys are normalised district names returned by Postcodes.io. Each entry contains an official council name, a verified FOI role email (or empty string for official form only), and the official source URL. Confirm addresses periodically; a missing entry never generates a guessed email.

The optional postcode lookup sends the postcode directly to Postcodes.io. All other personalisation is client-side, with no tracking or storage added by the website. Nothing is automatically sent to any council.
