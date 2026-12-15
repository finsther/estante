import {contextBridge, ipcRenderer} from 'electron';
import {channelNames} from '../shared/contract/channel-names';
import type {EstanteApi} from '../shared/contract/estante-api';

const estanteApi: EstanteApi = {
  getApplicationInformation: () =>
    ipcRenderer.invoke(channelNames.getApplicationInformation) as ReturnType<
      EstanteApi['getApplicationInformation']
    >,
};

contextBridge.exposeInMainWorld('estante', estanteApi);
