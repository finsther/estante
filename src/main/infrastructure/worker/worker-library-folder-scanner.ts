import {utilityProcess, type UtilityProcess} from 'electron';
import {
  workerMessageSchema,
  type LibraryFolderListing,
  type WorkerRequest,
} from '../../../shared/worker-protocol';
import type {FolderScanProgress, LibraryFolderScanner} from '../../ports/library-folder-scanner';

interface PendingRequest {
  readonly onProgress: (progress: FolderScanProgress) => void;
  readonly resolve: (listing: LibraryFolderListing) => void;
  readonly reject: (error: Error) => void;
}

export class WorkerLibraryFolderScanner implements LibraryFolderScanner {
  private worker: UtilityProcess | undefined;
  private nextRequestId = 1;
  private readonly pendingRequests = new Map<number, PendingRequest>();

  constructor(private readonly workerPath: string) {}

  list(
    libraryFolderPath: string,
    onProgress: (progress: FolderScanProgress) => void,
  ): Promise<LibraryFolderListing> {
    const requestId = this.nextRequestId++;
    const request: WorkerRequest = {requestId, type: 'listGameFolders', libraryFolderPath};
    return new Promise((resolve, reject) => {
      this.pendingRequests.set(requestId, {onProgress, resolve, reject});
      this.startedWorker().postMessage(request);
    });
  }

  private startedWorker(): UtilityProcess {
    if (this.worker !== undefined) {
      return this.worker;
    }
    const worker = utilityProcess.fork(this.workerPath, [], {serviceName: 'Estante worker'});
    worker.on('message', (message: unknown) => {
      this.handleMessage(message);
    });
    worker.on('exit', exitCode => {
      this.worker = undefined;
      this.rejectAll(new Error(`The worker stopped with exit code ${String(exitCode)}`));
    });
    this.worker = worker;
    return worker;
  }

  private handleMessage(rawMessage: unknown): void {
    const message = workerMessageSchema.parse(rawMessage);
    const pendingRequest = this.pendingRequests.get(message.requestId);
    if (pendingRequest === undefined) {
      return;
    }
    switch (message.type) {
      case 'progress': {
        pendingRequest.onProgress(message);
        return;
      }
      case 'completed': {
        this.pendingRequests.delete(message.requestId);
        pendingRequest.resolve(message.listing);
        return;
      }
      case 'failed': {
        this.pendingRequests.delete(message.requestId);
        pendingRequest.reject(new Error(message.message));
        return;
      }
    }
  }

  private rejectAll(error: Error): void {
    for (const pendingRequest of this.pendingRequests.values()) {
      pendingRequest.reject(error);
    }
    this.pendingRequests.clear();
  }
}
