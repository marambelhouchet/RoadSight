export const API = '/api';
export const token = () => localStorage.getItem('rs_token');

export async function api(path, opts = {}) {
  const r = await fetch(API + path, {
    ...opts,
    headers: { 'Content-Type': 'application/json',
      ...(token() ? { Authorization: 'Bearer ' + token() } : {}), ...(opts.headers || {}) },
  });
  if (r.status === 401) { localStorage.removeItem('rs_token'); location.href = 'index.html'; }
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).detail || r.statusText);
  return r.json();
}

const T = {
  fr: { start: 'Démarrer une session', stop: 'Arrêter la session', login: 'Se connecter', map: 'Carte',
        warn: 'Fixez le téléphone avant de rouler. Ne le touchez jamais en conduisant.' },
  ar: { start: 'بدء الجلسة', stop: 'إيقاف الجلسة', login: 'تسجيل الدخول', map: 'الخريطة',
        warn: 'ثبّت الهاتف قبل القيادة ولا تلمسه أثناء السياقة.' },
};
export function applyLang() {
  const lang = localStorage.getItem('rs_lang') || 'fr';
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i18n]').forEach(e => { e.textContent = T[lang][e.dataset.i18n]; });
}
export function setLang(l) { localStorage.setItem('rs_lang', l); applyLang(); }

export const role = () => localStorage.getItem('rs_role');
export const home = () => (role() === 'admin' ? 'admin.html' : 'user.html');
export function logout() { localStorage.removeItem('rs_token'); localStorage.removeItem('rs_role'); location.href = 'index.html'; }
export function guard(...roles) {            // protège l'affichage ; la vraie sécurité reste côté API
  if (!token()) location.href = 'index.html';
  else if (roles.length && !roles.includes(role())) location.href = home();
}
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export async function download(path, filename) {
  const r = await fetch(API + path, { headers: { Authorization: 'Bearer ' + token() } });
  if (!r.ok) throw new Error('Export impossible (' + r.status + ')');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(await r.blob()); a.download = filename; a.click(); URL.revokeObjectURL(a.href);
}