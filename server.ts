import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import {
  generateExcelWorkbookBuffer,
  generateVectorPdfBuffer,
  type ExportPayload,
} from './server/exportEngine';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

function createGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '50mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'kx-express-server' });
  });

  app.post('/api/export/excel', async (req, res) => {
    try {
      const payload = req.body as ExportPayload;
      if (!payload || !Array.isArray(payload.orders)) {
        res.status(400).json({ error: 'Invalid orders payload for Excel export.' });
        return;
      }
      const buffer = await generateExcelWorkbookBuffer(payload);
      const dateStr = new Date().toISOString().slice(0, 10);
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="KX-Express-Krong-AreyKsat-${dateStr}.xlsx"`,
      );
      res.send(buffer);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to generate Excel workbook.';
      console.error('Excel export error:', message);
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/export/pdf', async (req, res) => {
    try {
      const payload = req.body as ExportPayload;
      if (!payload || !Array.isArray(payload.orders)) {
        res.status(400).json({ error: 'Invalid orders payload for PDF export.' });
        return;
      }
      const buffer = await generateVectorPdfBuffer(payload);
      const dateStr = new Date().toISOString().slice(0, 10);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="KX-Express-Krong-AreyKsat-${dateStr}.pdf"`,
      );
      res.send(buffer);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to generate PDF report.';
      console.error('PDF export error:', message);
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/import/parse-pdf', async (req, res) => {
    try {
      const { fileName, base64Pdf } = req.body as {
        fileName?: string;
        base64Pdf?: string;
      };

      if (!base64Pdf || typeof base64Pdf !== 'string') {
        res.status(400).json({ error: 'Missing PDF file payload.' });
        return;
      }

      const cleanBase64 = base64Pdf.includes(',')
        ? base64Pdf.split(',')[1]
        : base64Pdf;

      const ai = createGeminiClient();

      const systemInstruction = `You are a strict logistics data extraction engine for KX EXPRESS – Krong AreyKsat Branch (China Shipment Receiving to Cambodia).
Your job is to extract EVERY shipment row from the uploaded PDF document verbatim without altering or inventing any data.

CRITICAL RULES:
1. Keep Customer Name verbatim (including Khmer, Vietnamese, Chinese, or English characters). Never translate or normalize names.
2. Keep Phone Number verbatim (preserve leading zeros and spacing/formatting if present).
3. Keep Tracking Number verbatim.
4. Keep Date verbatim (convert to YYYY-MM-DD ONLY if unambiguously clear, otherwise preserve raw date string and set needsReviewReason if ambiguous).
5. Keep Amount in USD exact as written. Do NOT round, recalculate, or guess missing amounts. If unclear or missing, set amountUsd to null and set needsReviewReason.
6. Keep Status exact ('Delivered', 'Pending', 'Returned', 'Arrived', 'Ready for Pickup', 'Cancelled') if clearly stated. If missing or ambiguous, set status to '' and set needsReviewReason.
7. Keep original sequence number (No) exact if present; do NOT re-number rows.
8. Keep Notes and Payment to Company details verbatim if present.
9. NEVER merge two rows even if they share the same Customer Name or Phone Number. One customer can have multiple shipments and tracking numbers.
10. If ANY cell in a row is blurry, cut off, ambiguous, or missing required information (Customer Name, Tracking Number, Amount), do NOT guess—populate needsReviewReason explaining exactly what is unclear.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: 'application/pdf',
                data: cleanBase64,
              },
            },
            {
              text: `Extract all shipment order rows from this PDF (${fileName || 'uploaded.pdf'}). Return every single row in order as structured JSON.`,
            },
          ],
        },
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              rows: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    no: { type: Type.NUMBER, nullable: true },
                    date: { type: Type.STRING },
                    customerName: { type: Type.STRING },
                    phoneNumber: { type: Type.STRING },
                    trackingNumber: { type: Type.STRING },
                    amountUsd: { type: Type.NUMBER, nullable: true },
                    status: { type: Type.STRING },
                    notes: { type: Type.STRING },
                    paymentToCompany: { type: Type.STRING },
                    paymentToCompanyAmount: { type: Type.NUMBER, nullable: true },
                    needsReviewReason: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const rawText = (response.text ?? '{"rows":[]}').trim();
      const parsed = JSON.parse(rawText) as { rows?: unknown[] };
      res.json({
        fileName: fileName || 'uploaded.pdf',
        rows: Array.isArray(parsed.rows) ? parsed.rows : [],
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to parse PDF document.';
      console.error('PDF parse error:', message);
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KX Express server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
