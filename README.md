# NYAYA AI — VS Code starter project

This is a runnable React/Vite frontend with a small Express API. It uses the approved dark navy + electric blue theme.

## Requirements
- Node.js 20 or later (LTS recommended)
- VS Code
- Internet connection for installing packages and first-time OCR language data

## 1. Open the project
Extract `nyaya-ai-vscode.zip`, then open the extracted `nyaya-ai-vscode` folder in VS Code.

## 2. Install dependencies
Open VS Code Terminal → New Terminal and run:

```bash
npm install
```

## 3. Start the frontend
In terminal 1:

```bash
npm run dev
```

Open the localhost address shown by Vite (normally http://localhost:5173).

## 4. Start the backend API
Open a second VS Code terminal:

```bash
npm run server
```

The API runs at http://localhost:3001. The Vite development server proxies `/api` requests to it.

## 5. Enable Gemini AI (optional, required for real AI simplification and document Q&A)
1. Copy `.env.example` to a new file named `.env` in the project root.
2. Add your Gemini API key after `GEMINI_API_KEY=`.
3. Keep the key only in `.env`. Never put it in React code or a `VITE_` variable.
4. Restart `npm run server`.

Without a key, upload and text extraction still work, but AI calls show a clear configuration message.

## What works in this starter
- Dark blue dashboard and responsive navigation
- PDF text extraction using PDF.js
- Image OCR using Tesseract.js (English)
- Gemini-powered simplification and document Q&A when configured
- Browser text-to-speech for generated explanation
- Download explanation as a text file
- QR code encodes the explanation text

## Important limitations
- This is a local development starter, not a production legal service.
- Translation is requested from Gemini in the chosen language; a separate translation provider is not connected.
- The QR code contains the explanation text. It does NOT host or play an audio file from a remote location.
- Bail reminders and history are stored only in this browser's local storage.
- Authentication, Supabase database/storage, role-based access, and cloud audio hosting are not configured yet.
- Do not test with real confidential prisoner/case documents. Use fictional or anonymized samples.
- AI output is not legal advice and must be checked by a qualified lawyer.

## Troubleshooting
- If `npm` is not found, install Node.js LTS and restart VS Code.
- If the API does not respond, ensure `npm run server` is running in a second terminal.
- If the browser shows a blank page, check the VS Code terminal and browser console for the first error.
- If a PDF is scanned, upload a clear JPG/PNG page for OCR in this starter.
