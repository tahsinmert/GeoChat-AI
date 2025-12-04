<div align="center">
  <h1>GeoChat AI 🌍</h1>
  <p>
    An interactive map-first chat experience powered by Google Gemini.<br/>
    Ask questions, get AI answers, and explore the world visually.
  </p>
</div>

<div align="center">
  <video src="GeoChat AI.mp4" controls width="100%" style="max-width: 800px; border-radius: 8px;">
    Your browser does not support the video tag.
  </video>
</div>

---

### Overview

GeoChat AI is a small experimental app where I play with the idea of **location-aware conversations**.  
You chat in a normal text interface, and the app can:

- **Show geographic locations** mentioned in the conversation on an interactive map
- **Respond with AI-generated messages** using Google Gemini
- Keep a **clean, minimal UI** focused on the map and the conversation

The project is intentionally kept lightweight so it’s easy to read, tweak, and deploy.

---

### Tech Stack

- **Framework**: React (with Vite)
- **Language**: TypeScript
- **Map UI**: Custom `Map` component (no heavy GIS framework on top)
- **AI**: Google Gemini (via the `@google/generative-ai` SDK in `services/gemini.ts`)

---

### Getting Started

#### 1. Prerequisites

- **Node.js** (LTS version is fine, e.g. ≥ 18)
- A **Google Gemini API key**

#### 2. Install dependencies

```bash
npm install
```

#### 3. Configure environment variables

Create a file named `.env.local` in the project root (same level as `package.json`) and add your Gemini key:

```bash
GEMINI_API_KEY=your_gemini_api_key_here
```

Make sure you keep this file **out of version control** (it should be in `.gitignore`).

#### 4. Run the app in development

```bash
npm run dev
```

Then open the URL printed in the terminal (usually `http://localhost:5173`).

---

### Project Structure (Short Version)

- `App.tsx` – Main app shell; wires together chat and map UI
- `components/Map.tsx` – Map rendering & interaction logic
- `components/ChatMessage.tsx` – Simple presentational component for individual messages
- `services/gemini.ts` – Gemini client and helper(s) for talking to the API
- `types.ts` – Shared TypeScript types used across the app

The structure is intentionally small so I can iterate quickly without over‑engineering.

---

### How I Use the App

Typical flow:

1. Type a message in the chat panel (e.g. “Show me popular tourist spots in Tokyo”).
2. The request is sent to **Gemini** via `services/gemini.ts`.
3. The AI responds; the UI:
   - Renders the response in the chat area
   - (Optionally) updates the map to focus on relevant coordinates if present

Because this is an experimental playground, the “protocol” between the AI and the map is easy to change:
you can adjust how locations are extracted or formatted inside the TypeScript code and prompt.

---

### Customization Ideas

Some things I consider easy to extend:

- **Change the map provider or tiles**
- **Tune Gemini prompts** for different domains (travel, history, education, etc.)
- Add **filters** (time period, category of places, etc.)
- Persist conversations (e.g. using localStorage or a simple backend)

This repo is mainly a sandbox for experimenting, so don’t be surprised if I keep refactoring bits of it.

---

### Deployment

Right now I mainly run this locally while iterating.  
Because it’s a standard Vite + React app, deployment is straightforward:

```bash
npm run build
```

Then host the static `dist` folder on any static host (Vercel, Netlify, etc.).  
Remember to configure your **`GEMINI_API_KEY`** in a secure way on your hosting provider.

---

### Notes

- This is not a production‑grade product; it’s a **personal playground** for map + AI ideas.
- Feel free to fork it and adapt it for your own use cases.

If you have suggestions or cool use cases, I’m always happy to iterate further. 🚀

