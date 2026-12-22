/*
 * Shahid Store chatbot
 * Works immediately in guided/demo mode. To enable AI replies, set CHATBOT_API_URL
 * to your deployed Cloudflare Worker URL (see backend/cloudflare-worker.js and README).
 */
(() => {
  "use strict";
  const CHATBOT_API_URL = ""; // Example: "https://shahid-store-chatbot.<your-subdomain>.workers.dev"
  const WHATSAPP_PHONE = "923002300267";
  const byId = (id) => document.getElementById(id);
  const panel = byId("chat-panel");
  const launcher = byId("chat-launcher");
  const messagesEl = byId("chat-messages");
  const input = byId("chat-input");
  const form = byId("chat-form");
  const suggestionsEl = byId("chat-suggestions");
  if (!panel || !launcher || !messagesEl || !input || !form) return;

  const productData = Array.isArray(window.shahidStoreProducts) ? window.shahidStoreProducts : [];
  const history = [];
  let busy = false;

  function safeText(value) {
    return String(value ?? "").replace(/[&<>"']/g, (c) => ({
      "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
    }[c]));
  }
  function addMessage(text, who = "bot", allowLink = false) {
    const node = document.createElement("div");
    node.className = `chat-message ${who}`;
    if (allowLink) {
      // Links are only generated internally for the store's WhatsApp handoff.
      node.innerHTML = text;
    } else {
      node.textContent = text;
    }
    messagesEl.appendChild(node);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return node;
  }
  function setSuggestions(items) {
    suggestionsEl.innerHTML = "";
    items.forEach((label) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.addEventListener("click", () => send(label));
      suggestionsEl.appendChild(button);
    });
  }
  function toggle(open) {
    panel.classList.toggle("is-open", open);
    launcher.setAttribute("aria-expanded", String(open));
    panel.setAttribute("aria-hidden", String(!open));
    if (open) input.focus();
  }
  launcher.addEventListener("click", () => toggle(!panel.classList.contains("is-open")));
  byId("chat-close").addEventListener("click", () => toggle(false));

  function findProducts(query) {
    const q = query.toLowerCase();
    const terms = q.split(/[^a-z0-9]+/).filter(Boolean);
    return productData.map((p) => {
      const text = `${p.name} ${p.category} ${p.id} ${(p.colors || []).join(" ")}`.toLowerCase();
      const score = terms.reduce((n, t) => n + (text.includes(t) ? 1 : 0), 0);
      return { p, score };
    }).filter((x) => x.score > 0).sort((a,b) => b.score-a.score).slice(0,3).map(x => x.p);
  }
  const money = (n) => "Rs. " + Number(n).toLocaleString("en-PK");
  function productReply(items) {
    if (!items.length) return "I couldn't find a matching item in the current sample catalogue. You can browse the Shop section or message our team on WhatsApp for help.";
    const lines = items.map(p => `• ${p.name} (${p.category}) — ${money(p.price)}. Available sample colours: ${(p.colors || []).join(", ")}. Sizes: ${(p.sizes || []).join(", ")}. Product ID: ${p.id}.`);
    return "Here are the closest matches in our website catalogue:\n\n" + lines.join("\n") + "\n\nPlease confirm actual stock, fabric and measurements with our team before ordering.";
  }
  function waLink(message) {
    return `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(message)}`;
  }
  function localReply(message) {
    const q = message.toLowerCase();
    if (/(hello|hi\b|hey|assalam|salam)/i.test(q)) return "Hello! Welcome to Shahid Store. I can help you explore clothing, find products, understand ordering, or contact our team. What are you looking for today?";
    if (/(return|exchange|refund)/i.test(q)) return "Our website asks customers to confirm the applicable return and exchange terms with Shahid Store before ordering. Please contact our team on WhatsApp so they can confirm the current policy.";
    if (/(delivery|deliver|shipping|courier|when.*arrive)/i.test(q)) return "Delivery coverage, charges and estimated delivery time are confirmed individually on WhatsApp before an order is placed. Tell our team your city to check delivery details.";
    if (/(payment|pay|cash|cod|bank)/i.test(q)) return "Please confirm the available payment methods with our team on WhatsApp before placing your order. The website does not currently process online payments.";
    if (/(order|buy|purchase|place.*order|checkout)/i.test(q)) return "To order, open a product, choose its size, colour and quantity, then select Buy Now on WhatsApp. The pre-filled message will contain the product details. You still need to send it to confirm your order.";
    if (/(whatsapp|human|agent|person|contact|support|team)/i.test(q)) {
      const link = waLink("Hello Shahid Store, I need assistance with my shopping enquiry.");
      return `You can chat directly with our team here: <a href="${link}" target="_blank" rel="noopener noreferrer">Message Shahid Store on WhatsApp ↗</a>`;
    }
    if (/(price|cost|under|below|budget|shirt|kurti|dress|polo|kids|tote|bag|men|women|accessor|product|colour|color|size)/i.test(q)) return productReply(findProducts(q));
    if (/(stock|available|availability)/i.test(q)) return "The product listings are sample catalogue entries. I cannot verify live inventory yet. Please message us on WhatsApp to confirm current availability, size and colour.";
    if (/(where|location|address)/i.test(q)) return "Please contact Shahid Store on WhatsApp for current store and delivery-location details.";
    return "I can help with product suggestions, listed prices, sizes and colours, ordering, delivery, payments and returns. Try asking “Show me men's shirts” or contact our team on WhatsApp for personal assistance.";
  }
  async function getAnswer(message) {
    if (CHATBOT_API_URL) {
      try {
        const response = await fetch(CHATBOT_API_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message, history: history.slice(-8) })
        });
        if (!response.ok) throw new Error(`Chat service returned ${response.status}`);
        const data = await response.json();
        if (typeof data.reply === "string" && data.reply.trim()) return data.reply.trim();
      } catch (error) {
        console.warn("AI chatbot unavailable; using local guided replies.", error);
      }
    }
    return localReply(message);
  }
  async function send(raw) {
    const message = String(raw || "").trim();
    if (!message || busy) return;
    busy = true;
    addMessage(message, "user");
    input.value = "";
    setSuggestions([]);
    const typing = addMessage("Shahid Store assistant is typing…", "bot");
    const answer = await getAnswer(message);
    typing.remove();
    addMessage(answer, "bot", answer.includes('href="https://wa.me/'));
    history.push({ role: "user", content: message }, { role: "assistant", content: answer.replace(/<[^>]*>/g, "") });
    if (history.length > 12) history.splice(0, history.length - 12);
    setSuggestions(["Show men's clothing", "How do I order?", "Delivery & payment", "Talk to the team"]);
    busy = false;
    input.focus();
  }
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    send(input.value);
  });
  setSuggestions(["Show men's clothing", "Show women's clothing", "How do I order?", "Delivery & payment"]);
  addMessage("Welcome to Shahid Store! 👋 I'm your shopping assistant. Ask me about products, prices, sizes, colours or ordering. Our listings are sample catalogue data, so our team must confirm live availability.", "bot");
})();
