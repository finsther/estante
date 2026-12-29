import {hexFromArgb, sourceColorFromImageBytes} from '@material/material-color-utilities';

// A small copy keeps the same main colors and takes a fraction of the time to read.
const SAMPLE_WIDTH = 128;

export async function seedColorOfImage(imageUrl: string): Promise<string> {
  const image = new Image();
  // Saved images come from Estante's own protocol; without CORS the canvas would refuse to be read.
  image.crossOrigin = 'anonymous';
  // Read under its own address: with CORS, it would push the copy on screen out of the window's memory.
  image.src = `${imageUrl}?colors`;
  await image.decode();
  const height = Math.max(1, Math.round((image.naturalHeight / image.naturalWidth) * SAMPLE_WIDTH));
  const context = new OffscreenCanvas(SAMPLE_WIDTH, height).getContext('2d');
  if (context === null) {
    throw new Error('A 2D canvas is not available.');
  }
  context.drawImage(image, 0, 0, SAMPLE_WIDTH, height);
  const pixels = context.getImageData(0, 0, SAMPLE_WIDTH, height).data;
  return hexFromArgb(sourceColorFromImageBytes(pixels));
}
