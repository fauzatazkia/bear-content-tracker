/**
 * Vercel Serverless Function: /api/generate-idea
 * Memanggil Gemini API dengan aman menggunakan Environment Variable GEMINI_API_KEY
 * agar API key tidak pernah terekspos di sisi browser (frontend).
 */
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      error: 'GEMINI_API_KEY belum diatur di Environment Variables Vercel.'
    });
  }

  try {
    const { product, style } = req.body || {};
    if (!product || !String(product).trim()) {
      return res.status(400).json({ error: 'Nama produk wajib diisi.' });
    }

    const prompt = `Kamu adalah beauty & lifestyle content creator Indonesia.
Buatkan ide konten video pendek (TikTok/Reels/Shopee Video) untuk:
- Produk: ${String(product).trim()}
- Style Hook: ${String(style || 'Pertanyaan').trim()}

Balas HANYA dalam format JSON valid tanpa markdown fence dengan kunci persis berikut:
{
  "hook": "1 kalimat hook pembuka yang catchy",
  "vo": "Naskah voice over singkat 15-30 detik yang natural",
  "tos": "3-4 poin singkat teks on screen",
  "caption": "1 caption singkat menarik + 5 hashtag relevan"
}`;

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.8
          }
        })
      }
    );

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      return res.status(502).json({ error: 'Gagal menghubungi Gemini API', detail: errText });
    }

    const data = await geminiRes.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const parsed = JSON.parse(rawText);

    return res.status(200).json({
      ok: true,
      hook: parsed.hook || '',
      vo: parsed.vo || '',
      tos: parsed.tos || '',
      caption: parsed.caption || ''
    });
  } catch (err) {
    return res.status(500).json({ error: 'Terjadi kesalahan server', detail: String(err) });
  }
}
