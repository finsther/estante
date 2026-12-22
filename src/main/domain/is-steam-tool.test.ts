import {describe, expect, it} from 'vitest';
import {isSteamTool} from './is-steam-tool';

describe('isSteamTool', () => {
  it.each([
    ['228980', 'Steamworks Common Redistributables'],
    ['250820', 'SteamVR'],
    ['2805730', 'Proton 9.0 (Beta)'],
    ['1493710', 'Proton Experimental'],
    ['1826330', 'Proton EasyAntiCheat Runtime'],
    ['1628350', 'Steam Linux Runtime 3.0 (sniper)'],
  ])('leaves out %s, %s', (appId, name) => {
    expect(isSteamTool(appId, name)).toBe(true);
  });

  it.each([
    ['367520', 'Hollow Knight'],
    ['900001', 'Proton Pulse'],
    ['900002', 'Steamworld Dig'],
  ])('keeps the game %s, %s', (appId, name) => {
    expect(isSteamTool(appId, name)).toBe(false);
  });
});
