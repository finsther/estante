// Windows takes either separator and ignores case, so paths are compared in one spelling.
function comparablePath(path: string): string {
  return path.replaceAll('/', '\\').replace(/\\+$/u, '').toLowerCase();
}

export function isInsideFolder(path: string, folderPath: string): boolean {
  const comparableFolderPath = comparablePath(folderPath);
  return `${comparablePath(path)}\\`.startsWith(`${comparableFolderPath}\\`);
}

const DRIVE_ROOT = /^(?:[a-z]:|\\\\[^\\]+\\[^\\]+)$/u;

// A shared network folder is the root of its own drive.
export function isDriveRoot(folderPath: string): boolean {
  return DRIVE_ROOT.test(comparablePath(folderPath));
}
