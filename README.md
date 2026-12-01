# Tracehandoff

Tracehandoff converts meeting notes into a reviewable handoff for student teams. Suggested commitments, decisions, and open questions appear beside an exact source excerpt. Reviewers can filter, revise, accept or reject proposals, preview a handoff, and export approved items as Markdown or JSON.

## Live demo

[Open Tracehandoff on GitHub Pages](https://derin-godson.github.io/tracehandoff/). The public demo runs the same default classifier in the browser. Notes stay in the current browser tab, and the demo needs no sign-in, API key or backend. Build this version with npm run build:pages and serve the generated docs/ folder. The optional Ollama integration is available in the local Node application.

## Run locally

Requires Node.js 22+ and npm.

```sh
npm ci
npm test
npm start
```

Open http://127.0.0.1:4173. Load the sample, extract the proposals, select a few, and export. The default mode uses an embedded Naive Bayes model trained on 49 synthetic examples. It also recognizes explicitly labelled lines. The model groups unlabelled lines using their wording and abstains when the top scores are too close. It handles English meeting notes, including short multi-sentence lines, and may miss or mislabel items. Named assignments and supported written deadlines are captured when possible. Relative deadlines remain unresolved and are preserved as written. Dates supplied for the meeting appear in exports but do not automatically resolve deadlines.

## Run with AI

Start an Ollama instance and pull a model, for example `ollama pull qwen2.5:3b`. Run `npm start` with `OLLAMA_MODEL=qwen2.5:3b` in the environment. Set `OLLAMA_HOST` if the model service listens somewhere other than `http://127.0.0.1:11434`. In PowerShell use `$env:OLLAMA_MODEL = 'qwen2.5:3b'` before running the start command. Configure only a model service you trust. Meeting notes can go to that service when AI mode is enabled. The status endpoint checks for the configured model, and malformed, unavailable, or timed-out model responses fall back to the server-side local classifier with a notice.

## Architecture

In the default mode, Wink classifies unlabelled lines locally. In optional LLM mode, the browser makes a same-origin request to an Express API. Helmet applies restrictive browser headers. The Ollama SDK sends the notes and a JSON Schema to the configured model, and Ajv independently validates the result. A deterministic evidence check checks the exact source offsets, drops missing or duplicate quotations, rejects type conflicts with explicit labels, and clears metadata that does not match supported evidence patterns. A human confirms each exported item. A matching excerpt cannot prove that the model's interpretation is correct, so the interface shows the quote and proposal together. Notes are held in memory for the request and the current browser view.

## Upstream components

- [Express](https://github.com/expressjs/express), MIT — HTTP routes, bounded JSON parsing, static assets.
- [Helmet](https://github.com/helmetjs/helmet), MIT — response security headers.
- [Ajv](https://github.com/ajv-validator/ajv), MIT — output schema validation.
- [Ollama JS](https://github.com/ollama/ollama-js), MIT — model client. The separate [Ollama runtime](https://github.com/ollama/ollama) serves the model.

- [Wink Naive Bayes](https://github.com/winkjs/wink-naive-bayes-text-classifier), MIT — embedded text classification.

The product interface, evidence filter, review workflow, and export are original to this project. Dependency releases and transitive versions are recorded in the npm lockfile. Check the chosen model's license before redistribution. Project source is licensed under MIT.

## Development disclosure

OpenAI Codex assisted with design, implementation, tests, and documentation during the hackathon sprint. The external components are listed above, with exact dependency versions in the lockfile. esbuild packages the static demo, and jsdom runs frontend workflow tests.

## Deployment

The Dockerfile exposes port 4173. Deploy it behind TLS with access controls and request rate limits, and use a reachable model service. Keep the service private until deployment approval. An anonymous public model endpoint would require additional abuse controls. The app has no accounts or durable storage.

## Review and privacy

Source edits discard all proposals and approvals. Edits to proposal wording preserve the quote and require approval again. Rejected items can be restored for review. Only accepted items appear in previews and exports. The public build does not call an inference API, persist notes, or ship analytics. In Node mode the browser posts notes to its API, which may forward them to the configured Ollama provider. No model accuracy or production load claim is made.

## Roadmap

Evaluate classifier behavior on consented, anonymized meeting notes before tuning thresholds. Consider surfaced conflict pairs and a follow-up checklist after validating review behavior. Multi-meeting history, uploads, transcripts, collaboration and cloud accounts require separate privacy and scope decisions.
