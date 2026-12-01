# Verification and release review

Tracehandoff is a working local prototype. Its original frontend presents meeting notes and evidence-backed review side by side, stacks them on narrow screens, and exports only selected proposals. Its default English-language classifier runs inside the application. An optional Ollama adapter accepts structured model output and validates it before review.

## Test coverage

- Ajv rejects malformed output. The evidence check drops fabricated and duplicate quotations and clears unsupported owner and deadline strings.
- An Ollama test double verifies the SDK request and response contract. A real Ollama runtime and model were unavailable in this environment.
- A live loopback HTTP test serves the page and assets, checks response headers, rejects invalid input, and extracts the sample.
- Five unseen example lines verify decision, action, and question classification and two abstentions. This small fixture is a regression check and does not estimate real-world accuracy.
- A jsdom test exercises loading the sample, extraction, selecting items, reading the actual Markdown Blob, and discarding stale proposals after an edit.
- The desktop browser could not reach the standalone local server. Visual layout and responsive behavior remain unverified in a real browser.
- The Dockerfile is prepared. Image build and hosting are unverified.

## Release scope

Proposed public GitHub repository: tracehandoff. The source, UI assets, npm manifests, tests, Docker configuration, documentation and proposed MIT license belong in the release. Installed dependencies and environment files are excluded. Verify the destination owner and whether a same-name repository already exists before pushing.

To finish the hackathon entry, verify a live hosted build in a real browser, record a walkthrough following DEMO.md, and attach the hosted build, source repository and video links in the Devpost form. If you record the walkthrough, open the hosted app, narrate the workflow, and show the final export on screen. A public GitHub push makes the code and commit history visible under the chosen license. Publishing the app, posting the video and submitting on Devpost require separate approval.

Devpost destination: https://zyrelyx-global-ai-hackathon.devpost.com/
