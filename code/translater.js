const IDIOMAS = [['es','Español'],['en','English'],['ru','Русский'],['zh','中文'],['ja','日本語'],['ko','한국어'],['hi','हिन्दी']];
const APK_URL = 'https://github.com/loslocos817yt-star/MorrosRata.com/raw/refs/heads/main/Ni%C3%B1os%20Ratas.apk';
const getLang = () => localStorage.getItem('app_idioma') || 'es';

function esWebViewOApp() {
    if (window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true) return true;
    let ua = navigator.userAgent || '';
    return /AppDeidadWebView|MorrosRataWebView|;\s*wv\)/i.test(ua) || (/\bAndroid\b/i.test(ua) && /\bVersion\/\d+\.\d+/i.test(ua) && !/\bChrome\/|\bFirefox\b|\bTor\b/i.test(ua));
}

function cerrarPopupApp(h = 12) {
    localStorage.setItem('app_deidad_cooldown', String(Date.now() + h * 3600000));
    document.getElementById('popup-app-deidad')?.remove();
}

function mostrarPopupAppDeidad() {
    if (esWebViewOApp() || document.getElementById('popup-app-deidad') || Date.now() < +(localStorage.getItem('app_deidad_cooldown') || 0)) return;
    let box = document.createElement('div');
    box.id = 'popup-app-deidad';
    box.style.cssText = 'position:fixed;bottom:10px;left:10px;right:10px;z-index:9999;background:#ffc;color:#111;border:2px solid #004d00;box-shadow:3px 3px 0 #111;padding:8px;font:11px/1.35 monospace';
    box.innerHTML = `<div style="display:flex;justify-content:space-between;font-weight:bold;color:#004d00;border-bottom:1px dashed #888;padding-bottom:3px;margin-bottom:5px"><span>🐀 appDeidad</span><a onclick="cerrarPopupApp(24)" style="cursor:pointer;color:#a00">[X]</a></div><div>Bájate <b>Niños Ratas.apk</b> para entrar más rápido.</div><div style="display:flex;gap:6px;justify-content:flex-end;margin-top:6px"><button type="button" class="btn-chan" onclick="cerrarPopupApp(6)">[Luego]</button><a href="${APK_URL}" target="_blank" rel="noopener" onclick="cerrarPopupApp(72)" class="btn-chan" style="text-decoration:none;font-weight:bold;background:#d8f3dc;color:#004d00;padding:3px 7px;border:1px solid #004d00">[APK]</a></div>`;
    document.body.appendChild(box);
}

function aplicarIdiomaDOM() {
    let lang = getLang(), feed = document.getElementById('feed');
    document.documentElement.lang = lang;
    if (feed) { feed.setAttribute('translate', 'no'); feed.lang = lang; }
}

function hashClave(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(36);
}

async function traducirTextoAuto(txt, lang) {
    if (!txt || lang === 'es') return txt;
    let tags = [], safe = txt.replace(/\{Imagen=[a-zA-Z0-9._-]+\}/g, m => (tags.push(m), `[[IMG${tags.length - 1}]]`));
    let k = `tr_${lang}_${hashClave(safe)}_${safe.length}`;
    if (sessionStorage.getItem(k)) return sessionStorage.getItem(k);
    try {
        let r = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(lang)}&dt=t&q=${encodeURIComponent(safe)}`);
        let d = await r.json();
        let out = ((d[0] || []).map(x => x[0]).join('') || txt).replace(/\[\[\s*IMG(\d+)\s*\]\]/g, (_, i) => tags[+i] || '');
        sessionStorage.setItem(k, out);
        return out;
    } catch { return txt; }
}

async function traducirPostsVisibles() {
    let lang = getLang();
    if (lang === 'es' || typeof formatMessage !== 'function') return;
    for (let el of document.querySelectorAll('#feed .message[data-raw],#feed .comment-msg[data-raw]')) {
        let raw = el.getAttribute('data-raw');
        if (!raw || el.getAttribute('data-done') === lang) continue;
        el.innerHTML = formatMessage(await traducirTextoAuto(raw, lang));
        el.setAttribute('data-done', lang);
    }
}

function fijarIdioma(c) {
    localStorage.setItem('app_idioma', c);
    aplicarIdiomaDOM();
    document.getElementById('modal-idioma')?.remove();
    if (typeof renderFeed === 'function' && typeof allPostsData !== 'undefined') renderFeed(allPostsData, allCommentsData || []);
}

function mostrarSelectorIdioma(forzar = false) {
    if ((!forzar && localStorage.getItem('app_idioma')) || document.getElementById('modal-idioma')) return;
    let btns = IDIOMAS.map(([c, n]) => `<button type="button" class="btn-chan" data-lang="${c}" style="padding:5px 8px;font-size:11px;cursor:pointer">${n}</button>`).join('');
    let box = document.createElement('div');
    box.id = 'modal-idioma';
    box.style.cssText = 'position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,.65);display:flex;align-items:center;justify-content:center;padding:12px';
    box.innerHTML = `<div style="background:#ffc;color:#111;border:2px solid #004d00;box-shadow:4px 4px 0 #111;max-width:320px;width:100%;padding:10px;font-family:monospace"><div style="font-weight:bold;color:#004d00;border-bottom:1px dashed #888;padding-bottom:4px;margin-bottom:8px;font-size:12px">🌐 Idioma / Language</div><div id="idioma-btns" style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center">${btns}</div></div>`;
    box.querySelector('#idioma-btns').addEventListener('click', e => {
        let b = e.target.closest('button[data-lang]');
        if (b) fijarIdioma(b.getAttribute('data-lang'));
    });
    document.body.appendChild(box);
}
