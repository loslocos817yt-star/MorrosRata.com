let postActualId = null;
const subOf = p => (p && (p.SubForum || p.subforum)) || 'general';
const fmtDate = d => d ? new Date(d).toLocaleString() : 'Fecha desconocida';
const parseHashId = h => { let v = h.replace('#post-', ''); return /^\d+$/.test(v) ? +v : v; };

function copiarLinkPost(id) {
    let link = `${location.origin}${location.pathname}#post-${id}`;
    navigator.clipboard?.writeText(link)
        .then(() => typeof toast === 'function' && toast('Enlace copiado'))
        .catch(() => typeof toast === 'function' && toast('No se pudo copiar'));
}

function filtrarPorSubratita(sub, push = true) {
    postActualId = null;
    currentSubratitaFiltro = sub;
    if (push) history.pushState({view:'feed',sub}, '', sub === 'todos' ? location.pathname : `#sr/${encodeURIComponent(sub)}`);
    renderFeed(allPostsData, allCommentsData);
    actualizarNavSubratitas();
}

function leerSubratitaDesdeURL() {
    let h = location.hash.replace('#', '');
    if (h.startsWith('sr/')) currentSubratitaFiltro = decodeURIComponent(h.replace('sr/', ''));
    else if (h.startsWith('post-')) postActualId = parseHashId(location.hash);
}

function filtrarPosts() {
    if (!postActualId && typeof allPostsData !== 'undefined') renderFeed(allPostsData, allCommentsData || []);
}

function actualizarNavSubratitas() {
    let nav = document.getElementById('subratitas-nav');
    if (!nav || typeof allPostsData === 'undefined') return;
    let subs = [...new Set(allPostsData.map(p => p && subOf(p) || 'general'))];
    nav.innerHTML = `<button class="btn-chan ${currentSubratitaFiltro==='todos'?'active-sub':''}" data-sub="todos">[Todos]</button>` +
        subs.map(s => `<button class="btn-chan ${currentSubratitaFiltro===s?'active-sub':''}" data-sub="${esc(s)}">[sr/${esc(s)}]</button>`).join('');
    nav.onclick = e => {
        let b = e.target.closest('button[data-sub]');
        if (b) filtrarPorSubratita(b.getAttribute('data-sub'));
    };
}

function renderizarContadorVisitas(v) {
    let s = String(v || 0).padStart(4, '0');
    let imgs = [...s].map(d => `<img src="assets/ui/numeros/${d}.png" alt="${d}" style="width:14px;height:20px;image-rendering:pixelated;vertical-align:middle;margin-right:1px">`).join('');
    return `<div style="display:inline-flex;align-items:center;background:#111;padding:3px 6px;border:2px solid #444"><span style="font-size:9px;color:#0f6;margin-right:5px;font:bold 9px monospace">VISITAS:</span>${imgs}</div>`;
}

async function abrirTema(id, push = true) {
    postActualId = id;
    if (push) history.pushState({view:'post',id}, '', `#post-${id}`);
    try {
        let p = allPostsData?.find(x => x.id == id);
        if (p && typeof supabaseClient !== 'undefined') {
            let v = (p.views || 0) + 1;
            p.views = v;
            let { error } = await supabaseClient.from('jodidosPOST').update({ views: v }).eq('id', id);
            if (error) console.log('Error views:', error.message);
        }
    } catch {}
    renderFeed(allPostsData, allCommentsData);
    scrollTo({ top: 0, behavior: 'smooth' });
}

function volverAlFeed() {
    postActualId = null;
    history.pushState({view:'feed',sub:currentSubratitaFiltro}, '', currentSubratitaFiltro === 'todos' ? location.pathname : `#sr/${encodeURIComponent(currentSubratitaFiltro)}`);
    renderFeed(allPostsData, allCommentsData);
}

addEventListener('popstate', () => {
    let h = location.hash;
    if (h.startsWith('#post-')) postActualId = parseHashId(h);
    else { postActualId = null; currentSubratitaFiltro = h.startsWith('#sr/') ? decodeURIComponent(h.replace('#sr/', '')) : 'todos'; }
    renderFeed(allPostsData, allCommentsData);
});

const likeBtn = id => `<span class="reply-btn" style="color:#b35900;display:inline-flex;align-items:center;cursor:pointer" data-act="like" data-id="${esc(id)}"><img src="assets/ui/like.png" alt="Like" style="height:14px;vertical-align:middle;margin-right:2px" onerror="this.style.display='none'">[Basado]</span>`;

function postCard(p, opt = {}) {
    let sub = subOf(p), id = esc(p.id);
    let link = `<span class="reply-btn" style="color:#006600" data-act="link" data-id="${id}">[Link]</span>`;
    let foot = opt.detail
        ? `<div style="margin-top:10px;border-top:1px dashed #ccc;padding-top:6px;display:flex;gap:10px;align-items:center">${likeBtn(p.id)} (${p.likes||0}) ${link}${opt.delPost||''}</div>`
        : `<div style="font-size:11px;margin-top:8px;display:flex;justify-content:space-between;align-items:center;border-top:1px dashed #ddd;padding-top:6px"><div style="display:flex;gap:10px;align-items:center"><span class="reply-btn" data-act="open" data-id="${id}" style="font-weight:bold;color:#0033aa">[Comentarios (${opt.nCom||0})]</span>${likeBtn(p.id)} (${p.likes||0}) ${link}</div><div style="font-size:10px;color:#555">👁️ ${p.views||0} visitas</div></div>`;
    return `<div class="post-card" id="post-${id}"${opt.detail?' style="border:2px solid #2b5c2b"':''}><div class="post-header"${opt.detail?' style="font-weight:bold"':''}>${obtenerBadgeUser(p.username||'Anónimo')} <span style="color:#004400;font-weight:bold;cursor:pointer" data-act="sub" data-sub="${esc(sub)}">sr/${esc(sub)}</span> <span>${fmtDate(p.created_at)}</span><span style="float:right">No. ${id}</span></div><div class="message" data-raw="${esc(p.content)}"${opt.detail?' style="margin-top:8px"':''}>${formatMessage(p.content)}</div>${foot}</div>`;
}

function renderFeed(posts = [], comentarios = []) {
    let feed = document.getElementById('feed');
    if (!feed) return;
    if (typeof aplicarIdiomaDOM === 'function') aplicarIdiomaDOM();
    let logged = typeof currentUserEmail !== 'undefined' && currentUserEmail;
    let me = logged && typeof obtenerNombreActivo === 'function' ? obtenerNombreActivo() : '';
    let byPost = {};
    for (let c of (comentarios || [])) { if (c) (byPost[c.post_ID] ||= []).push(c); }

    if (postActualId !== null) {
        let p = (posts || []).find(x => x && x.id == postActualId);
        if (!p) {
            feed.innerHTML = `<div style="text-align:center;font-size:11px;padding:20px">No existe el hilo.<br><br><button class="btn-chan" data-act="back">[← Volver]</button></div>`;
            return;
        }
        let sub = subOf(p), cs = byPost[p.id] || [];
        let cHtml = cs.map(c => {
            let del = me && me === (c.username || 'Anónimo') ? `<span class="delete-btn" data-act="delc" data-id="${esc(c.id)}">[Borrar]</span>` : '';
            return `<div class="comment-card">${obtenerBadgeUser(c.username||'Anónimo')} <span style="color:#666;font-size:10px">${fmtDate(c.created_at)}</span>${del}<div class="comment-msg" data-raw="${esc(c.content)}" style="margin-top:4px">${formatMessage(c.content)}</div></div>`;
        }).join('');
        let form = logged
            ? `<div style="margin-top:12px;background:#eef2f7;padding:10px;border:1px solid #b0c4de"><div style="font-weight:bold;margin-bottom:5px;font-size:11px;color:#004d00">Responder:</div><textarea id="comment-input-${esc(p.id)}" rows="3" maxlength="500" placeholder="Escribe o pega {Imagen=XD.png}..." style="width:96%;font:11px monospace;padding:6px"></textarea><div id="selector-respuestas-img" style="margin-top:6px"></div><div style="text-align:right;margin-top:6px"><button class="btn-chan" data-act="reply" data-id="${esc(p.id)}">Enviar</button></div></div>`
            : `<div style="font-size:11px;color:#666;margin-top:10px;text-align:center">(Inicia sesión para responder)</div>`;
        let delPost = me && me === (p.username || 'Anónimo') ? `<span class="delete-btn" data-act="delp" data-id="${esc(p.id)}">[Borrar Tema]</span>` : '';

        feed.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;background:#d8e6d8;padding:6px 10px;margin-bottom:10px;border:1px solid #b0c9b0"><a data-act="back" style="cursor:pointer;color:#004d00;font-weight:bold;font-size:11px">← Volver (sr/${esc(sub)})</a>${renderizarContadorVisitas(p.views||0)}</div>${postCard(p,{detail:true,delPost})}<div style="margin:15px 0 8px;font-size:12px;font-weight:bold;color:#004d00;border-bottom:2px solid #2b5c2b;padding-bottom:3px">💬 Comentarios (${cs.length})</div><div class="comments-section" style="margin-left:0">${cHtml || `<div style="font-size:11px;color:#666;padding:10px;text-align:center">Sin comentarios todavía.</div>`}</div>${form}`;
        if (typeof pintSelResp === 'function') pintSelResp(p.id);
        if (typeof traducirPostsVisibles === 'function') traducirPostsVisibles();
        return;
    }

    let q = document.getElementById('search-input')?.value?.toLowerCase().trim() || '';
    let list = (posts || []).filter(p => {
        if (!p) return false;
        let sub = subOf(p);
        return (currentSubratitaFiltro === 'todos' || sub === currentSubratitaFiltro) &&
            (!q || (p.username||'').toLowerCase().includes(q) || (p.content||'').toLowerCase().includes(q) || sub.toLowerCase().includes(q));
    });

    if (!list.length) {
        feed.innerHTML = `<div style="text-align:center;font-size:11px;padding:20px">Sin posts en este SubForum.</div>`;
        return;
    }

    feed.innerHTML = list.map(p => postCard(p, { nCom: (byPost[p.id] || []).length })).join('');
    if (typeof traducirPostsVisibles === 'function') traducirPostsVisibles();
}

document.addEventListener('click', e => {
    let el = e.target.closest('#feed [data-act]');
    if (!el) return;
    let act = el.getAttribute('data-act'), id = el.getAttribute('data-id');
    if (act === 'open') abrirTema(id);
    else if (act === 'like' && typeof darLike === 'function') darLike(id);
    else if (act === 'link') copiarLinkPost(id);
    else if (act === 'sub') filtrarPorSubratita(el.getAttribute('data-sub'));
    else if (act === 'back') volverAlFeed();
    else if (act === 'reply' && typeof enviarComentario === 'function') enviarComentario(id);
    else if (act === 'delc' && typeof borrarComentario === 'function') borrarComentario(id);
    else if (act === 'delp' && typeof borrarPost === 'function') borrarPost(id);
});
