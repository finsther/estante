import type {WindowsRegistry} from './windows-registry';

// Loaded only on Windows, because koffi's native module is of no use anywhere else.
export async function openWindowsRegistry(): Promise<WindowsRegistry | undefined> {
  if (process.platform !== 'win32') {
    return undefined;
  }
  const windowsRegistry = await import('./windows-registry');
  return new windowsRegistry.NativeWindowsRegistry();
}
