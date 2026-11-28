export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    try {
        const { prompt, image, mimeType } = req.body;
        const apiKey = process.env.GEMINI_API_KEY;

        if (!apiKey) {
            return res.status(500).json({ error: 'GEMINI_API_KEY not configured on server' });
        }

        const parts = [{ text: prompt }];
        if (image) {
            parts.push({
                inline_data: {
                    mime_type: mimeType || "image/jpeg",
                    data: image
                }
            });
        }

        const models = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-flash-latest'];
        let lastError = null;

        for (const modelName of models) {
            const apiResponse = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`,
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        contents: [{ parts }]
                    })
                }
            );

            const data = await apiResponse.json();

            if (apiResponse.ok) {
                return res.status(200).json(data);
            }

            lastError = { status: apiResponse.status, message: data.error?.message || 'Gemini API error' };
            if (apiResponse.status !== 404) {
                break;
            }
        }

        return res.status(lastError?.status || 500).json({ error: lastError?.message || 'Gemini API error' });

    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
}
