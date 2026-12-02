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

function todayInputDate() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function isPastDate(dateStr) {
  if (!dateStr) return false;
  return String(dateStr).slice(0, 10) < todayInputDate();
}
function lockPastDates(ids) {
  const min = todayInputDate();
  ids.forEach(id => { const el = document.getElementById(id); if (el) el.min = min; });
}

function getCachedData(key) {
  try { return JSON.parse(sessionStorage.getItem('educ_cache_' + key)); } catch { return null; }
}
function setCachedData(key, data) {
  try { sessionStorage.setItem('educ_cache_' + key, JSON.stringify(data)); } catch {}
}

function showLoading(containerId, msg = 'Carregando dados...') {
  const el = document.getElementById(containerId);
  if (el) {
    el.innerHTML = `<div class="card-educ p-5 text-center text-muted">
      <div class="spinner-border text-warning mb-2" role="status"></div>
      <div class="small fw-semibold">${msg}</div>
    </div>`;
  }
}

function fmtDateBR(val) {
  if (!val) return '-';
  const s = String(val).trim();
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`;
  const br = s.match(/^(\d{2}\/\d{2}\/\d{4})/);
  if (br) return br[1];
  return s;
}

function fmtTimeBR(val) {
  if (!val) return '';
  const s = String(val).trim();
  const m = s.match(/(\d{2}:\d{2})/);
  return m ? m[1] : s;
}

function toInputDate(val) {
  if (!val) return '';
  const s = String(val).trim();
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const br = s.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (br) return `${br[3]}-${br[2]}-${br[1]}`;
  return '';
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
      <option value="pedagogico.html" ${activeFile==='pedagogico.html'?'selected':''}>Pedagógico (Admin &amp; Relatórios)</option>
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
  const hora = fmtTimeBR(l.Hora_Agendada);
  const agLine = l.Data_Agendada ? `<p><strong>Visita Agendada:</strong> ${fmtDateBR(l.Data_Agendada)} ${hora ? 'às ' + hora : ''}</p>` : '';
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
    <p style="font-size:0.9rem;">Eu, candidato(a) acima descrito(a), comprometo-me a cumprir as normas do Programa: manter 100% de frequência nos 4 encontros presenciais (com continuidade mediante justificativa comprovada), não repassar a vaga a terceiros, participar das atividades propostas e atingir o aproveitamento mínimo de <strong>${cfg.NOTA_MINIMA || '6.0'}</strong> na avaliação final para emissão do certificado.</p>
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

// ==================== PDF OFICIAL VIA MODELO GOOGLE DOCS ====================
async function abrirTermoDrivePDF(tipo, codigo) {
  toast('Gerando PDF oficial...', 'info');
  try {
    const r = await api({ action: 'generateTermoPDF', tipo, codigo });
    if (!r.ok) return toast(r.error || 'Erro ao gerar PDF.', 'error');
    const bytes = Uint8Array.from(atob(r.pdfBase64), c => c.charCodeAt(0));
    const blob = new Blob([bytes], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const win = window.open(url, '_blank');
    if (!win) {
      const a = document.createElement('a');
      a.href = url; a.download = r.filename || 'Termo.pdf';
      a.click();
    }
  } catch {
    toast('Erro de conexão ao gerar o PDF.', 'error');
  }
}

// ==================== MOTOR DE METAS & CONFETES ====================
const METRICA_LABELS = {
  ATENDIMENTOS: 'Atendimentos Realizados',
  MATRICULAS_PAGAS: 'Matrículas Pagas (incl. Combo)',
  COMBOS: 'Combos (Pago + Gratuito)',
  LEADS_TELE: 'Leads Cadastrados',
  AGENDAMENTOS: 'Visitas Agendadas',
  VISITAS_FEITAS: 'Visitas Comparecidas',
  CONVERSAO_PAGO_TELE: 'Conversão em Matrícula Paga'
};

function extractYMD(val) {
  if (!val) return '';
  const s = String(val).trim();
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const br = s.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (br) return `${br[3]}-${br[2]}-${br[1]}`;
  return '';
}

function countMetricForPerson(personName, meta, leads) {
  const ini = extractYMD(meta.Data_Inicio) || '2000-01-01';
  const fim = extractYMD(meta.Data_Fim) || '2099-12-31';

  return (leads || []).filter(l => {
    const isPerson = meta.Setor === 'Consultor'
      ? l.Consultor_Responsavel === personName
      : l.Atendente_Tele === personName;
    if (!isPerson) return false;

    const refDate = extractYMD(l.Data_Hora_Checkin) || extractYMD(l.Data_Cadastro);
    if (refDate && (refDate < ini || refDate > fim)) return false;

    switch (meta.Metrica) {
      case 'ATENDIMENTOS': return Boolean(l.Desfecho);
      case 'MATRICULAS_PAGAS': return ['MATRICULADO_PAGO', 'PAGO_E_GRATUITO'].includes(l.Desfecho);
      case 'COMBOS': return l.Desfecho === 'PAGO_E_GRATUITO';
      case 'LEADS_TELE': return true;
      case 'AGENDAMENTOS': return l.Status_Contato_Tele === 'Agendado';
      case 'VISITAS_FEITAS': return Boolean(l.Data_Hora_Checkin);
      case 'CONVERSAO_PAGO_TELE': return ['MATRICULADO_PAGO', 'PAGO_E_GRATUITO'].includes(l.Desfecho);
      default: return false;
    }
  }).length;
}

function evaluateMeta(meta, leads, teamNames) {
  const alvo = Number(meta.Quantidade || 1);
  const pessoas = (meta.Colaborador && meta.Colaborador !== 'TODOS')
    ? [meta.Colaborador]
    : [...new Set([
        ...(teamNames || []),
        ...(leads || []).map(l => meta.Setor === 'Consultor' ? l.Consultor_Responsavel : l.Atendente_Tele).filter(Boolean)
      ])];

  const resultados = pessoas.map(nome => {
    const atual = countMetricForPerson(nome, meta, leads);
    const pct = Math.min(100, Math.round((atual / alvo) * 100));
    return { nome, atual, alvo, pct, bateu: atual >= alvo };
  }).sort((a, b) => b.atual - a.atual);

  return {
    resultados,
    ganhadores: resultados.filter(r => r.bateu),
    encerrada: isPastDate(meta.Data_Fim)
  };
}

function fireConfetti() {
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:10000;';
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const colors = ['#ff6b00', '#d4af37', '#198754', '#0d6efd', '#e83e8c', '#ffc107'];
  const pieces = Array.from({ length: 130 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * -canvas.height * 0.5,
    w: 7 + Math.random() * 6,
    h: 5 + Math.random() * 5,
    vx: (Math.random() - 0.5) * 4,
    vy: 3 + Math.random() * 4,
    rot: Math.random() * 360,
    vrot: (Math.random() - 0.5) * 10,
    color: colors[Math.floor(Math.random() * colors.length)]
  }));
  let frame = 0;
  function tick() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    pieces.forEach(p => {
      p.x += p.vx; p.y += p.vy; p.rot += p.vrot;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot * Math.PI / 180);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    });
    if (++frame < 150) requestAnimationFrame(tick);
    else canvas.remove();
  }
  tick();
}

function renderMyMetas(containerId, user, metas, leads) {
  const box = document.getElementById(containerId);
  if (!box || !user) return;
  const minhas = (metas || []).filter(m =>
    m.Setor === user.perfil &&
    (m.Colaborador === 'TODOS' || m.Colaborador === user.nome) &&
    !isPastDate(m.Data_Fim)
  );
  if (!minhas.length) { box.innerHTML = ''; return; }

  let shouldCelebrate = false;
  box.innerHTML = `<div class="row g-2 mb-3">${minhas.map(m => {
    const atual = countMetricForPerson(user.nome, m, leads);
    const alvo = Number(m.Quantidade || 1);
    const pct = Math.min(100, Math.round((atual / alvo) * 100));
    const bateu = atual >= alvo;

    if (bateu) {
      const key = `educ_meta_celebrated_${m.ID_Meta}_${user.id}`;
      if (!localStorage.getItem(key)) {
        localStorage.setItem(key, '1');
        shouldCelebrate = true;
      }
    }

    return `<div class="col-md-6 col-xl-4">
      <div class="card-educ p-3 h-100 ${bateu ? 'meta-batida' : 'meta-card'}">
        <div class="d-flex justify-content-between align-items-center mb-1">
          <span class="small fw-bold ${bateu ? 'text-success' : 'text-dark'}">
            <i class="fa-solid ${bateu ? 'fa-trophy text-warning' : 'fa-bullseye text-warning'} me-1"></i>
            ${METRICA_LABELS[m.Metrica] || m.Metrica}
          </span>
          <span class="badge ${bateu ? 'bg-success' : 'bg-dark'}">${atual} / ${alvo}</span>
        </div>
        <div class="progress mb-2" style="height:8px;">
          <div class="progress-bar ${bateu ? 'bg-success' : 'bg-warning'}" style="width:${pct}%"></div>
        </div>
        <div class="d-flex justify-content-between align-items-center small text-muted">
          <span>Até ${fmtDateBR(m.Data_Fim)}${m.Premio ? ' • ' + m.Premio : ''}</span>
          ${bateu
            ? `<button class="btn btn-sm btn-success py-0 px-2" style="font-size:0.72rem;" onclick="fireConfetti()"><i class="fa-solid fa-party-horn me-1"></i>Meta Batida!</button>`
            : `<span class="fw-semibold">${pct}%</span>`}
        </div>
      </div>
    </div>`;
  }).join('')}</div>`;

  if (shouldCelebrate) {
    fireConfetti();
    toast(`Parabéns, ${user.nome}! Você bateu a sua meta!`, 'success');
  }
}
