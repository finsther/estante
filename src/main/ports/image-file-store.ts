export interface ImageFileStore {
  save(fileName: string, bytes: Uint8Array): Promise<void>;
  remove(fileName: string): Promise<void>;
}
