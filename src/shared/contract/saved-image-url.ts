export const SAVED_IMAGE_PROTOCOL = 'estante-image';

export function savedImageUrl(fileName: string): string {
  return `${SAVED_IMAGE_PROTOCOL}://saved/${encodeURIComponent(fileName)}`;
}
