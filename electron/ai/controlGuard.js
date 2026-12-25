/**
 * Permission rules for Whispr Control.
 *
 * The model chooses the action and its target, and its input can include text from
 * the web, so nothing here trusts the model. The user's own message is trusted only
 * for recognising a website they asked for by name.
 */

export const APP_MAP = {
  'notepad': 'notepad.exe',
  'calculator': 'calc.exe',
  'calc': 'calc.exe',
  'paint': 'mspaint.exe',
  'snipping tool': 'snippingtool.exe',
  'explorer': 'explorer.exe',
  'file explorer': 'explorer.exe',
  'files': 'explorer.exe',
  'task manager': 'taskmgr.exe',
  'settings': 'ms-settings:',
  'windows settings': 'ms-settings:',
  'cmd': 'cmd.exe',
  'terminal': 'wt.exe',
  'powershell': 'powershell.exe',
  'chrome': 'chrome',
  'edge': 'msedge',
  'spotify': 'spotify:',
  'code': 'code',
  'vscode': 'code',
  'vs code': 'code',
  'discord': 'discord:',
};

const SENSITIVE_DOMAINS = [
  // Payments, banking and investing
  'paypal.com', 'venmo.com', 'cash.app', 'wise.com', 'revolut.com', 'stripe.com', 'zellepay.com',
  'chase.com', 'wellsfargo.com', 'citi.com', 'citibank.com', 'usbank.com', 'pnc.com', 'ally.com',
  'americanexpress.com', 'discover.com', 'hsbc.com', 'barclays.co.uk', 'fidelity.com', 'schwab.com',
  'vanguard.com', 'robinhood.com', 'etrade.com', 'coinbase.com', 'binance.com', 'kraken.com',
  'creditkarma.com', 'intuit.com', 'irs.gov',
  // Password managers and sign-in pages
  '1password.com', 'bitwarden.com', 'lastpass.com', 'dashlane.com', 'keepersecurity.com', 'nordpass.com',
  'accounts.google.com', 'passwords.google.com', 'login.microsoftonline.com', 'login.live.com',
  'account.microsoft.com', 'appleid.apple.com', 'account.apple.com',
];
const SENSITIVE_WORDS = /bank|credit-?union|wallet|password/i;

/** Accepts only real http(s) addresses. Returns a URL, or null. */
export function parseWebUrl(target) {
  const text = (target || '').trim();
  if (!text) return null;
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    // "https://paypal.com@evil.example" opens evil.example, so refuse embedded logins
    if (url.username || url.password) return null;
    return url;
  } catch {
    return null;
  }
}

export function isSensitiveSite(url) {
  const host = url.hostname.toLowerCase();
  return SENSITIVE_WORDS.test(host) || SENSITIVE_DOMAINS.some(d => host === d || host.endsWith(`.${d}`));
}

const SYSTEM_ACTIONS = {
  volume_up: 'Turn the volume up?',
  volume_down: 'Turn the volume down?',
  volume_mute: 'Mute or unmute the sound?',
  set_volume: 'Change the volume?',
  minimize_all: 'Minimize all windows, or bring them back?',
  copy_clipboard: 'Replace what is on your clipboard?',
  lock_screen: 'Lock this PC?',
};

export function normalizeControlAction(args = {}) {
  const action = String(args.action || args.command || '').toLowerCase();
  return ['mute', 'unmute', 'toggle_mute'].includes(action) ? 'volume_mute' : action;
}

/**
 * Decides what happens to a Whispr Control request.
 * Returns { error }, { confirm: { message, detail } } or {} when it can go ahead.
 */
export function reviewControlRequest(args = {}, { controlEnabled, security = {}, userText = '' } = {}) {
  if (controlEnabled === false) {
    return { error: 'Whispr Control is turned off. You can turn it on in **Settings → Security**.' };
  }

  // Anything other than an explicit "false" means ask
  const asks = setting => security[setting] !== false;
  const action = normalizeControlAction(args);
  const target = String(args.target || '').trim();

  if (action === 'open_app') {
    if (!/^[\w .+-]+$/.test(target)) return { error: "That isn't a valid app name." };
    // Programs outside the built-in list always need a yes
    const known = Object.hasOwn(APP_MAP, target.toLowerCase());
    return !known || asks('confirmApps')
      ? { confirm: { message: `Open ${target}?`, detail: known ? '' : "This app isn't on Whispr's built-in list." } }
      : {};
  }

  if (action === 'open_url') {
    const url = parseWebUrl(target);
    if (!url) return { error: "That isn't a valid web address." };
    const sensitive = isSensitiveSite(url);
    // An address the user didn't type came from the model, so it always needs a yes
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    const typedByUser = userText.toLowerCase().split(/[\s/"'<>()]+/).some(w => w.replace(/^www\./, '').replace(/[.,!?]+$/, '') === host);
    return !typedByUser || (sensitive && asks('confirmSensitive'))
      ? {
          confirm: {
            message: `Open ${url.hostname}?`,
            detail: `${sensitive ? 'This looks like a banking, payment or account site.\n\n' : ''}${url.href.slice(0, 300)}`
          }
        }
      : {};
  }

  if (Object.hasOwn(SYSTEM_ACTIONS, action)) {
    if (!asks('confirmSystem')) return {};
    const detail = action === 'copy_clipboard' ? `New text: ${target.slice(0, 300)}`
      : action === 'set_volume' ? `New volume: ${Number(args.value)}%`
      : '';
    return { confirm: { message: SYSTEM_ACTIONS[action], detail } };
  }

  return { error: `Unknown Whispr Control action: ${action || 'none'}` };
}
