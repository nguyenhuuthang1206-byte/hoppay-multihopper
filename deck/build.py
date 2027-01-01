"""Builds deck/index.html. Every price on the fee slide is computed here from the published price lists."""
from pathlib import Path
SOL = 60.7          # USD, from the app's fee estimate on 1 Jan 2027 ($0.04 per screen = 658,761 lamports)
N = 20              # people in one run
def hoppay(p):      # 0.5% + $0.04 x 21 screens + 3 hops x 0.002 SOL (ramps from $50 to $500) + 26 x 7,000 lamports
    ramp = min(1, max(0, (N*p - 50)/450))
    return .005*N*p + .04*(N+1) + (ramp*.002*3 + 26*7000/1e9)*SOL
def cloak(p):       # 0.3% + 0.45 per payout
    return N*(.003*p + .45)
even = next(p/10 for p in range(10, 5000) if hoppay(p/10) >= cloak(p/10))
print('break-even', even, {p: (round(hoppay(p), 2), round(cloak(p), 2)) for p in (50, 100, 150, 200, 300)})

X = lambda p: 76 + p*(760/300)
Y = lambda v: 430 - v*(390/35)
def path(f): return 'M' + ' L'.join(f'{X(p):.1f} {Y(f(p)):.1f}' for p in range(10, 301, 5))
grid = ''.join(f'<line x1="70" x2="830" y1="{Y(v):.1f}" y2="{Y(v):.1f}" stroke="#c9d6c4"/><text x="58" y="{Y(v)+6:.1f}" text-anchor="end">${v}</text>' for v in (0, 10, 20, 30))
ticks = ''.join(f'<text x="{X(p):.1f}" y="466" text-anchor="middle">${p}</text>' for p in (50, 100, 150, 200, 250, 300))
chart = f'''<svg viewBox="0 0 980 510" role="img" aria-label="Fee for a 20 person run by average payout">{grid}{ticks}
<line x1="{X(even):.1f}" x2="{X(even):.1f}" y1="{Y(hoppay(even)):.1f}" y2="430" stroke="#14231a" stroke-dasharray="4 5"/>
<path d="{path(cloak)}" fill="none" stroke="#7d8d80" stroke-width="4"/><path d="{path(hoppay)}" fill="none" stroke="#c2371a" stroke-width="6"/>
<circle cx="{X(even):.1f}" cy="{Y(hoppay(even)):.1f}" r="8" fill="#14231a"/>
<text x="842" y="{Y(hoppay(300))+6:.1f}" class="lab" fill="#c2371a">HopPay</text><text x="842" y="{Y(cloak(300))+10:.1f}" class="lab" fill="#4a5c50">Cloak</text>
<text x="{X(even)-14:.1f}" y="{Y(hoppay(even))-22:.1f}" text-anchor="end" class="lab">equal at ${even:.0f} each</text>
<text x="450" y="503" text-anchor="middle">average payout per person</text></svg>'''

slides = []
def slide(kind, title, body, src=''):
    n = len(slides) + 1
    slides.append(f'<section class="s {kind}"><div class="holes l"></div><div class="holes r"></div><div class="in">'
                  f'{f"<h2>{title}</h2>" if title else ""}{body}<footer><span>{src}</span><b>HopPay&nbsp;&nbsp;{n}</b></footer></div></section>')
def rows(data, cls=''):
    return f'<table class="bar {cls}">' + ''.join('<tr>' + ''.join(f'<{"th" if i == 0 else "td"}>{c}</{"th" if i == 0 else "td"}>' for c in r) + '</tr>' for i, r in enumerate(data)) + '</table>'

slide('cover', '', '''<div class="two a"><div><p class="brand">HopPay</p><h1>Pay the team.<br>Keep the treasury off the payslip.</h1>
<p class="lead">One CSV, one signature, up to 20 people paid in SOL, USDC or USDT on Solana.</p></div>'''
 + '<div>' + rows([['Paid to', 'Paid by', 'USDC'], ['Designer', '<s>Team treasury</s>', '180'], ['Front-end', '<s>Team treasury</s>', '240'], ['Translator', '<s>Team treasury</s>', '60'], ['Bounty winner', '<s>Team treasury</s>', '150'], ['All four', '<em>Route wallets</em>', '630']], 'big') + '</div></div>',
 'Superteam Vietnam Winter Challenge, January 2027. Example names and amounts.')

slide('', 'One payout shows everyone what everyone earns', '<div class="two"><div><p class="lead">A contributor gets paid from the treasury. They open the transaction, click the sender, and read the rest of the payroll.</p><ul><li>Colleagues compare pay.</li><li>Suppliers see how much is left before they quote.</li><li>Strangers learn which wallets were just paid.</li></ul><p>A new wallet for each payday hides this for a while. Someone has to fund it, and that transfer is public too.</p></div><div><p class="cap">What the contributor sees after one click</p>'
 + rows([['Treasury sent to', 'When', 'USDC'], ['You', 'today', '60'], ['Front-end', 'today', '240'], ['Designer', 'today', '180'], ['Advisor', '3 days ago', '1,500'], ['Audit firm', '9 days ago', '18,000'], ['Balance left', '', '41,200']], 'big last') + '</div></div>', 'Illustration with invented amounts.')

slide('', 'Paste the list, check the total, sign once', '<div class="two b"><div><ol><li><b>Paste.</b> Any spreadsheet export with one wallet and one amount per row. Mistakes come back with a line number.</li><li><b>Check.</b> The exact total appears before the wallet asks for anything.</li><li><b>Sign.</b> One plain payment. The route pays each person, and HopPay follows it until delivery.</li><li><b>File.</b> Receipts export as CSV or JSON for the accountant.</li></ol><p>HopPay never holds keys or funds. Routing runs on MultiHopper, which screens the payer and every payee before the route moves money.</p></div><figure><img src="img/app.png" alt="HopPay team payout screen with a six person list and its fee estimate"></figure></div>', 'HopPay 1.3 with an example list.')

slide('', 'It works on mainnet: 11 minutes, 0.0008 SOL', '<p class="lead">First real payment, 23 December 2026. I sent 0.001 SOL from my wallet back to itself, through three hops.</p>'
 + rows([['UTC', 'Step', 'Sender on the explorer'], ['17:02:24', 'I sign one payment', 'my wallet'], ['17:05:20', 'First hop', 'route wallet'], ['17:09:50', 'Second hop', 'route wallet'], ['17:12:30', 'Third hop', 'route wallet'], ['17:13:20', 'Delivered: five wallets pay 0.0002 SOL each', '<em>five route wallets</em>']], 'big')
 + '<div class="facts"><p><b>0.00082 SOL</b> total cost</p><p><b>3</b> hops</p><p><b>17 of 17</b> automated tests pass</p></div>', 'Payment: <a href="https://solscan.io/tx/5UagXHhP1CsKerCHsAeNhwd5n68kZUT4wkNC6cdqSNqjDLdSrVLY1pNKwSwfP31TTNSEStpa3j4w2jjrzP2zVhDc">solscan.io/tx/5UagXHhP&hellip;VhDc</a>. A test by the builder with one payee. A run with several payees has not been tried on mainnet yet.')

slide('', 'What HopPay hides, and what it does not', '<div class="two"><div><h3>No longer visible at a glance</h3><ul class="big"><li>The treasury as the sender of a payout</li><li>A list of colleagues one click away</li><li>The balance left after payday</li></ul></div><div><h3>Still public</h3><ul class="big"><li>Every amount and every recipient</li><li>The route, for an analyst who matches time and amount</li><li>The first payment out of the treasury</li></ul></div></div><p class="note">This is discretion, not anonymity. MultiHopper is in beta and has not published an audit, so a first run should be small. If screening refuses a wallet, the amount and the other fees come back and the screening fee is kept.</p>', 'MultiHopper security model, multi-destination guide and pricing pages, read 1 January 2027.')

slide('', f'Cheaper than a shielded pool below ${even:.0f} each', f'<div class="two c"><figure>{chart}<figcaption>Fee for one run of 20 people, USDC, three hops</figcaption></figure><div>'
 + rows([['', 'Payee can open the treasury', 'Amounts public'], ['Direct transfer', 'yes', 'yes'], ['Squads, Streamflow', 'yes', 'yes'], ['Cloak Payroll', 'no', 'no'], ['<b>HopPay</b>', '<b>not directly</b>', '<b>yes</b>']])
 + f'<p>Cloak hides more and suits salaries. It charges 0.45 USDC on every payout, which is heavy on a $50 bounty: ${cloak(50):.0f} for the run against ${hoppay(50):.2f} here.</p><p>That gap is our opening: bounties, prizes, small contributor pay.</p></div></div>',
 'List prices: HopPay 0.5% + $0.04 per wallet + hop and network fees, SOL at $60.70. Cloak 0.3% + 0.45 (Solana Compass, 29 Sep 2026); its launch promotion charged 0% on that date.')

slide('', 'First market: sponsors who already pay on Solana', '<div class="two d"><div><p class="huge">2,910</p><p class="lead">sponsors have joined Superteam Earn. Rewards from outside sponsors go straight to the winner&rsquo;s wallet.</p><p>Wider demand is growing too: 9.6% of 1,600 crypto professionals surveyed in 2024 were paid in crypto, three times the share a year before.</p></div><div><p class="cap">If one sponsor in ten used HopPay monthly</p>'
 + rows([['Assumption', 'Value'], ['Teams', '291'], ['Payout run per team', '$2,000 a month'], ['Volume', '$582,000 a month'], ['HopPay share', '0.25%'], ['Income', '$1,455 a month']], 'big last')
 + '<p>That covers a solo product and not a company. Saved lists and accounting export are the paid features to test next.</p></div></div>', 'Sponsor sign-ups, not all active: superteam.fun/earn, 1 January 2027. Survey: Pantera Capital, via Cointelegraph, 6 August 2025. The table is a scenario, not a forecast.')

slide('', 'Users today: zero. How we get to the first 100', rows([['By', 'Goal', 'How'], ['16 Jan', '10 conversations', 'Ask sponsors who paid winners in the last month: did a payee ever look up your treasury, and what did you do about it?'], ['15 Feb', '5 teams, one real run each', 'Runs of $50 or less, where the hop fee is zero. I sit with each team for the first one.'], ['31 Mar', '30 payers', 'Superteam Vietnam sponsors and hackathon organisers, right after winners are announced.'], ['30 Jun', '100 payers', 'Other Superteam chapters, with a short guide to paying bounty winners.']], 'big plan')
 + '<p class="note">If fewer than three of the first ten would use it, the product changes before we look for more users. So far only scripts have tested the payout form: 100 simulated spreadsheets, where the old version read 20 of 70 valid ones and the new one reads all 70.</p>', 'Dates are targets.')

slide('', 'Who is building it', '<div class="two"><div><p class="lead"><b>Thang Nguyen</b>, solo builder in Vietnam. Hardware and embedded engineer in consumer electronics.</p><ul><li><b>Web2:</b> circuit boards, STM32 and ESP32 firmware, Python tools for test benches.</li><li><b>Web3:</b> Solana DePIN Pulse, Pulse x402 Gateway and MultiChainSwapHub, all public on GitHub.</li></ul><p>A test bench checks each unit, refuses the bad one and keeps a record. HopPay treats each payout row the same way.</p></div><div><h3>What I need from Superteam Vietnam</h3><ol><li>Introductions to ten sponsors who pay winners every month</li><li>Blunt feedback on the payout screen</li><li>Advice on when a payout tool needs legal review</li></ol><p class="links"><a href="https://hoppay-multihopper.pulse-x402-gateway.workers.dev">hoppay-multihopper.pulse-x402-gateway.workers.dev</a><br><a href="https://github.com/nguyenhuuthang1206-byte/hoppay-multihopper">github.com/nguyenhuuthang1206-byte/hoppay-multihopper</a><br><a href="https://x.com/akepo1998">x.com/akepo1998</a> and Telegram @nguyenthang1206</p></div></div>', '')

css = '''@page{size:1600px 900px;margin:0}*{box-sizing:border-box;margin:0;padding:0}html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font:400 25px/1.42 'IBM Plex Sans','Segoe UI',sans-serif;color:#14231a;background:#dfe8da}
.s{position:relative;width:1600px;height:900px;background:#fbfdf9;overflow:hidden;break-after:page}.s:last-child{break-after:auto}
.holes{position:absolute;top:0;bottom:0;width:52px;background:radial-gradient(circle at 26px 30px,#dfe8da 0 11px,transparent 12px) 0 0/52px 60px}.l{left:0;border-right:2px dashed #c9d6c4}.r{right:0;border-left:2px dashed #c9d6c4}
.in{position:absolute;inset:58px 108px 84px;display:flex;flex-direction:column}
h1{font-size:74px;line-height:1.06;letter-spacing:-.025em;font-weight:700;margin:34px 0 30px}h2{font-size:50px;line-height:1.1;letter-spacing:-.02em;font-weight:700;margin-bottom:34px;max-width:1300px}h3{font-size:29px;margin-bottom:18px}
.brand{font:600 30px 'IBM Plex Mono',monospace}.lead{font-size:31px;line-height:1.36}p+p,ul+p,ol+p,table+p,p+ul,p+table{margin-top:22px}
.two{display:grid;grid-template-columns:1fr 1fr;gap:64px;flex:1;align-content:center;align-items:start}.a{grid-template-columns:1.18fr 1fr;align-items:center}.b{grid-template-columns:.84fr 1.16fr;align-items:center}.c{grid-template-columns:1.12fr 1fr;gap:44px;align-items:center}.d{align-items:center}
ul,ol{padding-left:1.15em}li{margin-bottom:13px;padding-left:.2em}li::marker{color:#c2371a;font-weight:700}ul.big{font-size:30px}
table{border-collapse:collapse;width:100%;font:400 21px/1.3 'IBM Plex Mono',monospace}th{text-align:left;font-weight:600;padding:12px 16px;border-bottom:3px solid #14231a;vertical-align:bottom}td{padding:13px 16px;vertical-align:top}tr:nth-child(even) td{background:#e3eedd}.big{font-size:24px}.big td{padding:16px}td:last-child:not(:first-child),th:last-child{text-align:right}.plan td:last-child,.plan th:last-child{text-align:left;font-family:'IBM Plex Sans'}.plan td:nth-child(1){white-space:nowrap;font-weight:600}.plan td:nth-child(2){width:330px}
.last tr:last-child td{font-weight:600;border-top:3px solid #14231a}s{color:#6d7d71;text-decoration:line-through #c2371a 3px}em{font-style:normal;font-weight:600;color:#c2371a}.cover .bar tr:last-child td{border-top:3px solid #14231a;font-weight:600}
figure img{width:100%;border:2px solid #14231a;border-radius:6px;display:block}svg{width:100%;font:400 25px 'IBM Plex Mono',monospace;fill:#4a5c50}svg .lab{font:600 29px 'IBM Plex Sans'}figcaption,.cap{font-size:22px;color:#4a5c50}.cap+table{margin-top:12px}
.facts{display:flex;gap:70px;margin-top:34px}.facts p{margin:0;font-size:23px}.facts b{font:600 40px 'IBM Plex Mono';display:block}.huge{font:600 150px/1 'IBM Plex Mono';letter-spacing:-.05em;color:#c2371a}.note{border-top:3px solid #14231a;padding-top:20px;margin-top:30px!important}
.links{font-size:21px}a{color:inherit;text-underline-offset:4px}footer{position:absolute;left:0;right:0;bottom:-52px;display:flex;justify-content:space-between;gap:40px;font-size:18px;line-height:1.3;color:#4a5c50;align-items:end}footer b{font-family:'IBM Plex Mono';white-space:nowrap}'''
Path(__file__).with_name('index.html').write_text('<!doctype html><html lang="en"><head><meta charset="utf-8"><title>HopPay pitch deck</title><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600&family=IBM+Plex+Sans:wght@400;600;700&display=block"><style>' + css + '</style></head><body>' + ''.join(slides) + '</body></html>', encoding='utf8')
