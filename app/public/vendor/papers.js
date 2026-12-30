// The vendor sends the two licences here: a number and a photo of each.
import { html, useState, T, Btn, Field, ApiError } from '/lib/ui.js';
export const missing = (v) => ['fssai', 'municipal'].filter((k) => !v.docs.some((d) => d.kind === k));
const NAMES = () => ({ fssai: T('FSSAI licence', 'FSSAI लाइसेंस'), municipal: T('Municipal licence', 'नगर पालिका का लाइसेंस') });
// Makes the photo small enough to send on a slow network, and drops hidden details such as the place it was taken.
async function small(file) {
  let b; try { b = await createImageBitmap(file); } catch { throw new Error(T('This is not a photo. Pick a photo or a screenshot.', 'यह फ़ोटो नहीं है। फ़ोटो या स्क्रीनशॉट चुनें।')); }
  const k = Math.min(1, 1600 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(b, 0, 0, c.width, c.height);
  for (const q of [0.8, 0.6, 0.4, 0.2]) { const o = await new Promise((r) => c.toBlob(r, 'image/jpeg', q)); if (o && o.size < 850000) return o; }
  throw new Error(T('This photo is too big. Take it again.', 'फ़ोटो बहुत बड़ी है। फिर से लें।'));
}
function One({ kind, d, done }) {
  const [edit, setEdit] = useState(!d), [n, setN] = useState(d?.number || ''), [p, setP] = useState(null), name = NAMES()[kind];
  if (!edit && d) return html`<div class="row mid"><span class="wrap"><b>${name}</b><div class="mut">${d.number}, ${T('photo sent', 'फ़ोटो भेजी')}</div></span><button class="link" onClick=${() => setEdit(true)}>${T('Change', 'बदलें')}</button></div>`;
  const pick = async (e) => { const f = e.target.files[0]; if (!f) return; setP(null); try { setP({ blob: await small(f) }); } catch (x) { setP({ err: x.message }); } };
  const send = async () => {
    let r; try { r = await fetch('/api/vendor-paper?kind=' + kind, { method: 'POST', headers: { 'x-app': '1', 'x-for': 'vendor', 'content-type': 'image/jpeg', 'x-number': encodeURIComponent(n.trim()) }, body: p.blob }); } catch { throw new ApiError('offline', 'No network. Try again', 0); }
    if (!r.ok) { const j = await r.json().catch(() => ({ error: 'Something went wrong. Please try again', code: 'server' })); throw new ApiError(j.code, j.error, r.status); }
    await done(); setP(null); setEdit(false);
  };
  return html`<div style="display:grid;gap:10px"><h3>${name}</h3><${Field} label=${kind === 'fssai' ? T('Number (14 numbers)', 'नंबर (14 अंक)') : T('Number', 'नंबर')} v=${n} set=${setN} maxlength="40" inputmode=${kind === 'fssai' ? 'numeric' : 'text'}/><label class="f">${T('Photo of the licence', 'लाइसेंस की फ़ोटो')}<input type="file" accept="image/*" onChange=${pick}/>${p?.blob && html`<small>${T('Photo is ready to send.', 'फ़ोटो भेजने के लिए तैयार है।')}</small>`}${p?.err && html`<small class="red">${p.err}</small>`}</label><${Btn} kind="pri" disabled=${!n.trim() || !p?.blob} go=${send}>${T(`Send ${name}`, `${name} भेजें`)}<//></div>`;
}
export const Papers = ({ v, done }) => html`<section class="card ${missing(v).length ? 'warn' : ''}"><h2>${missing(v).length ? T('Send your licences', 'अपने लाइसेंस भेजें') : T('Your licences', 'आपके लाइसेंस')}</h2><p class="mut">${missing(v).length ? T('We need both. Only we can see the photos, not customers or riders.', 'दोनों चाहिए। फ़ोटो सिर्फ़ हम देखते हैं, ग्राहक या राइडर नहीं।') : T('We have both. Send again if a licence changes.', 'दोनों मिल गए। लाइसेंस बदले तो फिर भेजें।')}</p>${['fssai', 'municipal'].map((k) => html`<${One} key=${k} kind=${k} d=${v.docs.find((d) => d.kind === k)} done=${done}/>`)}</section>`;
