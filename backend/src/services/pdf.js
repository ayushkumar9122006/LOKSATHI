import { config } from '../config.js';
import { ApiError } from '../http.js';

export async function checklistPdf(payload) {
  try {
    const res = await fetch(`${config.pdfServiceUrl}/checklist`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload), signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error(`pdf ${res.status}`);
    return Buffer.from(await res.arrayBuffer());
  } catch {
    throw new ApiError(503, 'pdf_unavailable', 'The PDF could not be made right now. Your preparation is saved; please try again later.', 'अभी PDF नहीं बन पाया। आपकी तैयारी सहेजी गई है; थोड़ी देर बाद कोशिश करें।');
  }
}
