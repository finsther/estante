export interface ApplicationUpdater {
  isAvailable(): boolean;
  // Undefined when this is already the latest version.
  findNewVersion(): Promise<string | undefined>;
  // Once downloaded, the new version is also installed when the user quits Estante.
  downloadNewVersion(onProgress: (percentage: number) => void): Promise<void>;
  restartAndInstall(): void;
}
