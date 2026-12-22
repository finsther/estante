import {nativeImage} from 'electron';
import {readFile} from 'node:fs/promises';
import type {CoverImageReader, PreparedCover} from '../../ports/cover-image-reader';

// Twice the widest cover on screen, so it stays sharp on high-density displays.
const COVER_MAXIMUM_WIDTH = 800;
const JPEG_QUALITY = 90;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47]);

// Decoding and encoding again proves the file is an image and drops metadata such as where a photo was taken.
export class NativeImageCoverReader implements CoverImageReader {
  async read(filePath: string): Promise<PreparedCover | undefined> {
    let fileBytes: Buffer;
    try {
      fileBytes = await readFile(filePath);
    } catch {
      return undefined;
    }
    const image = nativeImage.createFromBuffer(fileBytes);
    if (image.isEmpty()) {
      return undefined;
    }
    const cover =
      image.getSize().width > COVER_MAXIMUM_WIDTH
        ? image.resize({width: COVER_MAXIMUM_WIDTH, quality: 'best'})
        : image;
    // A PNG may be transparent, which JPEG would turn black.
    return fileBytes.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE)
      ? {bytes: cover.toPNG(), extension: 'png'}
      : {bytes: cover.toJPEG(JPEG_QUALITY), extension: 'jpg'};
  }
}
