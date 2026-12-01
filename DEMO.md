# Zyrelyx technical walkthrough

Use the approved deployment after release. Until then, use a local build.

## Recording script

- **0:00–0:20.** “Student teams leave meetings with decisions, commitments and open questions scattered through notes. Tracehandoff makes those items reviewable before anyone shares them.”
- **0:20–0:50.** Open the workspace, load the robotics sample and extract. Show the three categories, the original excerpt, the tentative line that was skipped, and the action with missing ownership and deadline.
- **0:50–1:20.** Filter to actions, accept the useful item, reject another, and edit an item’s wording. Show that its original excerpt stays intact and the edit needs fresh approval.
- **1:20–1:50.** Change the notes and show that approvals and export disappear. Re-extract, approve selected items, open the Markdown preview, and download.
- **1:50–2:15.** Explain that the public demo processes notes in the current tab. Show the repository diagram and explain the optional Ollama adapter, timeouts and server-side fallback.
- **2:15–2:30.** Explain the limits. The local classifier is provisional, relative dates are preserved as written, and the reviewer makes the final call.

## Slides

1. Problem and audience. Show how a student team loses decisions and ownership in raw notes.
2. One working example. Show original notes, source spans, and a reviewed handoff.
3. Architecture. Show browser-side extraction and the optional server route as two paths.
4. Verification and limitations. Show the test coverage and the measured fixture, with the live app and source URLs.

## Questions a judge could ask

- **What proves a suggestion is grounded?** The excerpt must match the original notes at its exact offsets. Evidence matching does not verify the proposed interpretation, so export requires acceptance.
- **Where do notes go?** The public build processes in the browser. The optional Node app sends notes to its API and may send them to the configured Ollama service.
- **How is missing metadata handled?** Missing values are explicit, and recognized relative deadlines remain unresolved. No calendar date is inferred.
- **How was accuracy measured?** The regression fixtures cover named scenarios. They do not estimate real-world accuracy.
- **What happens if Ollama fails?** The Node API returns a local classifier result with a fallback notice.

## Final checklist

- Open the app in a clean browser session and use synthetic notes.
- Check audio, zoom and readability. Record a real run and keep the original file.
- Verify the video, source and deployment links from a signed-out browser.
- Add actual participant details and confirm the entry rules before final submission.
- Obtain separate approval before submitting on Devpost.
