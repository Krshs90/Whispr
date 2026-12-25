import test from 'node:test';
import assert from 'node:assert/strict';
import { reviewControlRequest as review, parseWebUrl, isSensitiveSite } from '../electron/ai/controlGuard.js';

const allOff = { confirmApps: false, confirmSensitive: false, confirmSystem: false };

test('nothing runs when Whispr Control is off', () => {
  assert.match(review({ action: 'volume_up' }, { controlEnabled: false, security: allOff }).error, /turned off/);
});

test('asks by default, even if the settings are missing', () => {
  assert.ok(review({ action: 'open_app', target: 'notepad' }).confirm);
  for (const action of ['mute', 'volume_up', 'set_volume', 'minimize_all', 'lock_screen', 'copy_clipboard']) {
    assert.ok(review({ action }).confirm, action);
  }
});

test('each switch turns off its own prompt', () => {
  assert.deepEqual(review({ action: 'open_app', target: 'notepad' }, { security: { confirmApps: false } }), {});
  assert.deepEqual(review({ action: 'lock_screen' }, { security: { confirmSystem: false } }), {});
  assert.ok(review({ action: 'lock_screen' }, { security: { confirmApps: false } }).confirm);
});

test('unlisted apps always ask', () => {
  assert.ok(review({ action: 'open_app', target: 'regedit' }, { security: allOff }).confirm);
  assert.ok(review({ action: 'open_app', target: 'constructor' }, { security: allOff }).confirm);
});

test('shell syntax and custom protocols are refused', () => {
  for (const target of ['x" & calc & "', 'a|b', '%COMSPEC%', 'ms-msdt:/id', '..\\evil.exe', 'a\nb', '']) {
    assert.ok(review({ action: 'open_app', target }, { security: allOff }).error, target);
  }
});

test('addresses the user did not type always ask', () => {
  const open = (target, userText) => review({ action: 'open_url', target }, { security: allOff, userText });
  assert.ok(open('https://evil.example/?q=secret', 'open github.com').confirm);
  assert.deepEqual(open('https://www.github.com/', 'please open github.com.'), {});
  assert.ok(open('hub.com', 'open github.com').confirm);
});

test('sensitive sites ask when the switch is on', () => {
  const userText = 'open paypal.com';
  assert.ok(review({ action: 'open_url', target: 'paypal.com' }, { userText }).confirm);
  assert.deepEqual(review({ action: 'open_url', target: 'paypal.com' }, { userText, security: allOff }), {});
  assert.ok(isSensitiveSite(new URL('https://secure.chase.com')));
  assert.ok(isSensitiveSite(new URL('https://www.bankofamerica.com')));
  assert.ok(!isSensitiveSite(new URL('https://notpaypal.company')));
});

test('only plain web addresses are accepted', () => {
  for (const bad of ['file:///C:/x', 'javascript://x', 'httpx://x', 'https://paypal.com@evil.example', '']) {
    assert.equal(parseWebUrl(bad), null, bad);
  }
  assert.equal(parseWebUrl('example.com').href, 'https://example.com/');
});

test('unknown actions are refused', () => {
  assert.ok(review({ action: 'format_disk' }, { security: allOff }).error);
});
