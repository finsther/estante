import type {EstanteApi} from '../shared/contract/estante-api';

declare global {
  interface Window {
    readonly estante: EstanteApi;
  }
}

export {};
