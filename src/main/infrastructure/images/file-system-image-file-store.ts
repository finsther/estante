import {mkdir, rm, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import type {ImageFileStore} from '../../ports/image-file-store';

export class FileSystemImageFileStore implements ImageFileStore {
  constructor(private readonly folderPath: string) {}

  async save(fileName: string, bytes: Uint8Array): Promise<void> {
    await mkdir(this.folderPath, {recursive: true});
    await writeFile(join(this.folderPath, fileName), bytes);
  }

  async remove(fileName: string): Promise<void> {
    await rm(join(this.folderPath, fileName), {force: true});
  }
}
