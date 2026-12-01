const staticMode = typeof TRACEHANDOFF_STATIC !== 'undefined' && TRACEHANDOFF_STATIC;
const get = (id) => document.getElementById(id);
const notes = get('notes'), results = get('results'), extract = get('extract');
const download = get('download'), preview = get('preview'), status = get('status');
const kinds = {decision:'Decisions',action:'Action items',question:'Open questions'};
const singular = {decision:'Decision',action:'Action item',question:'Open question'};
const sample = [
  'Decision: Keep the workshop on campus so the team can share equipment.',
  'Action: Book the electronics lab | Owner: Mina | Due: Friday',
  'Action: Draft the first-time attendee checklist',
  'Question: Can the venue provide spare batteries?',
  'Maybe we could order a second kit if the budget allows.'
].join('\n');
let proposals = [], source = '', busy = false;
const current = () => source === notes.value;
const approved = () => current() ? proposals.filter((item) => item.state === 'accepted') : [];
const visible = () => proposals.filter((item) => !get('filter').value || item.kind === get('filter').value);

function sync() {
  const length = notes.value.length;
  get('count').textContent = length.toLocaleString() + ' / 12,000';
  extract.disabled = busy || !notes.value.trim() || length > 12000;
  download.disabled = preview.disabled = busy || !approved().length;
  get('review-tools').hidden = !proposals.length;
  get('accept-visible').disabled = !visible().some((item) => item.state === 'pending');
  get('deselect').disabled = !approved().length;
  if (proposals.length) {
    const rejected = proposals.filter((item) => item.state === 'rejected').length;
    get('summary').textContent = approved().length + ' accepted · ' + rejected + ' rejected · ' +
      (proposals.length - approved().length - rejected) + ' to review';
  }
}

function element(tag, value, className) {
  const node = document.createElement(tag);
  if (value) node.textContent = value;
  if (className) node.className = className;
  return node;
}

function render(focus) {
  results.replaceChildren();
  if (!visible().length) results.append(element('p', 'No proposals match this view.', 'empty'));
  for (const item of visible()) {
    const card = element('article', '', 'card');
    card.dataset.state = item.state;
    const badge = element('span', singular[item.kind], 'kind');
    badge.dataset.kind = item.kind;
    const state = {pending:'Needs review', accepted:'Accepted', rejected:'Rejected'};
    const top = element('div', '', 'card-top');
    top.append(badge, element('span',state[item.state] + ' · ' + (item.origin || 'Model proposal'),'badge'));
    const label = element('label');
    const checkbox = element('input');
    checkbox.type = 'checkbox';
    checkbox.checked = item.state === 'accepted';
    checkbox.disabled = item.state === 'rejected';
    checkbox.onchange = () => { item.state = checkbox.checked ? 'accepted' : 'pending'; render([item,'accept']); };
    label.append(checkbox, element('strong',item.title));
    card.append(top,label);
    if (item.kind === 'action') {
      const due = item.due ? item.due + (relative(item.due) ? ' (relative, unresolved)' : '') : 'Unspecified';
      card.append(element('p','Owner: ' + (item.owner || 'Unassigned') + ' · Due: ' + due,'meta'));
    }
    const quote = element('blockquote',item.quote);
    card.append(quote);
    const actions = element('div','','controls');
    const edit = element('button','Edit wording','subtle');
    const reject = element('button',item.state === 'rejected' ? 'Restore for review' : 'Reject','quiet');
    edit.disabled = item.state === 'rejected';
    edit.onclick = () => {
      const field = element('input');
      field.maxLength = 180;
      field.value = item.title;
      field.setAttribute('aria-label','Proposal wording');
      const save = element('button','Save wording','subtle');
      const cancel = element('button','Cancel','quiet');
      save.onclick = () => {
        if (!field.value.trim()) { field.setCustomValidity('Enter proposal wording.'); field.reportValidity(); return; }
        item.title = field.value.trim();
        item.state = 'pending';
        render([item,'edit']);
      };
      field.oninput = () => field.setCustomValidity('');
      cancel.onclick = () => render([item,'edit']);
      actions.replaceChildren(field,save,cancel);
      field.focus();
    };
    reject.onclick = () => {
      item.state = item.state === 'rejected' ? 'pending' : 'rejected';
      render([item,'reject']);
    };
    actions.append(edit,reject);
    card.append(actions);
    results.append(card);
    if (focus?.[0] === item) ({accept:checkbox,edit,reject}[focus[1]]).focus({preventScroll:true});
  }
  sync();
}

function invalidate() {
  proposals = [];
  source = '';
  const dialog = get('export-dialog');
  if (dialog.open) dialog.close();
  get('export-text').textContent = '';
  get('summary').textContent = 'Extract a handoff from the current notes.';
  results.replaceChildren(element('p', notes.value.trim() ? 'Notes changed. Extract a fresh handoff.' : 'Add meeting notes to begin.', 'empty'));
  status.textContent = notes.value.length > 12000 ? 'Use 12,000 characters or fewer.' : '';
  sync();
}

notes.oninput = invalidate;
get('sample').onclick = () => {
  notes.value = sample;
  get('meeting-title').value = 'Robotics club workshop';
  get('meeting-date').value = '';
  invalidate();
  notes.focus();
};
get('clear').onclick = () => {
  notes.value = get('meeting-title').value = get('meeting-date').value = '';
  invalidate();
  notes.focus();
};
get('filter').onchange = () => render();
get('accept-visible').onclick = () => {
  for (const item of visible()) if (item.state === 'pending') item.state = 'accepted';
  render();
};
get('deselect').onclick = () => {
  for (const item of approved()) item.state = 'pending';
  render();
};

extract.onclick = async () => {
  if (busy || extract.disabled) return;
  const snapshot = notes.value;
  busy = notes.disabled = get('sample').disabled = get('clear').disabled = true;
  proposals = [];
  source = '';
  results.replaceChildren(element('p','Checking the notes for supporting evidence…','empty'));
  status.textContent = 'Extracting…';
  sync();
  try {
    let report;
    if (staticMode) {
      const {extractLocally} = await import('../local-extract.mjs');
      report = extractLocally(snapshot);
    } else {
      const response = await fetch('/api/extract', {
        method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({notes:snapshot})
      });
      report = await response.json();
      if (!response.ok) throw new Error(report.error);
    }
    if (snapshot !== notes.value) { invalidate(); return; }
    source = snapshot;
    proposals = report.items.filter((item) => Number.isInteger(item.start) &&
      snapshot.slice(item.start,item.end) === item.quote).map((item) => ({...item,state:'pending'}));
    get('filter').value = '';
    render();
    if (!proposals.length) get('summary').textContent = 'No proposals found.';
    status.textContent = report.status;
  } catch {
    get('summary').textContent = 'Extraction failed';
    results.replaceChildren(element('p','Extraction failed. You can retry with the same notes.','empty'));
    status.textContent = 'The extraction service did not return a usable result.';
  } finally {
    busy = notes.disabled = get('sample').disabled = get('clear').disabled = false;
    sync();
  }
};

function relative(due) {
  return /^(?:today|tomorrow|next\b|this\b|end of\b|(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)$)/i.test(due);
}

function escapeMarkdown(value) {
  return value.replace(/[\r\n]+/g,' ').replace(/[&<>]/g,(char) => ({'&':'&amp;','<':'&lt;','>':'&gt;'}[char]))
    .replace(/[\\*_{}\[\]()#+.!|~>\x60]/g,'\\$&');
}

function exportFile() {
  const items = approved().map(({kind,title,quote,owner,due,start,end}) => ({
    kind,title,evidence:quote,sourceRange:{start,end},reviewStatus:'accepted',
    ...(kind === 'action' ? {owner:owner || null,deadline:due || null,
      deadlineStatus:!due ? 'missing' : relative(due) ? 'relative-unresolved' : 'as-written'} : {})
  }));
  if (!items.length) { if (!current()) invalidate(); return null; }
  const title = get('meeting-title').value.trim() || 'Meeting handoff';
  const date = get('meeting-date').value;
  const counts = Object.keys(kinds).map((kind) => items.filter((item) => item.kind === kind).length);
  const summary = Object.keys(kinds).map((kind,index) => counts[index] + ' ' + (counts[index] === 1 ? singular[kind] : kinds[kind]).toLowerCase()).join(', ');
  const format = get('format').value;
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,55) || 'meeting-handoff';
  const name = slug + (date ? '-' + date : '') + '.' + format;
  if (format === 'json') return {name,type:'application/json',text:JSON.stringify({title,date:date || null,summary,items},null,2) + '\n'};
  const sections = Object.entries(kinds).flatMap(([kind,heading]) => {
    const picked = items.filter((item) => item.kind === kind);
    if (!picked.length) return [];
    return ['## ' + heading,'',...picked.flatMap((item) => {
      const metadata = kind === 'action' ? ['  - Owner: ' + escapeMarkdown(item.owner || 'Unassigned'),
        '  - Deadline: ' + escapeMarkdown(item.deadline || 'Unspecified') + (item.deadlineStatus === 'relative-unresolved' ? ' (relative, unresolved)' : '')] : [];
      return ['- ' + escapeMarkdown(item.title),'  - Review: Accepted',...metadata,'','  > ' + escapeMarkdown(item.evidence),''];
    })];
  });
  return {name,type:'text/markdown',text:['# ' + escapeMarkdown(title),'',...(date ? ['Meeting date: ' + date,''] : []),
    'Summary: ' + summary,'',...sections].join('\n')};
}

preview.onclick = () => {
  const file = exportFile();
  if (!file) return;
  get('export-text').textContent = file.text;
  get('export-dialog').showModal();
};
download.onclick = () => {
  const file = exportFile();
  if (!file) return;
  const url = URL.createObjectURL(new Blob([file.text],{type:file.type}));
  const link = element('a');
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url),1000);
  status.textContent = 'Export prepared: ' + file.name;
};

if (!staticMode) fetch('/api/status').then((response) => response.json()).then(({model,available}) => {
  get('mode').textContent = available ? 'Ollama available · Notes sent to configured service' :
    model ? 'Ollama unavailable · Server classifier' : 'Server classifier';
}).catch(() => { get('mode').textContent = 'Service status unavailable'; });
sync();
