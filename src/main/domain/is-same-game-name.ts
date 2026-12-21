const COMBINING_MARKS = /\p{Mark}/gu;
const APOSTROPHES = /['’]/gu;
const SEPARATORS = /[^\p{Letter}\p{Number}]+/gu;

// Folder names drop the punctuation and symbols that store titles keep ("Tom Clancys Rainbow Six
// Siege" against "Tom Clancy's Rainbow Six® Siege"), so only letters and digits are compared.
export function normalizeGameName(name: string): string {
  return name
    .normalize('NFKD')
    .replaceAll(COMBINING_MARKS, '')
    .toLowerCase()
    .replaceAll(APOSTROPHES, '')
    .replaceAll(SEPARATORS, ' ')
    .trim();
}

export function isSameGameName(folderName: string, providerName: string): boolean {
  const normalizedFolderName = normalizeGameName(folderName);
  return normalizedFolderName !== '' && normalizedFolderName === normalizeGameName(providerName);
}
