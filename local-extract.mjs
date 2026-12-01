import {classifyLine} from './classifier.mjs';

const labelled = /^(?:[-*]\s*)?(Action|Decision|Question):\s*(.+)$/i;
const uncertain = /\b(?:maybe|perhaps|might|could consider|no decision|did not (?:agree|decide)|not yet|will not|was not approved|never agreed|rejected|cancelled|canceled|proposed|suggested|tentative|pending approval)\b/i;
const conditional = /\b(?:if|unless|provided that|subject to|depending on)\b/i;
const names = /^([A-Z][a-z]+(?:[-'][A-Z]?[a-z]+)?(?: [A-Z][a-z]+){0,2}) (?:will|agreed to|is responsible for|owns)\b/;
const deadline = /\b(?:by\s+|due\s+(?:on\s+)?|before\s+)?(\d{4}-\d{2}-\d{2}|(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2}(?:,\s*\d{4})?|(?:next\s+|this\s+)?(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)|today|tomorrow|next week|end of (?:day|week))(?=[.,!?;]|$)/i;
const segmenter = new Intl.Segmenter('en', {granularity:'sentence'});

function metadata(quote) {
  const owner = /(?:^|\|)\s*owner:\s*([^|]+)/i.exec(quote)?.[1].trim() || names.exec(quote)?.[1] || '';
  const due = /(?:^|\|)\s*due:\s*([^|]+)/i.exec(quote)?.[1].trim() || deadline.exec(quote)?.[1] || '';
  return {owner: /^(?:none|unassigned|tbd|unknown)$/i.test(owner) ? '' : owner.slice(0,80),
    due: /^(?:none|unspecified|tbd|unknown)$/i.test(due) ? '' : due.slice(0,80)};
}

export function grounded(notes, items) {
  const seen = new Set();
  return items.flatMap((item) => {
    if (!item || !['decision','action','question'].includes(item.kind) ||
        typeof item.title !== 'string' || !item.title.trim() ||
        typeof item.quote !== 'string' || item.quote.trim().length < 8 || item.quote.length > 500 ||
        seen.has(item.quote)) return [];
    const start = item.start ?? notes.indexOf(item.quote);
    const end = start + item.quote.length;
    if (!Number.isInteger(start) || start < 0 || notes.slice(start,end) !== item.quote ||
        (item.end !== undefined && item.end !== end)) return [];
    const explicit = labelled.exec(item.quote)?.[1].toLowerCase();
    if (explicit && explicit !== item.kind) return [];
    const supported = item.kind === 'action' ? metadata(item.quote) : {owner:'',due:''};
    seen.add(item.quote);
    return [{...item,start,end,owner:item.owner === supported.owner ? supported.owner : '',
      due:item.due === supported.due ? supported.due : ''}];
  });
}

function propose(quote, start) {
  const explicit = labelled.exec(quote);
  const text = explicit ? explicit[2].split('|')[0].trim() : quote;
  if (!text) return null;
  const question = /\?$/.test(text) && /^(?:who|what|where|when|why|how|is|are|can|do|does|will)\b/i.test(text);
  if (uncertain.test(text) || (!question && conditional.test(text))) return null;
  let kind = explicit?.[1].toLowerCase();
  if (!kind) {
    if (question) kind = 'question';
    else if (/^(?:we (?:decided|chose|settled on|agreed to use)|the team (?:decided|approved)|the plan is to)\b/i.test(text)) kind = 'decision';
    else if (names.test(text) || /^(?:I will|we need to|complete|prepare|send|book|draft|test|update|review|finish)\b/i.test(text)) kind = 'action';
    else kind = classifyLine(text);
  }
  if (!kind) return null;
  return {kind,title:text.slice(0,180),quote,start,origin:explicit ? 'Labelled notes' : 'Inferred from notes',
    ...(kind === 'action' ? metadata(quote) : {owner:'',due:''})};
}

export function extractLocally(notes) {
  const candidates = [];
  const seen = new Set();
  let offset = 0, skipped = 0;
  for (const raw of notes.split('\n')) {
    const line = raw.trim();
    if (line) {
      const segments = labelled.test(line) ? [{segment:line,index:0}] : segmenter.segment(line);
      for (const {segment,index} of segments) {
        const quote = segment.trim();
        if (quote.length < 8 || quote.length > 500 || seen.has(quote)) continue;
        if (candidates.length >= 24) break;
        const item = propose(quote,offset + raw.indexOf(line) + index + segment.indexOf(quote));
        if (item) { candidates.push(item); seen.add(quote); }
        else if (uncertain.test(quote) || conditional.test(quote)) skipped++;
      }
    }
    offset += raw.length + 1;
    if (candidates.length >= 24) break;
  }
  return {items:grounded(notes,candidates),status:'Local classifier used. ' +
    (skipped ? skipped + ' tentative or conditional excerpts skipped. ' : '') + 'Review each proposal before export.'};
}
