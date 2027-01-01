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
<title>HopPay: routed Solana payouts for teams</title>
<meta name="description" content="Pay up to 20 people in SOL, USDC or USDT from one CSV. The payout arrives through a route, so the team wallet is not the sender." />
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600&family=IBM+Plex+Sans:wght@400;600;700&display=swap" />
<style>
  :root{--bg:#e9f0e4;--card:#fbfdf9;--card2:#f1f6ed;--line:#bfcfb9;--txt:#14231a;--muted:#4a5c50;--accent:#1d6742;--green:#1d6742;--amber:#8a5a00;--red:#c2371a}
  *{box-sizing:border-box;margin:0;padding:0;font-family:'IBM Plex Sans','Segoe UI',system-ui,sans-serif}
  body{background:var(--bg);color:var(--txt);min-height:100vh;padding:24px 16px 64px}
  .wrap{max-width:980px;margin:0 auto}
  header{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:24px}
  .brand{display:flex;align-items:center;gap:12px}
  .logo{width:38px;height:38px;border-radius:6px;background:var(--txt);display:grid;place-items:center;font-weight:700;color:#e9f0e4;font-size:18px}
  .brand h1{font-size:21px;font-weight:700;letter-spacing:-.4px}
  .brand small{display:block;color:var(--muted);font-size:12px}
  .actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
  .badge{padding:6px 12px;border-radius:999px;font-size:12px;font-weight:700;letter-spacing:.3px}
  .badge-live{background:#dcead4;color:#14502f;border:1px solid #8fb58a}
  .badge-preview{background:#fbf0d6;color:#6b4600;border:1px solid #d9b86a}
  .btn-wallet{background:var(--card);color:var(--txt);border:1px solid var(--txt);padding:8px 14px;border-radius:6px;font-size:13px;font-weight:600;cursor:pointer}
  .btn-wallet:hover{border-color:var(--accent)}
  .hero{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:22px 24px;margin-bottom:20px;display:grid;grid-template-columns:1.4fr 1fr;gap:20px;align-items:center}
  .hero h2{font-size:24px;font-weight:700;margin-bottom:8px;line-height:1.2}
  .hero p{color:var(--muted);font-size:14px;line-height:1.55}
  .pills{display:grid;grid-template-columns:1fr 1fr;gap:10px}
  .pill{background:var(--card2);border:1px solid var(--line);border-radius:6px;padding:12px}
  .pill b{display:block;font-size:16px;color:var(--accent);margin-bottom:2px}
  .pill span{font-size:12px;color:var(--muted)}
  .tabs{display:flex;gap:8px;margin-bottom:16px;flex-wrap:wrap}
  .tab{background:var(--card);color:var(--muted);border:1px solid var(--line);padding:10px 16px;border-radius:6px;font-size:14px;font-weight:600;cursor:pointer}
  .tab.active{background:var(--txt);color:#f1f6ed;border-color:var(--txt)}
  .panel{display:none;background:var(--card);border:1px solid var(--line);border-radius:8px;padding:24px}
  .panel.active{display:block}
  .grid2{display:grid;grid-template-columns:1fr 1fr;gap:14px}
  .field{margin-bottom:14px}
  label{display:block;font-size:12px;font-weight:600;color:var(--muted);margin-bottom:6px;text-transform:uppercase;letter-spacing:.4px}
  input,select,textarea{width:100%;background:var(--card2);border:1px solid #8ba288;color:var(--txt);border-radius:6px;padding:11px 13px;font-size:14px;outline:none}
  input:focus,select:focus,textarea:focus{border-color:var(--accent)}
  textarea{min-height:170px;font-family:'IBM Plex Mono',ui-monospace,Consolas,monospace;font-size:13px}
  .row-btns{display:flex;gap:10px;flex-wrap:wrap;margin-top:8px}
  .btn-primary{background:var(--red);color:#fff;border:none;padding:12px 20px;border-radius:6px;font-size:14px;font-weight:700;cursor:pointer}
  .btn-sec{background:var(--card);color:var(--txt);border:1px solid #8ba288;padding:12px 18px;border-radius:6px;font-size:14px;font-weight:600;cursor:pointer}
  .out{margin-top:16px;background:var(--card2);border:1px solid var(--line);border-radius:6px;padding:14px;font-family:'IBM Plex Mono',ui-monospace,Consolas,monospace;font-size:12.5px;color:var(--txt);white-space:pre-wrap;word-break:break-word;display:none}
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
        <small>Team payouts on Solana, routed by MultiHopper</small>
      </div>
    </div>
    <div class="actions">
      <span class="badge ${badgeClass}">${badgeText}</span>
      <button id="walletBtn" class="btn-wallet" onclick="connectWallet()">Connect Solana Wallet</button>
    </div>
  </header>

  <section class="hero">
    <div>
      <h2>Pay your team without putting the treasury next to every name.</h2>
      <p>Paste a CSV, check the total, sign once. Up to 20 people are paid from route wallets and not from yours. Every transfer stays public on Solana, so this is not anonymity: amounts are visible and a determined analyst can still follow a route.</p>
    </div>
    <div class="pills">
      <div class="pill"><b>0.50%</b><span>of the amount delivered</span></div>
      <div class="pill"><b>20 people</b><span>per run, one signature</span></div>
      <div class="pill"><b>$0.04</b><span>to screen each wallet</span></div>
      <div class="pill"><b>Beta</b><span>route contracts are not audited yet</span></div>
    </div>
  </section>

  <div class="tabs">
    <button class="tab active" onclick="switchTab('single',this)">Single payment</button>
    <button class="tab" onclick="switchTab('multi',this)">Team payout (CSV)</button>
    <button class="tab" onclick="switchTab('track',this)">Track</button>
  </div>

  <div id="tab-single" class="panel active">
    <div class="grid2">
      <div class="field">
        <label>Token</label>
        <select id="s-token">
          <option value="SOL">SOL (Native)</option>
          <option value="USDC">USDC (Solana)</option>
          <option value="USDT">USDT (Solana)</option>
        </select>
      </div>
      <div class="field">
        <label>Amount</label>
        <input id="s-amount" type="text" value="0.01" placeholder="0.01" />
      </div>
    </div>
    <div class="field">
      <label>Recipient Solana Wallet</label>
      <input id="s-recipient" type="text" placeholder="Recipient base58 Solana address" />
    </div>
    <div class="grid2">
      <div class="field">
        <label>Hop Count (1–10)</label>
        <input id="s-hops" type="number" min="1" max="10" value="3" />
      </div>
      <div class="field">
        <label>Target Arrival Window (seconds)</label>
        <input id="s-arrival" type="number" min="30" max="86400" value="600" />
      </div>
    </div>
    <div class="row-btns">
      <button class="btn-sec" onclick="estimateSingle()">Check total</button>
      <button class="btn-primary" onclick="createSingle()">Create payment</button>
      <button id="btn-sign-single" class="btn-sec" style="display:none;border-color:var(--green);color:var(--green)" onclick="signLatest('single')">Sign &amp; Send via Phantom</button>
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
          <option value="SOL">SOL (Native)</option>
          <option value="USDC">USDC (Solana)</option>
          <option value="USDT">USDT (Solana)</option>
        </select>
      </div>
      <div class="field">
        <label>Hops per Route (1–10)</label>
        <input id="m-hops" type="number" min="1" max="10" value="3" />
      </div>
    </div>
    <div class="field">
      <label>Recipients: wallet and amount, up to 20 rows. A header or a name column is fine.</label>
      <textarea id="m-csv" placeholder="9vukPnZVjyGdqxM3779QQh4AcGhC99oPsLhfg77gJW2Q, 250&#10;So11111111111111111111111111111111111111112, 125"></textarea>
    </div>
    <div class="row-btns">
      <button class="btn-sec" onclick="estimateMulti()">Check list and total</button>
      <button class="btn-primary" onclick="createMulti()">Create payout</button>
      <button id="btn-sign-multi" class="btn-sec" style="display:none;border-color:var(--green);color:var(--green)" onclick="signLatest('multi')">Sign Batch via Phantom</button>
      <button class="btn-sec" onclick="exportReceipt('multi','csv')">Receipt CSV</button>
      <button class="btn-sec" onclick="exportReceipt('multi','json')">Receipt JSON</button>
    </div>
    <pre id="out-multi" class="out"></pre>
  </div>

  <div id="tab-track" class="panel">
    <div class="grid2">
      <div class="field">
        <label>Transfer ID</label>
        <input id="t-id" type="text" placeholder="64-character transfer ID" />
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
    <span>Built on the MultiHopper API. HopPay never holds your keys or funds.</span>
    <span>
      <a href="https://github.com/nguyenhuuthang1206-byte/hoppay-multihopper/blob/main/deck/HopPay_Pitch_Deck.pdf" target="_blank">Pitch deck</a> ·
      <a href="/health">Health</a> ·
      <a href="https://t.me/akepo_depin_bot/app" target="_blank">DePIN Pulse Mini App</a> ·
      <a href="https://nguyenhuuthang1206-byte.github.io/multichain-swap-hub/" target="_blank">MultiChainSwapHub</a>
    </span>
  </footer>
</div>

<script src="https://cdn.jsdelivr.net/npm/@solana/web3.js@1.98.4/lib/index.iife.min.js" integrity="sha384-I45YF+S0YGWIolUyTksLk9TNtTqaDgZg8e6T1OoBoJvvFmphqYNIPZw3Kl0TkZNN" crossorigin="anonymous"></script>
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
    return true;
  } catch(e){ return false; }
}
function show(id, data){
  const el = document.getElementById(id);
  el.textContent = typeof data === 'string' ? data : JSON.stringify(data, null, 2);
  el.classList.add('show');
}
const PROGRAMS = {
  token: 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA',
  ata: 'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL'
};
const TOKEN_DECIMALS = { SOL: 9, USDC: 6, USDT: 6 };
function rawToUi(raw, decimals){
  const s = String(raw).padStart(decimals + 1, '0');
  const frac = s.slice(-decimals).replace(/0+$/, '');
  return s.slice(0, -decimals) + (frac ? '.' + frac : '');
}
function isPayable(res){ return Boolean(res && res.status === 'awaiting_payment' && res.payment && res.payment.address); }
function u64le(value){
  let v = BigInt(value);
  const out = new Uint8Array(8);
  for(let i=0;i<8;i++){ out[i] = Number(v & 255n); v >>= 8n; }
  return out;
}
// One plain payment: a SOL transfer, or a token transfer plus its SOL fees in the same transaction.
function buildPaymentTx(web3, res, payerAddress, blockhash){
  const payer = new web3.PublicKey(payerAddress);
  const to = new web3.PublicKey(res.payment.address);
  const tx = new web3.Transaction({ feePayer: payer, recentBlockhash: blockhash });
  if(!res.tokenMint){
    return tx.add(web3.SystemProgram.transfer({ fromPubkey: payer, toPubkey: to, lamports: BigInt(res.payment.amount) }));
  }
  const program = new web3.PublicKey(PROGRAMS.token);
  const mint = new web3.PublicKey(res.tokenMint);
  const source = web3.PublicKey.findProgramAddressSync(
    [payer.toBytes(), program.toBytes(), mint.toBytes()], new web3.PublicKey(PROGRAMS.ata))[0];
  const data = new Uint8Array(10);
  data[0] = 12; // TransferChecked
  data.set(u64le(res.payment.amount), 1);
  data[9] = 6; // USDC and USDT
  tx.add(new web3.TransactionInstruction({
    programId: program,
    keys: [
      { pubkey: source, isSigner: false, isWritable: true },
      { pubkey: mint, isSigner: false, isWritable: false },
      { pubkey: new web3.PublicKey(res.payment.tokenAccount), isSigner: false, isWritable: true },
      { pubkey: payer, isSigner: true, isWritable: false }
    ],
    data
  }));
  if(BigInt(res.payment.solAmount || 0) > 0n){
    tx.add(web3.SystemProgram.transfer({ fromPubkey: payer, toPubkey: to, lamports: BigInt(res.payment.solAmount) }));
  }
  return tx;
}
function describeQuote(res, token){
  if(!res || res.error) return 'Fix this first: ' + ((res && res.error) || 'no answer from the server');
  const e = res.estimate || res;
  const people = res.recipientCount || 1;
  const sol = e.estimatedSolFees;
  const usd = sol !== null && e.solPriceUsd ? '  (about $' + (sol * e.solPriceUsd).toFixed(2) + ')' : '';
  const rows = (res.destinations || []).map((d, i) => String(i + 1).padStart(2) + '  ' + d.address.slice(0, 6) + '...' + d.address.slice(-4)
    + '  ' + rawToUi(d.amount, TOKEN_DECIMALS[token]).padStart(12) + ' ' + token);
  return 'Estimate. Nothing has been created or sent.\\n\\n'
    + 'People        ' + people + '\\n'
    + 'They receive  ' + (res.totalTokens || e.amountTokens) + ' ' + token + '\\n'
    + 'Route fee     ' + e.estimatedFeeTokens + ' ' + token + '  (0.5%)\\n'
    + 'Other fees    ' + (sol === null ? 'shown before you sign' : sol.toFixed(6) + ' SOL' + usd) + '\\n'
    + 'Hops          ' + e.hops
    + (rows.length ? '\\n\\n' + rows.join('\\n') : '');
}
function describeCreated(mode, res){
  if(!isPayable(res)) return res;
  const token = document.getElementById(mode === 'single' ? 's-token' : 'm-token').value;
  const dec = TOKEN_DECIMALS[token];
  const sol = res.payment.solAmount ? ' + ' + rawToUi(res.payment.solAmount, 9) + ' SOL fees' : '';
  return 'Ready to sign. Nothing has been sent yet.\\n\\n'
    + 'You pay       ' + rawToUi(res.payment.amount, dec) + ' ' + token + sol + '\\n'
    + 'Delivered     ' + rawToUi(res.amount, dec) + ' ' + token + '\\n'
    + 'Pay before    ' + res.payment.payBy + '\\n'
    + 'Refunds go to ' + res.refundAddress + '\\n'
    + 'Transfer ID   ' + res.transferId;
}
async function requireWallet(mode){
  if(connectedProvider || await connectWallet()) return true;
  show('out-'+mode, 'Connect a wallet first. It pays for the transfer and receives any refund.');
  return false;
}
async function signLatest(mode){
  const res = lastResults[mode];
  if(!isPayable(res)){ show('out-'+mode, 'Create a transfer first.'); return; }
  if(!(await requireWallet(mode))) return;
  if(connectedWallet !== res.refundAddress){ show('out-'+mode, 'This transfer was created for another wallet. Create it again.'); return; }
  try {
    show('out-'+mode, 'Waiting for your wallet...\\n\\n' + describeCreated(mode, res));
    const bh = await (await fetch('/api/blockhash')).json();
    if(!bh.blockhash) throw new Error(bh.error || 'No recent blockhash');
    const tx = buildPaymentTx(window.solanaWeb3, res, connectedWallet, bh.blockhash);
    const sigRes = await connectedProvider.signAndSendTransaction(tx);
    const sig = String(sigRes?.signature || sigRes || '');
    lastResults[mode] = { ...res, txSignature: sig, solscanUrl: 'https://solscan.io/tx/' + sig };
    document.getElementById('btn-sign-'+mode).style.display = 'none';
    await followTransfer(mode);
  } catch(e){
    show('out-'+mode, { error: 'Payment was not sent', detail: String(e?.message || e) });
  }
}
async function followTransfer(mode){
  const paid = lastResults[mode];
  for(let i = 0; i < 90; i++){
    if(lastResults[mode].transferId !== paid.transferId) return;
    try {
      const r = await fetch('/api/transfers/' + paid.transferId);
      if(r.ok) lastResults[mode] = { ...paid, ...(await r.json()) };
    } catch(e){ /* keep the last known state and try again */ }
    const cur = lastResults[mode];
    const hops = cur.progress?.hops ? '\\nHops        ' + cur.progress.hops.done + '/' + cur.progress.hops.total : '';
    show('out-'+mode, 'Payment sent.\\n\\nStatus      ' + cur.status + hops
      + '\\nTransfer ID ' + cur.transferId + '\\nSignature   ' + cur.txSignature + '\\nSolscan     ' + cur.solscanUrl);
    if(FINAL_STATUS.test(cur.status)) return;
    await new Promise(done => setTimeout(done, 10000));
  }
}
function buildReceiptRow(mode, res){
  const now = new Date().toISOString();
  const id = res?.transferId || res?.id || '';
  const paid = Boolean(res?.txSignature) || /^(screening|in_transit|paying|delivered|completed)$/.test(res?.status || '');
  const token = mode === 'single' ? document.getElementById('s-token').value : (mode === 'multi' ? document.getElementById('m-token').value : (res?.tokenMint || (res?.transferId ? 'SOL' : '')));
  const amount = mode === 'single' ? document.getElementById('s-amount').value : (res?.totalTokens || (res?.amount ? rawToUi(res.amount, res.tokenMint ? 6 : 9) : ''));
  const hops = mode === 'single' ? document.getElementById('s-hops').value : (mode === 'multi' ? document.getElementById('m-hops').value : (res?.progress?.hops?.total || ''));
  return {
    timestamp_utc: now,
    mode,
    transfer_id: id,
    source_wallet: res?.payer || res?.refundAddress || connectedWallet || 'not_connected',
    token,
    amount,
    hops,
    fee_pct: '0.50%',
    total_paid_raw: res?.payment?.amount || '',
    screening: /^(in_transit|paying|delivered|completed)$/.test(res?.status || '') ? 'passed' : (paid ? 'pending' : 'not_run'),
    tx_signature: res?.txSignature || '',
    status: res?.status || (res?.error ? 'error' : 'quoted')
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
  show('out-single', describeQuote(res, document.getElementById('s-token').value));
}
async function createSingle(){
  if(!(await requireWallet('single'))) return;
  show('out-single', 'Creating MultiHopper transfer...');
  const res = await postJson('/api/transfers', {
    token: document.getElementById('s-token').value,
    amountTokens: document.getElementById('s-amount').value,
    sourceOwner: connectedWallet,
    recipientWallet: document.getElementById('s-recipient').value.trim(),
    hops: Number(document.getElementById('s-hops').value),
    arrivalSeconds: Number(document.getElementById('s-arrival').value)
  });
  lastResults.single = res;
  document.getElementById('btn-sign-single').style.display = isPayable(res) ? 'inline-block' : 'none';
  show('out-single', describeCreated('single', res));
}
async function estimateMulti(){
  show('out-multi', 'Validating CSV & quoting batch...');
  const res = await postJson('/api/multisend/quote', {
    token: document.getElementById('m-token').value,
    hops: Number(document.getElementById('m-hops').value),
    csv: document.getElementById('m-csv').value
  });
  lastResults.multi = res;
  show('out-multi', describeQuote(res, document.getElementById('m-token').value));
}
async function createMulti(){
  if(!(await requireWallet('multi'))) return;
  show('out-multi', 'Creating Multi-Send routed batch...');
  const res = await postJson('/api/multisend', {
    token: document.getElementById('m-token').value,
    hops: Number(document.getElementById('m-hops').value),
    sourceOwner: connectedWallet,
    csv: document.getElementById('m-csv').value
  });
  lastResults.multi = res;
  document.getElementById('btn-sign-multi').style.display = isPayable(res) ? 'inline-block' : 'none';
  show('out-multi', describeCreated('multi', res));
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
const FINAL_STATUS = /^(delivered|completed|complete|failed|cancelled|canceled|expired|refunded|payment_window_closed)$/i;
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
