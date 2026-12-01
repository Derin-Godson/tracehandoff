import {classifyLine} from './classifier.mjs';

export function baseline(notes) {
  const items = [];
  for (const raw of notes.split(/\r?\n/)) {
    const quote = raw.trim();
    const match = /^(?:[-*]\s*)?(Action|Decision|Question):\s*(.+)$/i.exec(quote);
    if (!match || quote.length > 500 || quote.length < 8) continue;
    const [, kind, content] = match;
    const [title, ...metadata] = content.split('|').map((part) => part.trim());
    if (!title) continue;
    const field = (name) => (metadata.find((part) => part.toLowerCase().startsWith(name + ':')) || '').slice(name.length + 1).trim().slice(0,80);
    items.push({kind:kind.toLowerCase(), title:title.slice(0,180), quote, owner:field('owner'), due:field('due')});
    if (items.length === 24) break;
  }
  return items;
}
export function grounded(notes, items) {
  const seen = new Set();
  return items.filter((item) => {
    const key = item.kind + ':' + item.quote;
    if (item.quote.trim().length < 8 || !notes.includes(item.quote) || seen.has(key)) return false;
    seen.add(key);
    return true;
  }).map((item) => ({
    ...item,
    owner: item.kind === 'action' && item.quote.includes(item.owner) ? item.owner : '',
    due: item.kind === 'action' && item.quote.includes(item.due) ? item.due : ''
  }));
}
export function extractLocally(notes) {
  const labelled = baseline(notes);
  const explicitQuotes = new Set(labelled.map((item) => item.quote));
  const predicted = [];
  for (const raw of notes.split(/\r?\n/)) {
    const quote = raw.trim();
    if (labelled.length + predicted.length >= 24) break;
    if (quote.length < 8 || quote.length > 500 || explicitQuotes.has(quote)) continue;
    const kind = classifyLine(quote);
    if (kind) predicted.push({kind,title:quote.slice(0,180),quote,owner:'',due:''});
  }
  return {items: grounded(notes, [...labelled,...predicted]), status:'Local classifier used. Review each proposal before export.'};
}
