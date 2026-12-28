import {safeStorage} from 'electron';
import log from 'electron-log/main';
import {mkdir, readFile, rm, writeFile} from 'node:fs/promises';
import {basename, dirname} from 'node:path';

export function canEncryptFiles(): Promise<boolean> {
  return safeStorage.isAsyncEncryptionAvailable();
}

// Encrypted by the operating system (DPAPI on Windows), so only this user can read it.
export class EncryptedFile {
  constructor(private readonly filePath: string) {}

  async read(): Promise<string | undefined> {
    let encryptedText: Buffer;
    try {
      encryptedText = await readFile(this.filePath);
    } catch {
      return undefined;
    }
    try {
      const {result: text, shouldReEncrypt} = await safeStorage.decryptStringAsync(encryptedText);
      if (shouldReEncrypt) {
        await this.save(text);
      }
      return text;
    } catch (error) {
      // What was encrypted for another Windows user or machine cannot be read back; Estante goes on without it.
      log.warn(
        `${basename(this.filePath)} could not be read`,
        error instanceof Error ? error.message : error,
      );
      return undefined;
    }
  }

  async save(text: string): Promise<void> {
    await mkdir(dirname(this.filePath), {recursive: true});
    await writeFile(this.filePath, await safeStorage.encryptStringAsync(text));
  }

  async remove(): Promise<void> {
    await rm(this.filePath, {force: true});
  }
}
