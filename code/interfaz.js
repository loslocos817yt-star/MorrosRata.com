const REACCIONES = [{f:'XD.png',l:'XD'},{f:'no.png',l:'No'},{f:'si.png',l:'Sí'},{f:'trollface.png',l:'Troll'}];
const esc = s => s ? String(s).replace(/[&<>'"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c])) : '';
const $ = id => document.getElementById(id);

function toast(msg) {
    let t = $('rata-toast');
    if (!t) {
        t = document.createElement('div');
        t.id = 'rata-toast';
        t.style.cssText = 'position:fixed;top:10px;right:10px;z-index:10001;background:#111;color:#9effa8;border:2px solid #004d00;padding:6px 10px;font:11px monospace;max-width:260px';
        document.body.appendChild(t);
    }
    t.textContent = msg;
    t.style.display = 'block';
    clearTimeout(t._tm);
    t._tm = setTimeout(() => { t.style.display = 'none'; }, 2400);
}

function obtenerBadgeUser(u) {
    let admins = typeof ADMIN_USERS !== 'undefined' ? ADMIN_USERS : [];
    let badge = admins.includes(u) ? ` <img src="assets/web/admin.log.png" alt="Admin" style="height:18px;vertical-align:middle;margin:0 4px">` : '';
    return `<span class="postername">ur/${esc(u)}</span>${badge}`;
}

function insertarTagImagen(postId, fileName) {
    let ta = $(`comment-input-${postId}`);
    if (!ta) return;
    let sep = ta.value && !/[\n ]$/.test(ta.value) ? '\n' : '';
    ta.value = `${ta.value}${sep}{Imagen=${fileName}}`;
    ta.focus();
}

function pintSelResp(postId) {
    let c = $('selector-respuestas-img');
    if (!c) return;
    let btns = REACCIONES.map(r => `<button type="button" data-img="${esc(r.f)}" style="display:inline-flex;flex-direction:column;align-items:center;padding:3px;cursor:pointer;border:1px solid #888;background:#fff"><img src="assets/respuestas/${esc(r.f)}" alt="${esc(r.l)}" style="width:34px;height:34px;object-fit:cover"><span style="font-size:9px;font-family:monospace">${esc(r.l)}</span></button>`).join('');
    c.innerHTML = `<div style="display:flex;gap:6px;flex-wrap:wrap">${btns}</div><div style="margin-top:4px;font-size:10px;color:#555;font-family:monospace">Toca para insertar <b>{Imagen=archivo.png}</b></div>`;
    c.querySelector('div').addEventListener('click', e => {
        let b = e.target.closest('button[data-img]');
        if (b) insertarTagImagen(postId, b.getAttribute('data-img'));
    });
}

function inyectarEditorNombre(actual) {
    let inp = $('edit-username-input');
    if (inp) { inp.value = actual; return; }
    let cont = $('profile-username')?.parentElement || $('tab-perfil');
    if (!cont) return;
    let d = document.createElement('div');
    d.id = 'edit-username-box';
    d.style.cssText = 'margin-top:8px;padding:6px;border-top:1px dashed #999;font-size:11px';
    d.innerHTML = `<label for="edit-username-input" style="font-weight:bold">Cambiar nombre:</label><br><input type="text" id="edit-username-input" maxlength="20" value="${esc(actual)}" style="margin-top:4px;width:65%;font:11px monospace"><button type="button" class="btn-chan" onclick="guardarNuevoNombre()" style="margin-left:4px">[Guardar]</button><div id="edit-name-status" style="margin-top:4px;font-size:10px"></div>`;
    cont.appendChild(d);
}

function solicitarPermisoNotificaciones() {
    if (!('Notification' in window)) return toast('Sin soporte de notificaciones.');
    Notification.requestPermission().then(p => toast(p === 'granted' ? '¡Notificaciones activas!' : p === 'denied' ? 'Notificaciones bloqueadas.' : 'Permiso pendiente.'));
}

function enviarNotificacionCelular(t, m) {
    if ('Notification' in window && Notification.permission === 'granted') new Notification(t, { body: m, icon: 'assets/web/favicon.png' });
}

function setPanel(mode) {
    let pub = $('tab-publicar'), per = $('tab-perfil'), btn = $('btn-cerrar-post');
    if (pub) pub.style.display = mode === 'publicar' ? 'block' : 'none';
    if (per) per.style.display = mode === 'perfil' ? 'block' : 'none';
    if (btn) btn.style.display = mode === 'publicar' ? 'inline-block' : 'none';
    if (mode === 'publicar') $('p-subratita')?.focus();
    if (mode === 'perfil' && typeof obtenerNombreActivo === 'function') inyectarEditorNombre(obtenerNombreActivo());
}

function togglePublishBox() { setPanel($('tab-publicar')?.style.display === 'block' ? 'none' : 'publicar'); }
function cerrarCajaPost() { setPanel('none'); }
function verTab(tab) { setPanel(tab === 'publicar' ? 'publicar' : 'perfil'); }

function actualizarContador() {
    let ta = $('p-content'), cnt = $('char-counter');
    if (!ta || !cnt) return;
    cnt.innerText = `${500 - ta.value.length} / 500`;
    localStorage.setItem('ninosrata_draft', ta.value);
}

function cargarBorrador() {
    let s = localStorage.getItem('ninosrata_draft') || localStorage.getItem('norros_draft'), ta = $('p-content');
    if (s && ta) { ta.value = s; actualizarContador(); }
}

function focusLogin() {
    if (typeof currentUserEmail === 'undefined' || !currentUserEmail) return $('email')?.focus();
    setPanel($('tab-perfil')?.style.display === 'block' ? 'none' : 'perfil');
}

function formatMessage(txt) {
    if (!txt) return '';
    let ok = REACCIONES.map(r => r.f);
    let out = esc(txt).replace(/\{Imagen=([a-zA-Z0-9._-]+)\}/g, (full, fn) =>
        ok.includes(fn) ? `<img src="assets/respuestas/${esc(fn)}" alt="${esc(fn)}" style="max-width:120px;max-height:120px;border:1px solid #555;vertical-align:middle;margin:3px 2px">` : full
    );
    return out.split('\n').map(l => l.trim().startsWith('&gt;') ? `<span class="greentext">${l}</span>` : l).join('<br>');
}

function cerrarMenuPuntitos() {
    let m = $('dropdown-menu-puntitos');
    if (m) m.style.display = 'none';
}

function abrirConfigIdioma() {
    cerrarMenuPuntitos();
    if (typeof mostrarSelectorIdioma === 'function') mostrarSelectorIdioma(true);
}

function abrirConfigCuenta() {
    cerrarMenuPuntitos();
    if (typeof currentUserEmail === 'undefined' || !currentUserEmail) {
        toast('Inicia sesión para editar tu cuenta');
        return $('email')?.focus();
    }
    setPanel('perfil');
    if (typeof obtenerNombreActivo === 'function') inyectarEditorNombre(obtenerNombreActivo());
    $('edit-username-input')?.focus();
}

function toggleMenuTresPuntitos(e) {
    e?.stopPropagation();
    let m = $('dropdown-menu-puntitos');
    if (m) m.style.display = m.style.display === 'block' ? 'none' : 'block';
}

document.addEventListener('click', e => {
    let m = $('dropdown-menu-puntitos');
    if (m && !m.contains(e.target) && !e.target.closest('button[onclick*="toggleMenuTresPuntitos"]')) m.style.display = 'none';
});

function cambiarTema(t) {
    document.body.className = `theme-${t}`;
    localStorage.setItem('ninosrata_theme', t);
    cerrarMenuPuntitos();
}

addEventListener('DOMContentLoaded', () => {
    document.body.className = `theme-${localStorage.getItem('ninosrata_theme') || 'original'}`;
    if (typeof aplicarIdiomaDOM === 'function') aplicarIdiomaDOM();
    if (typeof mostrarSelectorIdioma === 'function') mostrarSelectorIdioma(false);
    if (typeof mostrarPopupAppDeidad === 'function') setTimeout(mostrarPopupAppDeidad, 2500);
});
