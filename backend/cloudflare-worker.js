/*
 * Optional AI backend for Shahid Store.
 * Deploy as a Cloudflare Worker. Add OPENAI_API_KEY as a Worker secret.
 * Set ALLOWED_ORIGIN to your exact GitHub Pages origin, e.g.
 * https://shahidifraheem.github.io
 *
 * This worker contains the same SAMPLE catalogue as script.js. Update both
 * sources when real products change, or later move products to a shared API.
 */
const STORE_PRODUCTS = [
  { id:"SS-001", name:"Premium Polo Shirt", category:"Men", price:2499, colors:["Black","White","Navy"], sizes:["S","M","L","XL","XXL"] },
  { id:"SS-002", name:"Classic Linen Shirt", category:"Men", price:2999, colors:["Beige","White"], sizes:["S","M","L","XL","XXL"] },
  { id:"SS-003", name:"Elegant Everyday Kurti", category:"Women", price:3499, colors:["Rose","Black"], sizes:["S","M","L","XL","XXL"] },
  { id:"SS-004", name:"Classic Eastern Dress", category:"Eastern Wear", price:4999, colors:["Green","Cream"], sizes:["S","M","L","XL","XXL"] },
  { id:"SS-005", name:"Kids Cotton Tee", category:"Kids", price:1299, colors:["Mustard","White"], sizes:["4–5 years","6–7 years","8–9 years","10–12 years"] },
  { id:"SS-006", name:"Casual Crew Neck Tee", category:"Western Wear", price:1799, colors:["Blue","Black"], sizes:["S","M","L","XL","XXL"] },
  { id:"SS-007", name:"Kids Party Dress", category:"Kids", price:2799, colors:["Lavender","Pink"], sizes:["4–5 years","6–7 years","8–9 years","10–12 years"] },
  { id:"SS-008", name:"Everyday Tote Bag", category:"Accessories", price:1999, colors:["Brown","Black"], sizes:["One size"] },
  { id:"SS-009", name:"Essential Cotton Shirt", category:"Western Wear", price:2299, colors:["White","Black"], sizes:["S","M","L","XL","XXL"] }
];

function corsHeaders(origin, allowedOrigin) {
  const allowed = allowedOrigin === "*" || origin === allowedOrigin;
  return {
    "Access-Control-Allow-Origin": allowed ? (allowedOrigin === "*" ? "*" : allowedOrigin) : "null",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}
function json(data, status, headers) {
  return new Response(JSON.stringify(data), { status, headers: { ...headers, "Content-Type":"application/json; charset=utf-8" } });
}
export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const headers = corsHeaders(origin, env.ALLOWED_ORIGIN || "");
    if (request.method === "OPTIONS") return new Response(null, { status:204, headers });
    if (origin !== env.ALLOWED_ORIGIN) return json({ error:"Origin not allowed" }, 403, headers);
    if (request.method !== "POST") return json({ error:"Use POST" }, 405, headers);
    if (!env.OPENAI_API_KEY) return json({ error:"AI service is not configured" }, 503, headers);

    let body;
    try { body = await request.json(); } catch { return json({ error:"Invalid JSON" }, 400, headers); }
    const message = typeof body.message === "string" ? body.message.trim().slice(0, 1000) : "";
    if (!message) return json({ error:"Message is required" }, 400, headers);

    const recent = Array.isArray(body.history) ? body.history.slice(-8).filter(x =>
      x && ["user","assistant"].includes(x.role) && typeof x.content === "string"
    ).map(x => ({ role:x.role, content:x.content.slice(0,1000) })) : [];

    const instructions = `You are the friendly shopping assistant for Shahid Store, a clothing store in Pakistan.
Answer in simple, helpful language. You may use English or Roman Urdu according to the customer's language.
Use ONLY the store information below. Never invent products, discounts, stock, fabric details, measurements, delivery times, payment methods, return terms or order status.
The website catalogue is SAMPLE data. Prices, sizes and colours shown are sample listings and must be confirmed by the store team. Live inventory is not connected.
To order, guide the customer to select a product and use the website's WhatsApp order button. The customer must send the WhatsApp message to confirm.
For delivery, payment, returns, stock confirmation, or anything unknown, say the team must confirm on WhatsApp. Store WhatsApp: +92 300 2300267.
Do not ask for card numbers, passwords, OTPs or other sensitive payment credentials.
Catalogue (sample only): ${JSON.stringify(STORE_PRODUCTS)}`;

    try {
      const aiResponse = await fetch("https://api.openai.com/v1/responses", {
        method:"POST",
        headers:{ "Authorization":`Bearer ${env.OPENAI_API_KEY}`, "Content-Type":"application/json" },
        body:JSON.stringify({
          model: env.OPENAI_MODEL || "gpt-4.1-mini",
          instructions,
          input: [...recent, { role:"user", content:message }],
          max_output_tokens:350
        })
      });
      const data = await aiResponse.json();
      if (!aiResponse.ok) return json({ error:"AI provider request failed" }, 502, headers);
      const reply = data.output_text || (data.output || []).flatMap(x => x.content || []).filter(x => x.type === "output_text").map(x => x.text).join("\n");
      return json({ reply: reply || "Sorry, I couldn't prepare an answer. Please contact our team on WhatsApp." }, 200, headers);
    } catch {
      return json({ error:"Unable to reach AI service" }, 502, headers);
    }
  }
};
