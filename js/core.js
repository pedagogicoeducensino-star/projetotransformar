const API_URL = 'https://script.google.com/macros/s/AKfycbyWopUAb97ykMf9yMOQxjCYRahM8TgYjuEytnsiuUi5Q78iBjadlE9c0X8CnpHBPqSWGA/exec';

const ROUTE_BY_ROLE = {
  Pedagogico: 'pedagogico.html',
  Gerencia: 'gerencia.html',
  Telemarketing: 'telemarketing.html',
  Recepcao: 'recepcao.html',
  Consultor: 'consultor.html'
};

function getUser() {
  try { return JSON.parse(sessionStorage.getItem('educ_user')); } catch { return null; }
}
function setUser(u) { sessionStorage.setItem('educ_user', JSON.stringify(u)); }
function logout() {
  sessionStorage.removeItem('educ_user');
  Object.keys(sessionStorage).forEach(k => { if (k.startsWith('educ_cache_')) sessionStorage.removeItem(k); });
  window.location.href = 'index.html';
}

function requireAuth(allowedRoles) {
  const user = getUser();
  if (!user) { window.location.href = 'index.html'; return null; }
  if (user.perfil === 'Pedagogico') return user;
  if (!allowedRoles.includes(user.perfil)) {
    window.location.href = ROUTE_BY_ROLE[user.perfil] || 'index.html';
    return null;
  }
  return user;
}

// Data de hoje no fuso local (YYYY-MM-DD) para travar datas retroativas
function todayInputDate() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function isPastDate(dateStr) {
  if (!dateStr) return false;
  return String(dateStr).slice(0, 10) < todayInputDate();
}

// Aplica trava de data mínima (hoje) em qualquer lista de IDs de inputs
function lockPastDates(ids) {
  const min = todayInputDate();
  ids.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.min = min;
  });
}

// Cache rápido por perfil para abrir a tela instantaneamente
function getCachedData(key) {
  try { return JSON.parse(sessionStorage.getItem('educ_cache_' + key)); } catch { return null; }
}
function setCachedData(key, data) {
  try { sessionStorage.setItem('educ_cache_' + key, JSON.stringify(data)); } catch {}
}

function showLoading(containerId, msg = 'Carregando dados da planilha...') {
  const el = document.getElementById(containerId);
  if (el) {
    el.innerHTML = `<div class="card-educ p-5 text-center text-muted">
      <div class="spinner-border text-warning mb-2" role="status"></div>
      <div class="small fw-semibold">${msg}</div>
    </div>`;
  }
}

// Formata '2026-11-26T00:00:00.000Z' ou '2026-11-26' -> '26/11/2026'
function fmtDateBR(val) {
  if (!val) return '-';
  const s = String(val).trim();
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[3]}/${m[2]}/${m[1]}`;
  return s;
}

function toInputDate(val) {
  if (!val) return '';
  const m = String(val).match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : '';
}

function maskWhatsApp(input) {
  let v = input.value.replace(/\D/g, '').slice(0, 11);
  if (v.length > 6) v = `(${v.slice(0,2)}) ${v.slice(2,7)}-${v.slice(7)}`;
  else if (v.length > 2) v = `(${v.slice(0,2)}) ${v.slice(2)}`;
  else if (v.length > 0) v = `(${v}`;
  input.value = v;
}

function toast(msg, type = 'info') {
  let box = document.getElementById('toast-container');
  if (!box) { box = document.createElement('div'); box.id = 'toast-container'; document.body.appendChild(box); }
  const icon = type === 'success' ? 'fa-circle-check' : type === 'error' ? 'fa-circle-xmark' : 'fa-bell';
  const el = document.createElement('div');
  el.className = `educ-toast ${type}`;
  el.innerHTML = `<i class="fa-solid ${icon} fs-5"></i><span>${msg}</span>`;
  box.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity 0.4s'; setTimeout(() => el.remove(), 400); }, 3500);
}

async function api(payload) {
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload)
  });
  return await res.json();
}

function renderNavbar(sectorTitle, activeFile, onRefresh) {
  const user = getUser();
  const isMaster = user && user.perfil === 'Pedagogico';
  const switcher = isMaster ? `
    <select class="form-select form-select-sm bg-dark text-white border-secondary" style="width:auto;" onchange="if(this.value) location.href=this.value">
      <option value="pedagogico.html" ${activeFile==='pedagogico.html'?'selected':''}>Painel Pedagógico</option>
      <option value="master.html" ${activeFile==='master.html'?'selected':''}>Master (Relatórios &amp; Controle)</option>
      <option value="gerencia.html" ${activeFile==='gerencia.html'?'selected':''}>Visão Gerência</option>
      <option value="telemarketing.html" ${activeFile==='telemarketing.html'?'selected':''}>Visão Telemarketing</option>
      <option value="recepcao.html" ${activeFile==='recepcao.html'?'selected':''}>Visão Recepção</option>
      <option value="consultor.html" ${activeFile==='consultor.html'?'selected':''}>Visão Consultor</option>
    </select>` : '';

  document.getElementById('topNav').innerHTML = `
    <nav class="navbar navbar-educ navbar-dark px-3 py-2 sticky-top">
      <div class="container-fluid">
        <div class="d-flex align-items-center gap-2">
          <span class="brand-badge">TRANSFORMAR</span>
          <span class="navbar-brand mb-0 h6 fw-semibold d-none d-sm-inline">${sectorTitle}</span>
        </div>
        <div class="d-flex align-items-center gap-2 text-white">
          ${switcher}
          <span class="small d-none d-lg-inline ms-2">
            <i class="fa-solid fa-circle text-success me-1" style="font-size:0.55rem;"></i>
            <strong>${user.nome}</strong>
          </span>
          ${onRefresh ? `<button class="btn btn-sm btn-outline-light btn-icon" onclick="${onRefresh}" title="Atualizar"><i class="fa-solid fa-rotate"></i></button>` : ''}
          <button class="btn btn-sm btn-outline-warning btn-icon" onclick="logout()" title="Sair"><i class="fa-solid fa-right-from-bracket"></i></button>
        </div>
      </div>
    </nav>`;
  initTooltips();
}

function initTooltips() {
  document.querySelectorAll('[title]').forEach(el => new bootstrap.Tooltip(el));
}

function extractYouTubeId(url) {
  if (!url) return '';
  const m = String(url).match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([A-Za-z0-9_-]{11})/);
  return m ? m[1] : String(url).trim();
}

function openPrintWindow(title, htmlBody) {
  const w = window.open('', '_blank');
  w.document.write(`<html><head><title>${title}</title>
    <link href="https://fonts.googleapis.com/css2?family=Jost:wght@400;600;700&display=swap" rel="stylesheet">
    <style>body{font-family:'Jost',sans-serif;padding:40px;color:#222;line-height:1.6;}
    .header{text-align:center;border-bottom:3px solid #ff6b00;padding-bottom:15px;margin-bottom:25px;}
    .code-box{background:#fffdf5;border:2px dashed #ff6b00;padding:12px;text-align:center;font-size:1.5rem;font-weight:700;margin:20px 0;}
    .sigs{display:flex;justify-content:space-between;margin-top:60px;text-align:center;}
    .sig{width:30%;border-top:1px solid #333;padding-top:6px;font-size:0.85rem;}</style></head>
    <body>${htmlBody}<script>window.onload=()=>window.print();<\/script></body></html>`);
  w.document.close();
}

function printTermoContemplacao(l, cfg) {
  const respLine = l.Nome_Responsavel ? `<p><strong>Responsável Legal:</strong> ${l.Nome_Responsavel}</p>` : '';
  const agLine = l.Data_Agendada ? `<p><strong>Visita Agendada:</strong> ${fmtDateBR(l.Data_Agendada)} ${l.Hora_Agendada ? 'às ' + l.Hora_Agendada : ''}</p>` : '';
  openPrintWindow('Termo de Contemplação - ' + l.Codigo_Voucher, `
    <div class="header"><h2 style="color:#ff6b00;margin:0;">INSTITUTO TRANSFORMAR</h2><small>Parceria Educ Centro de Ensino</small></div>
    <h3 style="text-align:center;">TERMO DE CONTEMPLAÇÃO</h3>
    <p>Prezado(a) <strong>${l.Nome}</strong>,</p>
    ${respLine}
    <p>Você foi contemplado(a) com uma vaga gratuita em nossos cursos oferecidos pelo Instituto Transformar, com estrutura e apoio da Educ Centro de Ensino.</p>
    <p><strong>Local do Curso:</strong> ${cfg.ENDERECO_PADRAO}</p>
    ${agLine}
    <p><strong>Documentação Necessária:</strong> RG do Contemplado e Responsável, Comprovante de Residência.</p>
    <div class="code-box">CÓDIGO DE ACESSO: ${l.Codigo_Voucher}</div>
    <p>Apresente este termo e o código de acesso na recepção da escola para garantir sua vaga.</p>
    <p style="margin-top:40px;">Atenciosamente,<br><strong>Instituto Transformar &amp; Educ Centro de Ensino</strong></p>
  `);
}

function printTermoCompromisso(l, cfg) {
  const hoje = new Date().toLocaleDateString('pt-BR', { day:'2-digit', month:'long', year:'numeric' });
  openPrintWindow('Termo de Compromisso - ' + l.Codigo_Voucher, `
    <div class="header"><h2 style="color:#ff6b00;margin:0;">TERMO DE COMPROMISSO — PROJETO TRANSFORMAR</h2><small>Educ Centro de Ensino</small></div>
    <p><strong>Nome:</strong> ${l.Nome} &nbsp;|&nbsp; <strong>Idade:</strong> ${l.Idade || '-'} &nbsp;|&nbsp; <strong>Contato:</strong> ${l.WhatsApp}</p>
    ${l.Nome_Responsavel ? `<p><strong>Responsável:</strong> ${l.Nome_Responsavel}</p>` : ''}
    <p><strong>Local:</strong> ${cfg.ENDERECO_PADRAO}</p>
    <p><strong>Curso Ofertado:</strong> ${l.Curso_Gratuito || '-'} &nbsp;|&nbsp; <strong>Início:</strong> ${fmtDateBR(l.Data_Inicio_Gratuito)} &nbsp;|&nbsp; <strong>Dia/Horário:</strong> ${l.Dia_Gratuito || ''} (${l.Horario_Gratuito || ''})</p>
    <hr>
    <p style="font-size:0.9rem;">Eu, candidato(a) acima descrito(a), comprometo-me a cumprir as normas do Programa: manter 100% de frequência nos 4 encontros presenciais (com continuidade mediante justificativa comprovada), não repassar a vaga a terceiros, participar das atividades propostas e atingir o aproveitamento mínimo de <strong>${cfg.NOTA_MINIMA || '7.0'}</strong> na avaliação final para emissão do certificado.</p>
    <p style="text-align:right;margin-top:30px;">Aracaju – SE, ${hoje}.</p>
    <div class="sigs"><div class="sig">CANDIDATO(A)</div><div class="sig">RESPONSÁVEL</div><div class="sig">ORIENTADORA / EDUC</div></div>
  `);
}

function printCertificado(l) {
  openPrintWindow('Certificado - ' + l.Codigo_Voucher, `
    <div style="border:8px double #d4af37;padding:40px;text-align:center;">
      <h1 style="color:#ff6b00;margin-bottom:5px;">CERTIFICADO DE CONCLUSÃO</h1>
      <p style="letter-spacing:2px;color:#666;">INSTITUTO TRANSFORMAR &amp; EDUC CENTRO DE ENSINO</p>
      <p style="margin-top:30px;font-size:1.1rem;">Certificamos que</p>
      <h2 style="font-size:2rem;margin:10px 0;">${l.Nome}</h2>
      <p style="font-size:1.1rem;">concluiu com êxito o curso gratuito de <strong>${l.Curso_Gratuito || 'Qualificação Profissional'}</strong>, com aproveitamento final de <strong>${l.Nota_Final}</strong>.</p>
      <p class="small" style="margin-top:30px;color:#666;">Código de Autenticidade: <strong>${l.Codigo_Voucher}</strong> | Emitido em ${l.Data_Certificado || new Date().toLocaleDateString('pt-BR')}</p>
      <div class="sigs"><div class="sig">COORDENAÇÃO PEDAGÓGICA</div><div class="sig">DIREÇÃO EDUC</div></div>
    </div>
  `);
}
