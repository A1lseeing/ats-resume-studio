# folioAI — Universal Resume Studio & Job Discovery

A static, GitHub Pages-ready, multi-layer resume studio combining the strongest architectural patterns from `CV Builder`, `Reactive Resume`, `RenderCV`, and `Resume-Matcher`.

## Architecture (4 Layers + Account Vault)

1. **Layer 1 — Universal Resume & Cover Page Studio**:
   - 8 industrial & ATS-safe templates (`Swiss Precision`, `Classic Bordered`, `Modern Executive`, `Academic / RenderCV`, `Deedy Two-Column`, `Government / Federal`, `Freelance & Contract`, `Minimal ATS Mono`).
   - Toggleable & reorderable universal sections, unlimited Custom Sections, Canvas Passport Photo Cropper, Draw/Upload Signature Pad, Cover Letter Page builder, Auto-Fit 1-Page calibration, and clean Print/PDF, JSON, LinkedIn `.zip`, and Markdown export/import.
2. **Layer 2 — Job Description Matcher & Tailoring (Login Required)**:
   - Paste any Job Description for zero-cost deterministic ATS scoring, missing keyword chips, recommended section/template options, and diff-based AI tailoring with novel-number anti-hallucination guards.
3. **Layer 3 — In-App Job Discovery Hub**:
   - Pulls live listings from public APIs (`Remotive`, `Arbeitnow`, `Himalayas`, `Jobicy`, `The Muse`) plus optional BYOK connectors (`USAJOBS`, `Adzuna`, `JSearch`), filters inside the app, and allows saving/tracking jobs once signed in.
4. **Layer 4 — Multi-AI Free-Tier Failover Vault**:
   - Priority-ordered pool (`Gemini`, `Groq`, `Cerebras`, `OpenRouter :free`, `Mistral`, `GitHub Models`, local `Ollama`, custom OpenAI-compatible) with automatic failover on `429`/`402`/`5xx`/timeouts and an offline deterministic fallback.
5. **User Account & Email Verification Vault**:
   - Create Account sends a 6-digit email verification code (supports real inbox delivery via free **EmailJS** config or `VITE_EMAILJS_*` env vars, with an instant local fallback when unconfigured).
   - Signing in unlocks CV saving, job saving, and AI resume tailoring, with portable `.folioai.json` account backup export/import.

## Local Development

```bash
npm install
npm run dev
```

## Run Tests & Production Build

```bash
npm test
npm run build
```

## Deploy to GitHub Pages

Push this folder to a GitHub repository on `main`, then enable **Settings → Pages → Source: GitHub Actions**. The included `.github/workflows/deploy.yml` runs tests, builds `./dist`, and deploys automatically.
