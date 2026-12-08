# Zap-pro Landing Website

A responsive static landing page for Zap-pro, styled from the supplied dark editorial design reference:
- Near-black background (`#050505`)
- Orange accent (`#FF4500`)
- Inter + Playfair Display typography
- Noise overlay, orbital atmosphere, reveal animations and editorial card layouts
- Google-Form-style required creator intake form
- Two separate PDF result cards after submission

## Project files

- `index.html` — page structure and required form
- `assets/styles.css` — responsive design and animations
- `assets/app.js` — form validation, POST request, response parsing and PDF download cards
- `config.js` — the n8n webhook URL

## Deploy on Vercel

1. Extract the ZIP.
2. Create a new Vercel project and upload/connect this folder as a static project.
3. Framework preset: **Other**.
4. Build command: leave blank.
5. Output directory: `.` (project root).
6. Deploy.

## Deploy on Render

1. Create a **Static Site**.
2. Connect the repository or upload the extracted project.
3. Build command: leave blank.
4. Publish directory: `.`.
5. Deploy.

## n8n webhook

The frontend now sends requests to `https://n8nabhi78.app.n8n.cloud/webhook/scripter`. The URL is stored in `config.js`; change it there if your n8n webhook path changes.

The page submits **one POST request per form submission** to the webhook endpoint, requesting both PDF outputs together:
- `viral_scripts`
- `production_guide`

The request is `multipart/form-data` and includes the uploaded video plus the original n8n form field names and normalized aliases. It includes topic, target format, brand voice (plus the legacy `Brand value ` field for workflow compatibility), duration, language, target audience, follower count, and `output_type=both`. The two video form keys are intentionally duplicated for compatibility with the supplied n8n workflow.

### Required n8n response

For the page to show both separate download cards, configure the final n8n response to return JSON containing both PDFs as URLs or base64 data. Recommended setup: upload each generated PDF to a file-storage service (for example Google Drive with suitable download access), collect both file URLs into one item, then return that item from `Respond to Webhook`. The frontend accepts common aliases, including:

```json
{
  "status": "success",
  "viral_scripts_pdf": {
    "url": "https://example.com/viral-scripts.pdf",
    "filename": "Viral-Scripts.pdf"
  },
  "production_guide_pdf": {
    "url": "https://example.com/production-guide.pdf",
    "filename": "Production-Editing-Guide.pdf"
  }
}
```

Base64 also works:

```json
{
  "viral_scripts_pdf": {
    "base64": "JVBERi0xLjc...",
    "filename": "Viral-Scripts.pdf",
    "mimeType": "application/pdf"
  },
  "production_guide_pdf": {
    "base64": "JVBERi0xLjc...",
    "filename": "Production-Editing-Guide.pdf",
    "mimeType": "application/pdf"
  }
}
```

An array form is also supported:

```json
{
  "pdfs": [
    {
      "name": "Viral Scripts PDF",
      "url": "https://example.com/viral-scripts.pdf"
    },
    {
      "name": "Production & Editing Guide",
      "url": "https://example.com/production-guide.pdf"
    }
  ]
}
```

### CORS and n8n

Because this is a static frontend, the n8n Webhook node must allow the deployed website origin. For quick testing, `*` can be used; for production, restrict it to your Vercel/Render domain. The webhook must accept **POST** and the workflow must finish with a `Respond to Webhook` node that returns both PDF outputs in the JSON format above.

The website does not include Gemini, PDFShift, or other API keys. Keep those secrets in n8n credentials/environment variables. Do not paste private API keys into `config.js`.

## Important workflow note

The supplied workflow PDF shows separate PDF-generation branches for scripts and the production guide. A single HTTP response cannot deliver two independent PDF binary attachments as two separate downloads. Upload both generated PDFs first, then merge/set their URLs into one item and return the JSON response shown above. In the `Respond to Webhook` node choose `Respond With: JSON`, response code `200`, and return `viral_scripts_pdf` and `production_guide_pdf` as URL strings or objects containing `url` and `filename`. The website will then show two separate download cards. If you want one direct binary response instead, combine both PDFs into a ZIP and respond with a single binary file; that is a different frontend response flow.

## Form fields

All fields are required:
- Video upload
- Topic
- Target format: Reel, Story, IGTV, Post
- Brand voice: Professional, Casual, Trendy, Educational
- Timing duration
- Language
- Target audience
- Current followers
