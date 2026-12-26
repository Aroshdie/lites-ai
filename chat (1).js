export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  const { GEMINI_API_KEY, ACCESS_CODE } = process.env;
  if (!GEMINI_API_KEY || !ACCESS_CODE) return res.status(500).json({ error: "Server is missing GEMINI_API_KEY or ACCESS_CODE." });
  if (decodeURIComponent(req.headers["x-code"] || "") !== ACCESS_CODE) return res.status(401).json({ error: "Wrong access code." });
  const turns = (req.body?.turns || []).slice(-11);
  const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent", {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": GEMINI_API_KEY },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: "You are LITED, a friendly assistant. Answer briefly in plain text." }] },
      contents: turns.map(t => ({ role: t.role === "model" ? "model" : "user", parts: [{ text: String(t.text).slice(0, 4000) }] }))
    })
  });
  const data = await r.json();
  const text = data.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("");
  if (!r.ok || !text) return res.status(502).json({ error: r.status === 429 ? "Free limit reached. Try again later." : data.error?.message || "No answer." });
  res.status(200).json({ text });
}
