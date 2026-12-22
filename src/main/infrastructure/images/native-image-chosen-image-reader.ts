import {nativeImage} from 'electron';
import {readFile} from 'node:fs/promises';
import type {ChosenImageReader, PreparedImage} from '../../ports/chosen-image-reader';

const JPEG_QUALITY = 90;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47]);

// Decoding and encoding again proves the file is an image and drops metadata such as where a photo was taken.
export class NativeImageChosenImageReader implements ChosenImageReader {
  async read(filePath: string, maximumWidth: number): Promise<PreparedImage | undefined> {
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
    const preparedImage =
      image.getSize().width > maximumWidth
        ? image.resize({width: maximumWidth, quality: 'best'})
        : image;
    // A PNG may be transparent, which JPEG would turn black.
    return fileBytes.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE)
      ? {bytes: preparedImage.toPNG(), extension: 'png'}
      : {bytes: preparedImage.toJPEG(JPEG_QUALITY), extension: 'jpg'};
  }
}
