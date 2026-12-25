// Shared severity-scoring logic — the single source of truth that the n8n
// "Severity Score" Code node mirrors. Used by triage-sim.mjs and eval.mjs.

// Techniques a tuned SOC escalates on sight. Curated from standard priority
// tactics: execution, credential access, defense evasion, lateral movement,
// persistence, privilege escalation, exploitation, impact. Pure *discovery*
// (T1069/T1087/T1082/T1012/T1057/T1033/T1049/T1016/T1018) is deliberately
// NOT here — a single recon alert is usually low-priority on its own. That
// trade-off is measured in tools/eval.mjs.
export const HIGH_RISK_MITRE = [
  // execution
  'T1059', // command & scripting interpreter (PowerShell etc.)
  // credential access
  'T1003', // OS credential dumping (LSASS, DCSync)
  'T1558', // steal/forge Kerberos tickets (kerberoasting)
  // process injection / defense evasion / LOLBins
  'T1055', // process injection
  'T1218', // signed binary proxy execution (LOLBins)
  'T1220', // XSL script processing
  'T1562', // impair defenses
  'T1197', // BITS jobs
  'T1134', // access token manipulation
  'T1548', // abuse elevation control mechanism
  // lateral movement
  'T1021', // remote services
  'T1047', // WMI
  'T1550', // use alternate authentication material (pass-the-hash)
  'T1210', // exploitation of remote services
  // persistence
  'T1053', // scheduled task/job
  'T1543', // create or modify system process (services)
  'T1547', // boot/logon autostart
  'T1037', // boot/logon initialization scripts
  'T1136', // create account
  'T1505', // server software component (web shell)
  // initial access / ingress
  'T1190', // exploit public-facing application
  'T1105', // ingress tool transfer
  // privilege / valid accounts
  'T1078', // valid accounts
  // impact
  'T1486', // data encrypted for impact (ransomware)
  'T1490', // inhibit system recovery
  // other high-signal
  'T1222', // file/dir permissions modification
];

export const CROWN_JEWELS = ['DC-01', 'FILESRV-02'];
export const PRIV_USERS = ['svc_backup', 'sysadmin', 'administrator', 'root'];

// A domain controller is a crown-jewel asset regardless of naming convention.
export function isCrownJewel(host) {
  if (!host) return false;
  if (CROWN_JEWELS.includes(host)) return true;
  return /(?:^|[-_])dc\d*$|dc$/i.test(String(host)); // DC-01, mordordc, ...
}

// ipData: the SANS ISC `ip` object (or {} when unavailable).
export function scoreAlert(alert, ipData = {}) {
  const reports = Number(ipData.count || 0);
  const attacks = Number(ipData.attacks || 0);
  const feeds = ipData.threatfeeds ? Object.keys(ipData.threatfeeds).length : 0;

  let score = 0;
  const factors = [];
  if (reports > 50 || feeds >= 3) { score += 40; factors.push('high IP reputation (+40)'); }
  else if (reports > 0 || attacks > 0 || feeds >= 1) { score += 20; factors.push('some IP reputation (+20)'); }

  const mitre = alert.mitre || [];
  if (mitre.some((m) => HIGH_RISK_MITRE.some((h) => String(m).startsWith(h)))) {
    score += 30; factors.push('high-risk MITRE (+30)');
  }
  if (isCrownJewel(alert.host) || PRIV_USERS.includes(alert.user)) {
    score += 20; factors.push('crown-jewel host / privileged user (+20)');
  }
  if (String(alert.severity_hint || '').toLowerCase() === 'high') {
    score += 15; factors.push('severity hint high (+15)');
  }

  let band = 'low';
  if (score >= 60) band = 'high';
  else if (score >= 30) band = 'medium';

  // Operational decision: anything not clearly low-risk gets analyst eyes.
  const decision = band === 'low' ? 'auto-close' : 'escalate';
  return { score, band, decision, feeds, factors };
}
