// Only names Estante gives its own files, so a request or a backup can never reach another file on disk.
const SAVED_IMAGE_FILE_NAME_PATTERN =
  /^(?:banner|cover|chosen-banner|provider-cover)-\d+-\d+\.(?:jpg|png)$/;

export function isSavedImageFileName(fileName: string): boolean {
  return SAVED_IMAGE_FILE_NAME_PATTERN.test(fileName);
}
