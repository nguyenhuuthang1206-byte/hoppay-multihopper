export function renderAppHtml({ envMode, hasApiKey }) {
  const badgeText = hasApiKey
    ? `LIVE · ${envMode.toUpperCase()}`
    : `PREVIEW · ${envMode.toUpperCase()} (API KEY PENDING)`;
  const badgeClass = hasApiKey ? "badge-live" : "badge-preview";

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>HopPay — Routed Solana Payroll & Private Multi-Send</title>
<meta name="description" content="Programmable multi-hop SOL and USDC transfers, 20-wallet DAO payroll Multi-Send, and built-in TRM Labs compliance powered by MultiHopper." />
<style>
  :root{--bg:#080c14;--card:#101726;--card2:#0c121e;--line:#1e293b;--txt:#f1f5f9;--muted:#94a3b8;--accent:#22d3ee;--green:#10b981;--amber:#f59e0b;--red:#ef4444}
  *{box-sizing:border-box;margin:0;padding:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,sans-serif}
  body{background:radial-gradient(circle at 15% 10%,#13203b,var(--bg) 55%);color:var(--txt);min-height:100vh;padding:24px 16px 64px}
  .wrap{max-width:980px;margin:0 auto}
  header{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:24px}
  .brand{display:flex;align-items:center;gap:12px}
  .logo{width:38px;height:38px;border-radius:10px;background:linear-gradient(135deg,#06b6d4,#10b981);display:grid;place-items:center;font-weight:900;color:#04131c;font-size:18px}
  .brand h1{font-size:21px;font-weight:800;letter-spacing:-.4px}
  .brand small{display:block;color:var(--muted);font-size:12px}
  .actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
  .badge{padding:6px 12px;border-radius:999px;font-size:12px;font-weight:700;letter-spacing:.3px}
  .badge-live{background:rgba(16,185,129,.15);color:#6ee7b7;border:1px solid rgba(16,185,129,.4)}
  .badge-preview{background:rgba(245,158,11,.14);color:#fcd34d;border:1px solid rgba(245,158,11,.35)}
  .btn-wallet{background:#1e293b;color:var(--txt);border:1px solid #334155;padding:8px 14px;border-radius:10px;font-size:13px;font-weight:600;cursor:pointer}
  .btn-wallet:hover{border-color:var(--accent)}
  .hero{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:22px 24px;margin-bottom:20px;display:grid;grid-template-columns:1.4fr 1fr;gap:20px;align-items:center}
  .hero h2{font-size:24px;font-weight:800;margin-bottom:8px;line-height:1.2}
  .hero p{color:var(--muted);font-size:14px;line-height:1.55}
  .pills{display:grid;grid-template-columns:1fr 1fr;gap:10px}
  .pill{background:var(--card2);border:1px solid var(--line);border-radius:12px;padding:12px}
  .pill b{display:block;font-size:16px;color:var(--accent);margin-bottom:2px}
  .pill span{font-size:12px;color:var(--muted)}
  .tabs{display:flex;gap:8px;margin-bottom:16px;flex-wrap:wrap}
  .tab{background:var(--card);color:var(--muted);border:1px solid var(--line);padding:10px 16px;border-radius:12px;font-size:14px;font-weight:600;cursor:pointer}
  .tab.active{background:rgba(34,211,238,.12);color:var(--txt);border-color:rgba(34,211,238,.5)}
  .panel{display:none;background:var(--card);border:1px solid var(--line);border-radius:18px;padding:24px}
  .panel.active{display:block}
  .grid2{display:grid;grid-template-columns:1fr 1fr;gap:14px}
  .field{margin-bottom:14px}
  label{display:block;font-size:12px;font-weight:600;color:var(--muted);margin-bottom:6px;text-transform:uppercase;letter-spacing:.4px}
  input,select,textarea{width:100%;background:var(--card2);border:1px solid #293548;color:var(--txt);border-radius:10px;padding:11px 13px;font-size:14px;outline:none}
  input:focus,select:focus,textarea:focus{border-color:var(--accent)}
  textarea{min-height:120px;font-family:ui-monospace,Consolas,monospace;font-size:13px}
  .row-btns{display:flex;gap:10px;flex-wrap:wrap;margin-top:8px}
  .btn-primary{background:linear-gradient(90deg,#06b6d4,#10b981);color:#04131c;border:none;padding:12px 20px;border-radius:10px;font-size:14px;font-weight:800;cursor:pointer}
  .btn-sec{background:#1e293b;color:var(--txt);border:1px solid #334155;padding:12px 18px;border-radius:10px;font-size:14px;font-weight:600;cursor:pointer}
  .out{margin-top:16px;background:var(--card2);border:1px solid var(--line);border-radius:12px;padding:14px;font-family:ui-monospace,Consolas,monospace;font-size:12.5px;color:#cbd5e1;white-space:pre-wrap;word-break:break-word;display:none}
  .out.show{display:block}
  .foot{margin-top:26px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:12px;color:var(--muted);font-size:12.5px}
  .foot a{color:var(--accent);text-decoration:none}
  @media(max-width:760px){.hero,.grid2{grid-template-columns:1fr}}
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div class="brand">
      <div class="logo">HP</div>
      <div>
        <h1>HopPay</h1>
        <small>Routed Solana Payroll &amp; Multi-Send · Powered by MultiHopper</small>
      </div>
    </div>
    <div class="actions">
      <span class="badge ${badgeClass}">${badgeText}</span>
      <button id="walletBtn" class="btn-wallet" onclick="connectWallet()">Connect Solana Wallet</button>
    </div>
  </header>

  <section class="hero">
    <div>
      <h2>Discreet multi-hop payouts with built-in TRM Labs compliance.</h2>
      <p>Send SOL, USDC, or USDT across configurable on-chain hops and arrival windows, or run 20-recipient DAO payroll and token distributions in one routed flow. Funds stay non-custodial in MultiHopper program vaults.</p>
    </div>
    <div class="pills">
      <div class="pill"><b>0.50%</b><span>Standard route fee (0.25% partner share)</span></div>
      <div class="pill"><b>Up to 20</b><span>Recipients per Multi-Send batch</span></div>
      <div class="pill"><b>TRM Labs</b><span>Smart-contract screening built in</span></div>
      <div class="pill"><b>MCP Ready</b><span>Agentic POST /mcp tool endpoint</span></div>
    </div>
  </section>

  <div class="tabs">
    <button class="tab active" onclick="switchTab('single',this)">Single Private Send</button>
    <button class="tab" onclick="switchTab('multi',this)">Multi-Send Payroll (CSV)</button>
    <button class="tab" onclick="switchTab('track',this)">Track Route &amp; Usage</button>
  </div>

  <div id="tab-single" class="panel active">
    <div class="grid2">
      <div class="field">
        <label>Token</label>
        <select id="s-token">
          <option value="USDC">USDC (Solana)</option>
          <option value="SOL">SOL (Native)</option>
          <option value="USDT">USDT (Solana)</option>
        </select>
      </div>
      <div class="field">
        <label>Amount</label>
        <input id="s-amount" type="text" value="100" placeholder="100" />
      </div>
    </div>
    <div class="field">
      <label>Recipient Solana Wallet</label>
      <input id="s-recipient" type="text" placeholder="Recipient base58 Solana address" />
    </div>
    <div class="grid2">
      <div class="field">
        <label>Hop Count (2–12)</label>
        <input id="s-hops" type="number" min="2" max="12" value="5" />
      </div>
      <div class="field">
        <label>Target Arrival Window (seconds)</label>
        <input id="s-arrival" type="number" min="30" max="86400" value="180" />
      </div>
    </div>
    <div class="row-btns">
      <button class="btn-sec" onclick="estimateSingle()">Estimate Route Fee</button>
      <button class="btn-primary" onclick="createSingle()">Create Routed Transfer</button>
      <button id="btn-sign-single" class="btn-sec" style="display:none;border-color:var(--green);color:#6ee7b7" onclick="signLatest('single')">Sign &amp; Send via Phantom</button>
      <button class="btn-sec" onclick="exportReceipt('single','csv')">Receipt CSV</button>
      <button class="btn-sec" onclick="exportReceipt('single','json')">Receipt JSON</button>
    </div>
    <pre id="out-single" class="out"></pre>
  </div>

  <div id="tab-multi" class="panel">
    <div class="grid2">
      <div class="field">
        <label>Batch Token</label>
        <select id="m-token">
          <option value="USDC">USDC (Solana)</option>
          <option value="SOL">SOL (Native)</option>
          <option value="USDT">USDT (Solana)</option>
        </select>
      </div>
      <div class="field">
        <label>Hops per Route (2–12)</label>
        <input id="m-hops" type="number" min="2" max="12" value="4" />
      </div>
    </div>
    <div class="field">
      <label>Recipients CSV (up to 20 lines: wallet, amount)</label>
      <textarea id="m-csv" placeholder="9vukPnZVjyGdqxM3779QQh4AcGhC99oPsLhfg77gJW2Q, 250&#10;So11111111111111111111111111111111111111112, 125"></textarea>
    </div>
    <div class="row-btns">
      <button class="btn-sec" onclick="estimateMulti()">Validate &amp; Quote Batch</button>
      <button class="btn-primary" onclick="createMulti()">Create Multi-Send Payout</button>
      <button id="btn-sign-multi" class="btn-sec" style="display:none;border-color:var(--green);color:#6ee7b7" onclick="signLatest('multi')">Sign Batch via Phantom</button>
      <button class="btn-sec" onclick="exportReceipt('multi','csv')">Payroll Receipt CSV</button>
      <button class="btn-sec" onclick="exportReceipt('multi','json')">Payroll Receipt JSON</button>
    </div>
    <pre id="out-multi" class="out"></pre>
  </div>

  <div id="tab-track" class="panel">
    <div class="grid2">
      <div class="field">
        <label>Transfer ID</label>
        <input id="t-id" type="text" placeholder="tr_..." />
      </div>
      <div class="field" style="display:flex;align-items:flex-end;gap:10px;flex-wrap:wrap">
        <button class="btn-primary" onclick="trackTransfer()">Check Status</button>
        <button class="btn-sec" onclick="checkUsage()">Integration Usage</button>
        <button class="btn-sec" onclick="exportReceipt('track','csv')">Export CSV</button>
        <button class="btn-sec" onclick="exportReceipt('track','json')">Export JSON</button>
      </div>
    </div>
    <pre id="out-track" class="out"></pre>
    <div class="field" style="margin-top:18px">
      <label>Watch several transfers (one ID per line, up to 20)</label>
      <textarea id="w-ids" placeholder="Transfer IDs"></textarea>
    </div>
    <div class="row-btns">
      <button class="btn-primary" onclick="startWatch()">Watch Batch</button>
      <button class="btn-sec" onclick="stopWatch('Stopped.')">Stop</button>
    </div>
    <pre id="out-watch" class="out"></pre>
  </div>

  <footer class="foot">
    <span>Non-custodial Solana routing via MultiHopper API · Built for DePIN &amp; DAO treasuries</span>
    <span>
      <a href="/health">Health</a> ·
      <a href="https://t.me/akepo_depin_bot/app" target="_blank">DePIN Pulse Mini App</a> ·
      <a href="https://nguyenhuuthang1206-byte.github.io/multichain-swap-hub/" target="_blank">MultiChainSwapHub</a>
    </span>
  </footer>
</div>

<script>
let connectedWallet = "";
let connectedProvider = null;
const lastResults = { single: null, multi: null, track: null };

function switchTab(id, btn){
  document.querySelectorAll('.tab').forEach(b=>b.classList.remove('active'));
  document.querySelectorAll('.panel').forEach(p=>p.classList.remove('active'));
  btn.classList.add('active');
  document.getElementById('tab-'+id).classList.add('active');
}
async function connectWallet(){
  const provider = window.phantom?.solana || window.solana || window.solflare;
  if(!provider){ alert('Install Phantom, Solflare, or Backpack to sign live Solana transfers.'); return; }
  try {
    const resp = await provider.connect();
    connectedProvider = provider;
    connectedWallet = resp.publicKey.toString();
    document.getElementById('walletBtn').textContent = 'Phantom: ' + connectedWallet.slice(0,4)+'...'+connectedWallet.slice(-4);
  } catch(e){ alert('Wallet connection cancelled'); }
}
function show(id, data){
  const el = document.getElementById(id);
  el.textContent = typeof data === 'string' ? data : JSON.stringify(data, null, 2);
  el.classList.add('show');
}
function extractUnsignedTx(res){
  if(!res || typeof res !== 'object') return null;
  return res.unsignedTransaction || res.serializedTransaction || res.transaction || res.data?.unsignedTransaction || res.data?.transaction || null;
}
function b64ToBytes(b64){
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++) out[i] = bin.charCodeAt(i);
  return out;
}
async function signLatest(mode){
  const res = lastResults[mode];
  const txB64 = extractUnsignedTx(res);
  if(!txB64){ show('out-'+mode, 'No unsigned transaction payload returned yet. Create a transfer first.'); return; }
  if(!connectedProvider){ await connectWallet(); if(!connectedProvider) return; }
  try {
    show('out-'+mode, 'Requesting Phantom signature...');
    const bytes = b64ToBytes(txB64);
    const sigRes = connectedProvider.signAndSendTransaction
      ? await connectedProvider.signAndSendTransaction({ serialize: () => bytes, serializeMessage: () => bytes })
      : await connectedProvider.request({ method: 'signAndSendTransaction', params: { message: txB64 } });
    const sig = sigRes?.signature || String(sigRes || '');
    lastResults[mode] = { ...res, txSignature: sig, solscanUrl: sig ? 'https://solscan.io/tx/' + sig : '' };
    show('out-'+mode, lastResults[mode]);
  } catch(e){
    show('out-'+mode, { error: 'Phantom signing cancelled or rejected', detail: String(e?.message || e) });
  }
}
function buildReceiptRow(mode, res){
  const now = new Date().toISOString();
  const id = res?.transferId || res?.id || res?.data?.id || 'quote-' + Date.now();
  const token = mode === 'single' ? document.getElementById('s-token').value : (mode === 'multi' ? document.getElementById('m-token').value : (res?.token || 'SOL/USDC'));
  const amount = mode === 'single' ? document.getElementById('s-amount').value : (res?.totalAmountTokens || res?.amountTokens || '');
  const hops = mode === 'single' ? document.getElementById('s-hops').value : (mode === 'multi' ? document.getElementById('m-hops').value : (res?.hops || ''));
  return {
    timestamp_utc: now,
    mode,
    transfer_id: id,
    source_wallet: connectedWallet || 'not_connected',
    token,
    amount,
    hops,
    fee_pct: '0.50%',
    compliance: 'TRM Labs Screened',
    tx_signature: res?.txSignature || '',
    status: res?.status || (res?.ok === false ? 'error' : 'quoted_or_created')
  };
}
function downloadFile(filename, content, mime){
  const blob = new Blob([content], { type: mime });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); }, 250);
}
function exportReceipt(mode, fmt){
  const res = lastResults[mode];
  if(!res){ show('out-'+mode, 'Run a quote, transfer, or status check first to generate a receipt.'); return; }
  const row = buildReceiptRow(mode, res);
  const stamp = row.timestamp_utc.replace(/[:.]/g,'-').slice(0,19);
  if(fmt === 'json'){
    downloadFile('hoppay-receipt-' + mode + '-' + stamp + '.json', JSON.stringify({ receipt: row, raw: res }, null, 2), 'application/json');
  } else {
    const keys = Object.keys(row);
    const esc = v => '"' + String(v ?? '').replace(/"/g,'""') + '"';
    const csv = keys.join(',') + '\\n' + keys.map(k => esc(row[k])).join(',') + '\\n';
    downloadFile('hoppay-receipt-' + mode + '-' + stamp + '.csv', csv, 'text/csv;charset=utf-8');
  }
}
async function postJson(path, body){
  const r = await fetch(path, {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)});
  return r.json();
}
async function estimateSingle(){
  show('out-single', 'Calculating route quote...');
  const res = await postJson('/api/estimate', {
    token: document.getElementById('s-token').value,
    amountTokens: document.getElementById('s-amount').value,
    hops: Number(document.getElementById('s-hops').value)
  });
  lastResults.single = res;
  show('out-single', res);
}
async function createSingle(){
  show('out-single', 'Creating MultiHopper transfer...');
  const res = await postJson('/api/transfers', {
    token: document.getElementById('s-token').value,
    amountTokens: document.getElementById('s-amount').value,
    sourceOwner: connectedWallet || '9vukPnZVjyGdqxM3779QQh4AcGhC99oPsLhfg77gJW2Q',
    recipientWallet: document.getElementById('s-recipient').value.trim(),
    hops: Number(document.getElementById('s-hops').value),
    arrivalSeconds: Number(document.getElementById('s-arrival').value)
  });
  lastResults.single = res;
  document.getElementById('btn-sign-single').style.display = extractUnsignedTx(res) ? 'inline-block' : 'none';
  show('out-single', res);
}
async function estimateMulti(){
  show('out-multi', 'Validating CSV & quoting batch...');
  const res = await postJson('/api/multisend/quote', {
    token: document.getElementById('m-token').value,
    hops: Number(document.getElementById('m-hops').value),
    csv: document.getElementById('m-csv').value
  });
  lastResults.multi = res;
  show('out-multi', res);
}
async function createMulti(){
  show('out-multi', 'Creating Multi-Send routed batch...');
  const res = await postJson('/api/multisend', {
    token: document.getElementById('m-token').value,
    hops: Number(document.getElementById('m-hops').value),
    sourceOwner: connectedWallet || '9vukPnZVjyGdqxM3779QQh4AcGhC99oPsLhfg77gJW2Q',
    csv: document.getElementById('m-csv').value
  });
  lastResults.multi = res;
  document.getElementById('btn-sign-multi').style.display = extractUnsignedTx(res) ? 'inline-block' : 'none';
  show('out-multi', res);
}
async function trackTransfer(){
  const id = document.getElementById('t-id').value.trim();
  if(!id){ show('out-track', 'Enter a transfer ID first.'); return; }
  show('out-track', 'Querying transfer status...');
  const r = await fetch('/api/transfers/'+encodeURIComponent(id));
  const data = await r.json();
  lastResults.track = data;
  show('out-track', data);
}
let watchRun = 0;
const FINAL_STATUS = /^(completed|complete|failed|cancelled|canceled|expired|refunded)$/i;
function parseWatchIds(text){
  return [...new Set(String(text || '').split(/[\\s,]+/).filter(Boolean))].slice(0, 20);
}
async function fetchStatus(id){
  try {
    const r = await fetch('/api/transfers/'+encodeURIComponent(id));
    const d = await r.json();
    if(!r.ok) return { id, status: 'error ' + r.status, done: false };
    const status = String(d.status || d.data?.status || 'unknown');
    return { id, status, done: FINAL_STATUS.test(status) };
  } catch(e){ return { id, status: 'network error', done: false }; }
}
function stopWatch(note){
  watchRun++;
  const el = document.getElementById('out-watch');
  if(note && el.textContent) el.textContent += '\\n' + note;
}
async function startWatch(){
  const ids = parseWatchIds(document.getElementById('w-ids').value);
  if(!ids.length){ show('out-watch', 'Enter at least one transfer ID.'); return; }
  const run = ++watchRun;
  const rows = new Map(ids.map(id => [id, { id, status: 'pending check', done: false }]));
  for(let round = 1; round <= 30; round++){
    for(const row of rows.values()){
      if(row.done) continue;
      const next = await fetchStatus(row.id);
      if(run !== watchRun) return;
      rows.set(row.id, next);
    }
    const all = [...rows.values()];
    const done = all.filter(r => r.done).length;
    show('out-watch', 'Check ' + round + '/30 - ' + done + '/' + all.length + ' finished\\n' + all.map(r => r.id + '  ' + r.status).join('\\n'));
    lastResults.track = { transfers: all };
    if(done === all.length) return;
    await new Promise(res => setTimeout(res, 10000));
    if(run !== watchRun) return;
  }
  stopWatch('Stopped after 30 checks. Press Watch Batch to continue.');
}
async function checkUsage(){
  show('out-track', 'Querying integration usage...');
  const r = await fetch('/api/usage');
  const data = await r.json();
  lastResults.track = data;
  show('out-track', data);
}
</script>
</body>
</html>`;
}
