import { html } from './preact.js';
import qrcode from './qrcode.js';
export function qrPath(text) { const q = qrcode(0, 'M'); q.addData(text); q.make(); const n = q.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + 4} ${y + 4}h1v1h-1z`; return { d, n: n + 8 }; }
export const QR = ({ text, label, size = 132 }) => { const { d, n } = qrPath(text); return html`<svg role="img" aria-label=${label} width=${size} height=${size} viewBox=${`0 0 ${n} ${n}`} shape-rendering="crispEdges"><rect width=${n} height=${n} fill="#fff"/><path d=${d} fill="#000"/></svg>`; };
