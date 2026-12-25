import { DOC_TYPES, docLabel } from '../catalog.js';

const LOW_CONFIDENCE = 0.7;
const iso = d => d.toISOString().slice(0, 10);

// One status per held document, worst problem first.
export function documentState(doc, today = new Date()) {
  if (doc.expires_on && doc.expires_on < iso(today)) return 'expired';
  if (doc.status === 'declared') return 'declared';
  const months = DOC_TYPES[doc.doc_type]?.staleAfterMonths;
  if (months && doc.issued_on) {
    const limit = new Date(today); limit.setMonth(limit.getMonth() - months);
    if (doc.issued_on < iso(limit)) return 'maybe_outdated';
  }
  if (doc.status === 'confirmed') return 'confirmed';
  if (doc.quality_score !== null && doc.quality_score !== undefined && doc.quality_score < LOW_CONFIDENCE) return 'low_confidence';
  return 'needs_verification';
}

const ORDER = ['confirmed', 'declared', 'maybe_outdated', 'needs_verification', 'low_confidence', 'expired'];
const READY = ['confirmed', 'declared'];

export function readiness(scheme, docs, today = new Date()) {
  const items = (scheme.required_docs || []).map(req => {
    const held = docs.filter(d => d.doc_type === req.type)
      .map(d => ({ id: d.id, state: documentState(d, today) }))
      .sort((a, b) => ORDER.indexOf(a.state) - ORDER.indexOf(b.state))[0];
    return { type: req.type, label: docLabel(req.type), note: req.note || null, optional: !!req.optional, status: held ? held.state : 'missing', document_id: held?.id || null };
  });
  const must = items.filter(i => !i.optional);
  const n = (...s) => must.filter(i => s.includes(i.status)).length;
  const ready = n(...READY);
  return {
    required: must.length, confirmed: n('confirmed'), declared: n('declared'), missing: n('missing'), expired: n('expired'),
    needs_verification: n('needs_verification', 'low_confidence', 'maybe_outdated'),
    ready, percent: must.length ? Math.round((ready / must.length) * 100) : 0, complete: must.length > 0 && ready === must.length, items,
  };
}
