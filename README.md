# Britain Asks
Independent, non-partisan civic information project. Static site for GitHub Pages, with no backend, no account system, and no build step.

## Local preview
Serve the repository root using a static HTTP server (for example `python3 -m http.server 8000`). Deploy via GitHub Pages from the main branch root.

## Add a template
Add an object to the `KCA_TEMPLATES` array in `data.js`:
- Unique `id` (URL-friendly), `category`, `title`, `summary`, optional `topics` and `keywords`.
- `subject`, `credit`, `scope`, and complete `body`.
- Use `[Council Name Here]` or `[Authority Name Here]` plus `[Your Name Here]` in the body. For a non-council request set `lookupCouncil: false` and optionally `authorityLabel`.
Search and category options are generated automatically. Share a direct builder link using `?template=your-template-id#builder`. Review each resource for scope, wording, attribution, and any necessary legal or privacy notes before publication. The council tax warning is only shown for the council-tax template.

## Privacy and contacts
No analytics, storage, authentication, or backend. Search and drafts run locally in the browser; the optional postcode lookup submits the postcode only to Postcodes.io. Hosting and lookup providers may keep server logs. The existing council directory is limited; every pre-filled address should be checked against its official source.

## Branding
Navy #19263E and amber #F4B74A. The header uses a resized, approved integrated B wordmark. Hero imagery is separately generated, unbranded, and embedded in the stylesheet for static hosting. Do not regenerate approved logos within artwork. Social links: Facebook, Instagram, X and Bluesky. TikTok deliberately omitted until the account is secured.

## Discovery and publishing
The homepage, council tax template page and FOI guide are crawlable HTML with canonical HTTPS URLs, Open Graph / X sharing metadata and JSON-LD. New resources should have a dedicated readable page, a crawlable internal link, unique title/description, source links, scope and attribution, and a sitemap entry. Keep the original council tax letter on its resource page in sync with data.js without editing original wording. The builder query URLs canonicalise to the homepage; the dedicated resource pages are the public search/share URLs. No tracking code is included. Submit sitemap.xml to Google Search Console and Bing Webmaster Tools after verifying the site. Keep structured data limited to facts on the pages.

## Request builder and community templates

The general request builder is at /request-builder/. It distinguishes recorded public information (FOI, UK Act or Scotland Act) from a request for a person’s own data (SAR); it is not a tool for deciding legal coverage, and links to official guidance. All drafting and copying are client-side. No submissions are sent by the website.

The contribution form at /submit-template/ opens a structured email draft to britainasks@gmail.com, or copies it for manual sending. It requires confirmation that identifying details have been removed and permission obtained. Email submissions are not anonymous: the editorial inbox receives the sender's address.

### Editorial review before publication
1. Review the submission privately; never publish raw incoming email, headers, attachments or a real request/reply.
2. Remove or replace names, addresses, emails, phone numbers, dates/locations of identifying events, case/account references and any other direct or indirect identifiers with neutral placeholders such as [Organisation Name Here], [Your Name Here], [Relevant Date Range]. Check free text for sensitive circumstances and third-party data; decline submissions that cannot be safely anonymised.
3. Confirm permission to reuse or rewrite the wording, verify original sources/author credit, scope, applicable legislation, accuracy and neutral tone. Seek explicit consent for any public author attribution.
4. Publish only the vetted, generic template, with appropriate instructions and source links. Never include private correspondence or sender contact details. Keep incoming email access restricted and delete unneeded copies as appropriate.
5. Add the library entry to data.js, a dedicated public HTML page and sitemap.xml. Test the template and share links before deploying.

## IndexNow

A GitHub Actions workflow runs after a successful main-branch Pages deployment, using the public ownership key at the site root. It compares the deployed source to the previous successful Pages run to submit changed, added and removed sitemap URLs to participating search engines. It checks the public key and sitemap before notifying. It can also be run manually from Actions (which submits the sitemap URLs). HTTP 200 means accepted; HTTP 202 means accepted with key validation pending. Neither guarantees search indexing. Google uses Search Console and the sitemap separately.
