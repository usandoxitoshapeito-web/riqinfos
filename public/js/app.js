function tryLogin(){
  const u = document.getElementById('u').value.trim().toLowerCase();
  const p = document.getElementById('p').value;
  if(u==='black' && p==='black'){
    document.getElementById('login').style.display='none';
    document.getElementById('app').style.display='flex';
    refresh();
    setInterval(refresh, 3000);
  } else {
    document.getElementById('loginErr').textContent='Usuário ou senha incorretos.';
  }
}
document.getElementById('doLogin').onclick = tryLogin;
document.getElementById('p').addEventListener('keydown', e=>{ if(e.key==='Enter') tryLogin(); });
document.getElementById('logout').onclick = ()=>{ location.reload(); };

document.getElementById('btnUpload').onclick = ()=>document.getElementById('fileInput').click();
document.getElementById('fileInput').onchange = async (e)=>{
  const file = e.target.files[0];
  if(!file) return;
  const status = document.getElementById('status');
  status.textContent = 'Enviando e injetando o código...';
  const fd = new FormData();
  fd.append('file', file);
  fd.append('name', document.getElementById('siteName').value);
  try{
    const r = await fetch('/api/upload', { method:'POST', body: fd });
    const j = await r.json();
    if(!r.ok){ status.textContent = 'Erro: ' + j.error; return; }
    status.textContent = 'Pronto! "' + j.name + '" adicionado.';
    document.getElementById('siteName').value = '';
    e.target.value = '';
    refresh();
  }catch(err){
    status.textContent = 'Erro de conexão: ' + err.message;
  }
};

let lastFolders = [];

async function refresh(){
  try{
    const r = await fetch('/api/folders');
    lastFolders = await r.json();
    renderList(lastFolders);
  }catch(err){}
}

function fmtTime(ts){
  return new Date(ts).toLocaleString('pt-BR');
}
function openInfos(id){
  const f = lastFolders.find(x=>x.id===id);
  if(!f) return;
  document.getElementById('modalTitle').textContent = f.name;
  const body = document.getElementById('modalBody');
  if(!f.submissions.length){
    body.innerHTML = '<div class="sub-empty">Nenhuma resposta recebida ainda.</div>';
  } else {
    const total = f.submissions.length;
    body.innerHTML = f.submissions.map((s,realIdx)=>({s,realIdx})).reverse().map(({s,realIdx},n)=>{
      const parts = Object.entries(s.data||{}).map(([k,v])=>'<b>'+esc(k)+':</b> '+esc(v)).join(' · ');
      return `<div class="sub-entry" data-folder="${f.id}" data-idx="${realIdx}">
        <span class="sub-num">${total - n}.</span> ${parts||'<i>(vazio)</i>'}
        <span class="sub-time">${fmtTime(s.at)}</span>
        <button class="sub-del" title="apagar esta resposta">&times;</button>
      </div>`;
    }).join('');
    body.querySelectorAll('.sub-del').forEach(btn=>{
      btn.onclick = async ()=>{
        const entry = btn.closest('.sub-entry');
        await fetch(`/api/folders/${entry.dataset.folder}/submissions/${entry.dataset.idx}`, { method:'DELETE' });
        await refresh();
        openInfos(id);
      };
    });
  }
  document.getElementById('modalOverlay').style.display='flex';
}
document.getElementById('modalClose').onclick = ()=>{ document.getElementById('modalOverlay').style.display='none'; };
document.getElementById('modalOverlay').onclick = (e)=>{ if(e.target.id==='modalOverlay') e.currentTarget.style.display='none'; };

function fmtSize(b){
  if(b<1024) return b+' B';
  if(b<1024*1024) return (b/1024).toFixed(1)+' KB';
  return (b/(1024*1024)).toFixed(2)+' MB';
}
function esc(s){ return String(s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

function renderList(folders){
  const list = document.getElementById('list');
  if(folders.length===0){ list.innerHTML = '<div style="color:var(--muted);font-size:.82rem;padding:10px 8px;">Nada adicionado ainda.</div>'; return; }
  list.innerHTML = folders.slice().reverse().map(f=>`
    <div class="item">
      <span class="item-name">${esc(f.name)} <span style="color:var(--muted);font-weight:400;font-size:.78rem">(${fmtSize(f.size)})</span><span class="badge">${f.submissions.length}</span></span>
      <div class="item-actions">
        <button class="infos-btn" data-id="${f.id}">Infos</button>
        <a class="link" href="/api/download/${f.id}">baixar .zip</a>
        <button class="del" data-id="${f.id}">remover</button>
      </div>
    </div>`
  ).join('');
  list.querySelectorAll('.infos-btn').forEach(btn=>{
    btn.onclick = ()=>openInfos(btn.dataset.id);
  });
  list.querySelectorAll('.del').forEach(btn=>{
    btn.onclick = async ()=>{
      await fetch('/api/folders/'+btn.dataset.id, { method:'DELETE' });
      refresh();
    };
  });
}
