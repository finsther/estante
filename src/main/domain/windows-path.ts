// Windows takes either separator and ignores case, so paths are compared in one spelling.
function comparablePath(path: string): string {
  return path.replaceAll('/', '\\').replace(/\\+$/u, '').toLowerCase();
}

export function isInsideFolder(path: string, folderPath: string): boolean {
  const comparableFolderPath = comparablePath(folderPath);
  return `${comparablePath(path)}\\`.startsWith(`${comparableFolderPath}\\`);
}
