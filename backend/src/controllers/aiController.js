const buildFallbackContent = (title, category) => {
  const cleanTitle = title.trim();
  const cleanCat = (category || "General").trim();
  const slugWords = cleanTitle
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .split(/\s+/)
    .filter(Boolean);

  const tags = Array.from(
    new Set([
      ...slugWords.slice(0, 4),
      cleanCat.toLowerCase().replace(/\s+/g, "-"),
      "trending",
      "best-value",
    ])
  ).slice(0, 6);

  const description = `${cleanTitle} is a reliable ${cleanCat} choice designed for everyday performance, durability, and strong value. Ideal for buyers looking for practical features and consistent quality.`;

  return { description, tags, source: "smart-fallback" };
};

export const generateProductCopy = async (req, res) => {
  try {
    const { title, category, notes } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "Product title is required to generate AI description.",
      });
    }

    const geminiKey = process.env.GEMINI_API_KEY;

    if (geminiKey) {
      const prompt = `You are an e-commerce copywriter. Generate a concise, persuasive product description (2-3 sentences, plain text) and 5 short lowercase tags for:
Title: ${title.trim()}
Category: ${(category || "General").trim()}
Extra Notes: ${(notes || "None").trim()}

Respond ONLY in valid JSON format with keys "description" (string) and "tags" (array of strings).`;

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
          }),
        }
      );

      if (response.ok) {
        const data = await response.json();
        const rawText =
          data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
        const cleanedJson = rawText
          .replace(/```json|```/gi, "")
          .trim();

        try {
          const parsed = JSON.parse(cleanedJson);
          if (parsed.description) {
            return res.status(200).json({
              success: true,
              description: String(parsed.description).trim(),
              tags: Array.isArray(parsed.tags) ? parsed.tags : [],
              source: "gemini",
            });
          }
        } catch {
          if (cleanedJson) {
            const fallback = buildFallbackContent(title, category);
            return res.status(200).json({
              success: true,
              description: cleanedJson,
              tags: fallback.tags,
              source: "gemini-text",
            });
          }
        }
      }
    }

    const fallback = buildFallbackContent(title, category);
    return res.status(200).json({
      success: true,
      ...fallback,
    });
  } catch (error) {
    console.error("AI generate error:", error);
    const fallback = buildFallbackContent(
      req.body?.title || "Product",
      req.body?.category || "General"
    );
    return res.status(200).json({
      success: true,
      ...fallback,
    });
  }
};