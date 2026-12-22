# Shahid Store
Open index.html in a browser or publish the entire folder to GitHub Pages. No build step required.

Edit the products array in script.js to replace sample names, prices, sizes, colors and images. All included product illustrations are placeholders, not actual inventory. Replace them with your own product photos before launch. The logo is included locally. Google Fonts is optional and requires internet access.

Both quick-order buttons open WhatsApp at +923002300267 with the product ID, name, price and quantity 1; size and color are marked to be confirmed. View details lets customers choose variants and quantity before ordering. WhatsApp requires the customer to send the message manually. No real cart, payment processing, inventory or backend is included. Confirm delivery, payment and returns policies before launch.


## Chatbot integration

A floating **Shahid Store Assistant** is now included in the website. It has two modes:

1. **Works immediately (guided/demo mode):** answers common store questions and searches the sample product catalogue in the browser. It can guide customers to WhatsApp. It does not use an AI API key and does not verify real stock.
2. **Optional AI mode:** deploy `backend/cloudflare-worker.js` as a Cloudflare Worker and connect it by setting `CHATBOT_API_URL` near the top of `chatbot.js`. The Worker keeps your OpenAI API key on the server; never put an API key in `script.js`, `chatbot.js`, HTML, or any public GitHub file.

### Enable AI mode (optional)

1. Create a Cloudflare account and create a Worker.
2. Copy the contents of `backend/cloudflare-worker.js` into the Worker editor and deploy it.
3. In the Worker settings, add these variables/secrets:
   - Secret `OPENAI_API_KEY`: your OpenAI API key.
   - Variable `ALLOWED_ORIGIN`: `https://shahidifraheem.github.io` (the origin hosting this GitHub Pages site).
   - Optional variable `OPENAI_MODEL`: `gpt-4.1-mini`.
4. Copy the deployed Worker URL, e.g. `https://your-worker.your-subdomain.workers.dev`.
5. In `chatbot.js`, set `CHATBOT_API_URL` to that exact URL. Commit and push the files to GitHub.
6. Test the chatbot on the live website. If the AI backend is unavailable, it automatically falls back to guided/demo replies.

### Important store-data notes

- Existing product names, prices, colours, sizes and illustrations are sample data already present in `script.js`, not verified live inventory. The chatbot clearly tells customers to confirm stock and details with the team.
- Replace sample product data and placeholder illustrations with genuine products before relying on product recommendations.
- Update the sample catalogue in `backend/cloudflare-worker.js` as well if you enable AI mode.
- Your existing WhatsApp number (+92 300 2300267) is reused for customer handoff.
- This static site does not currently have real cart checkout, payment processing, order database, inventory sync, or order tracking. The chatbot does not claim to perform those actions.
- The existing WhatsApp button and product ordering flow remain unchanged.

### Files added

- `chatbot.css` — responsive chat widget styling.
- `chatbot.js` — chat interface, sample-catalogue search, FAQ replies and optional AI API connection.
- `backend/cloudflare-worker.js` — optional secure AI backend template.
