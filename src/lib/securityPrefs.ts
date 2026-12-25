/** Switches from Settings → Security. Each one is on unless the user turned it off. */
export function getSecurityPrefs() {
  const isOn = (key: string) => localStorage.getItem(key) !== 'false';
  return {
    confirmApps: isOn('whispr_sec_apps'),
    confirmSensitive: isOn('whispr_sec_sensitive'),
    confirmSystem: isOn('whispr_sec_system'),
  };
}
