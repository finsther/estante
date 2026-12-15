import {workerRequestSchema, type WorkerMessage} from '../shared/worker-protocol';
import {listGameFolders} from './list-game-folders';

function send(message: WorkerMessage): void {
  process.parentPort.postMessage(message);
}

process.parentPort.on('message', ({data}) => {
  const {requestId, libraryFolderPath} = workerRequestSchema.parse(data);
  listGameFolders(libraryFolderPath, (scannedFolderCount, totalFolderCount) => {
    send({requestId, type: 'progress', scannedFolderCount, totalFolderCount});
  }).then(
    listing => {
      send({requestId, type: 'completed', listing});
    },
    (error: unknown) => {
      send({requestId, type: 'failed', message: String(error)});
    },
  );
});
