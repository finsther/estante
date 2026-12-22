const TOOL_APP_IDS = new Set([
  // Steamworks Common Redistributables
  '228980',
  // SteamVR
  '250820',
]);

// Proton and the Linux runtimes get a new app id with each version, so they are told by their names.
const TOOL_NAMES = [
  /^Proton(?: \d| Experimental\b| Hotfix\b| Next\b| EasyAntiCheat Runtime\b| BattlEye Runtime\b)/u,
  /^Steam Linux Runtime\b/u,
  /^Steamworks (?:Common|SDK)\b/u,
];

// Steam installs its own tools beside the games, and a manifest does not say which is which.
export function isSteamTool(appId: string, name: string): boolean {
  return TOOL_APP_IDS.has(appId) || TOOL_NAMES.some(toolName => toolName.test(name));
}
