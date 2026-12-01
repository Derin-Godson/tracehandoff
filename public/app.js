const staticMode = typeof TRACEHANDOFF_STATIC !== 'undefined' && TRACEHANDOFF_STATIC;
const get = (id) => document.getElementById(id);
const notes = get('notes'), results = get('results'), extract = get('extract'), download = get('download');
const sample = [
  'Sprint planning · Student robotics club',
  'Decision: Keep the workshop on campus so the team can share equipment.',
  'Action: Book the electronics lab | Owner: Mina | Due: Friday',
  'Action: Draft the first-time attendee checklist',
  'Question: Can the venue provide spare batteries?',
  'The team discussed several delivery options but made no other commitments.'
].join('\n');
let proposals = [];
function sync() {
  get('count').textContent = notes.value.length.toLocaleString() + ' / 12,000';
  extract.disabled = !notes.value.trim() || notes.disabled;
  download.disabled = !proposals.some((item) => item.selected);
}
function line(tag, value, className) {
  const element = document.createElement(tag);
  element.textContent = value;
  if (className) element.className = className;
  return element;
}
function render() {
  results.replaceChildren();
  get('summary').textContent = proposals.length + ' grounded proposals';
  if (!proposals.length) {
    results.append(line('p', 'No supported decisions, actions, or questions were found.'));
    return;
  }
  for (const item of proposals) {
    const card = document.createElement('article');
    card.className = 'card';
    const label = document.createElement('label');
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = item.selected;
    checkbox.onchange = () => { item.selected = checkbox.checked; sync(); };
    label.append(checkbox, line('strong', item.title));
    card.append(line('div', item.kind, 'kind'), label);
    if (item.kind === 'action') {
      card.append(line('p', 'Owner: ' + (item.owner || 'Unassigned') + ' · Due: ' + (item.due || 'Unspecified'), 'meta'));
    }
    card.append(line('blockquote', item.quote));
    results.append(card);
  }
}
notes.oninput = () => {
  if (proposals.length) {
    proposals = [];
    results.replaceChildren(line('p', 'Notes changed. Extract a fresh handoff.'));
    get('summary').textContent = 'Review the draft from the current notes.';
    get('status').textContent = '';
  }
  sync();
};
get('sample').onclick = () => { notes.value = sample; notes.oninput(); notes.focus(); };
extract.onclick = async () => {
  notes.disabled = true;
  get('sample').disabled = true;
  proposals = [];
  results.replaceChildren(line('p', 'Checking the notes for supporting evidence…'));
  get('status').textContent = 'Extracting…';
  sync();
  try {
    let report;
    if (staticMode) {
      const {extractLocally} = await import('../local-extract.mjs');
      report = extractLocally(notes.value);
    } else {
      const response = await fetch('/api/extract', {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify({notes: notes.value})
      });
      report = await response.json();
      if (!response.ok) throw new Error(report.error);
    }
    proposals = report.items.map((item) => ({...item, selected: false}));
    render();
    get('status').textContent = report.status;
  } catch (error) {
    results.replaceChildren(line('p', 'Extraction failed. You can retry with the same notes.'));
    get('status').textContent = error.message;
  } finally {
    notes.disabled = false;
    get('sample').disabled = false;
    sync();
  }
};
download.onclick = () => {
  const clean = (value) => value.replace(/[\r\n]+/g, ' ').replace(/[&<>]/g, (char) => ({'&':'&amp;','<':'&lt;','>':'&gt;'}[char]));
  const escape = (value) => clean(value).replace(/[\\`*_{}\[\]()#+.!|~]/g, '\\$&');
  const draft = proposals.filter((item) => item.selected).map((item) => {
    const details = item.kind === 'action' ? ' · Owner: ' + escape(item.owner || 'Unassigned') + ' · Due: ' + escape(item.due || 'Unspecified') : '';
    return '- **' + item.kind + '** · ' + escape(item.title) + details + '\n  > ' + escape(item.quote);
  });
  const url = URL.createObjectURL(new Blob(['# Meeting handoff\n\n' + draft.join('\n\n') + '\n'], {type: 'text/markdown'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'meeting-handoff.md';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  get('status').textContent = 'Selected proposals exported.';
};
if (!staticMode) fetch('/api/status').then((r) => r.json()).then(({model}) => {
  get('mode').textContent = model ? 'AI extraction configured' : 'Local ML classifier';
}).catch(() => { get('mode').textContent = 'Service unavailable'; });
sync();
