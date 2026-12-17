# FORGE.CV — Universal Industrial Resume Studio & Job Radar

A static, GitHub Pages-ready, multi-layer resume studio combining the strongest architectural patterns from `CV Builder`, `Reactive Resume`, `RenderCV`, and `Resume-Matcher`.

## Architecture (4 Layers)

1. **Layer 1 — Universal Resume Studio**:
   - 8 industrial & ATS-safe templates (`Swiss Precision`, `Classic Bordered`, `Modern Executive`, `Academic / RenderCV`, `Deedy Two-Column`, `Government / Federal`, `Freelance & Contract`, `Minimal ATS Mono`).
   - Toggleable & reorderable universal sections (Summary, Work/Contract/Gov Experience, Education, Skills, Projects, Certifications, Awards, Publications, Volunteering, Languages, References, Declaration, plus unlimited Custom Sections).
   - Built-in Canvas Passport Photo Cropper (drag + zoom), Draw/Upload Signature Pad, Undo/Redo, Auto-Fit 1-Page Calibration, and clean Print/PDF, JSON, LinkedIn `.zip`, and Markdown export/import.
2. **Layer 2 — Job Description Matcher & Tailoring**:
   - Paste any Job Description for zero-cost deterministic ATS scoring (Keywords, Skills, Title, Completeness, Dates), missing keyword chips, recommended section/template options, and diff-based AI tailoring with novel-number anti-hallucination guards.
3. **Layer 3 — Job Opportunity Radar**:
   - Pulls live listings from public APIs (`Remotive`, `Arbeitnow`, `Jobicy`, `The Muse`) plus optional BYOK connectors (`USAJOBS` Federal Gov, `Adzuna`, `JSearch` RapidAPI for LinkedIn/Indeed), scores every listing against your resume, provides pre-filled launchers for LinkedIn, Indeed, Naukri, Upwork, Freelancer, Contra, USAJOBS, and India NCS, and includes an Application Tracker.
4. **Layer 4 — Multi-AI Free-Tier Failover Vault**:
   - Priority-ordered pool (`Gemini`, `Groq`, `Cerebras`, `OpenRouter :free`, `Mistral`, `GitHub Models`, local `Ollama`, custom OpenAI-compatible).
   - Automatic failover on `429` rate limits, `402` quota exhaustion, `5xx`, or timeouts (`>16s`), with `jsonrepair` extraction and an offline deterministic fallback.
   - Keys stay strictly in browser `localStorage` — never committed to GitHub.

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
