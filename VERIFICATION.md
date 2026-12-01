# Polish release verification

## Baseline and scope

The release was developed on the local branch polish/evidence-review from public commit ea0fe3f. The five original tests passed before edits. The audit found that unlabelled notes lost useful metadata, evidence checks lacked source offsets, review had a single checkbox state, export had one format, and an invalid Ollama response returned an error without a fallback. The browser-first architecture, backend setup and Pages publishing folder were retained.

## Verification

- The complete suite passed 10 tests. It covers extraction categories and abstention, exact offsets and CRLF, duplicate and wrong-label evidence, metadata grounding, length and malformed input, mock model status and failure, and HTTP integration.
- The production browser entry was bundled and run in jsdom with fetch disabled. The test covered filtered bulk acceptance, clearing approvals, rejection and restoration, wording edits, HTML text safety, accepted-only Markdown and JSON, dates, filenames, stale invalidation, re-extraction and clear.
- Brave local preview showed the landing page at narrow and wide effective widths. In the workspace, the sample produced four proposals, skipped one tentative line, showed the unresolved relative deadline and missing metadata, and excluded a rejected item from the export preview.
- A 12,000-character synthetic background fixture was extracted 100 times after 20 warm-ups in Node 22 on the development machine. Median was 2.10 ms and p95 was 2.38 ms. This measures only local extraction on that fixture. The generated JavaScript bundle was approximately 21 KB uncompressed.
- No real Ollama runtime or Docker executable was available. Ollama behavior was exercised through test doubles. The timer is configured for 45 seconds; the timeout test simulates its resulting error. Physical-device and cross-browser testing remain pending.
- No new runtime dependencies were introduced. npm audit reported zero known vulnerabilities. The public demo makes no model requests, contains no analytics, and does not persist meeting notes. The server uses Helmet, bounded input and a concurrency cap. Metadata and evidence checks remain heuristic for unlabelled text.

## Rubric review

| Criterion | Strength | Limitation |
| --- | --- | --- |
| Engineering depth (35%) | Browser-side model, evidence offsets, structured model validation and fallback | Live Ollama and Docker unverified |
| Originality (25%) | Evidence-preserving edits, explicit review decisions and source-bound export | No formal comparison with competing tools |
| Utility and scalability (25%) | Student-team handoff workflow and no shared inference server in the browser build | Small synthetic training and regression sets. No field accuracy measurement |
| Execution and demo clarity (15%) | Working local browser build, tested workflow, documentation and demo script | The new release awaits approval. Walkthrough video and team details remain pending |

The weights appear in the [Devpost overview](https://zyrelyx-global-ai-hackathon.devpost.com/). The separate Judging Criteria panel still says it will be finalized soon. Check the [official rules](https://zyrelyx-global-ai-hackathon.devpost.com/rules) and use the actual team details.

## Release plan

After approval, push the dedicated branch to Derin-Godson/tracehandoff and fast-forward production main after confirming it still points to the expected base. GitHub Pages builds main from docs/. Verify the Actions result and compare the served assets with the release, then repeat the sample workflow at the public URL. Public deployment updates what existing visitors and judges see. Devpost submission requires separate approval.

Use DEMO.md to record the actual walkthrough and prepare slides. Only the entrant can provide authentic narration, participant details and any required personal authorization.
