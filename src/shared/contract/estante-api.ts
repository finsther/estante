import type {ResponseOf} from './request-channel';
import type {requestChannels} from './request-channels';

export interface EstanteApi {
  getApplicationInformation(): Promise<
    ResponseOf<typeof requestChannels.getApplicationInformation>
  >;
}
