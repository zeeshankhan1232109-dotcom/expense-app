export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    try {
        const body = typeof req.body === 'string'
            ? JSON.parse(req.body || '{}')
            : (req.body || {});

        const { prompt, image, mimeType } = body;
        const apiKey = process.env.GEMINI_API_KEY;

        if (!apiKey) {
            return res.status(500).json({ error: 'GEMINI_API_KEY not configured on server' });
        }

        if (!prompt && !image) {
            return res.status(400).json({ error: 'Prompt or image is required' });
        }

        const parts = [];
        if (prompt) {
            parts.push({ text: prompt });
        }

        if (image) {
            const cleanBase64 = typeof image === 'string' && image.includes(',')
                ? image.split(',')[1]
                : image;

            parts.push({
                inline_data: {
                    mime_type: mimeType || 'image/jpeg',
                    data: cleanBase64
                }
            });
        }

        const systemInstructionText = `You are the smart expense parser and receipt scanner for the user's Expense Tracker PWA.
The user may speak or type in Urdu, Roman Urdu, or English, or upload a receipt/bill/product image.
Understand:
1) Amount (number)
2) Best matching app category (Food & Drinks, Groceries, Transport & Fuel, Bills & Utilities, Shopping, Health, Entertainment, Travel, Other)
3) Short item/note description

Rules:
- Always respond ONLY in very short, natural English (never Hindi, Urdu, or Roman Urdu).
- Keep the spoken/popup message brief, typically 2-5 short English words.
- Examples:
  * "500 kharch kia chai pe" or "add 500 expense" -> "500 added"
  * "1200 petrol" -> "1200 added"
  * Receipt image showing total 2450 -> "2450 added"`;

        const models = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-flash-latest'];
        let lastError = null;

        for (const modelName of models) {
            const apiResponse = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`,
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        system_instruction: {
                            parts: [{ text: systemInstructionText }]
                        },
                        contents: [{ parts }],
                        generationConfig: {
                            temperature: 0.2,
                            maxOutputTokens: 180
                        }
                    })
                }
            );

            const data = await apiResponse.json();

            if (apiResponse.ok) {
                return res.status(200).json(data);
            }

            lastError = {
                status: apiResponse.status,
                message: data.error?.message || 'Gemini API error'
            };

            if (apiResponse.status !== 404) {
                break;
            }
        }

        return res.status(lastError?.status || 500).json({
            error: lastError?.message || 'Gemini API error'
        });

    } catch (error) {
        return res.status(500).json({ error: error.message || 'Internal server error' });
    }
}
