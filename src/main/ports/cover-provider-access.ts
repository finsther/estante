import type {CoverProviderCredentials} from '../../shared/model/cover-provider';
import type {GameCoverProvider} from './game-cover-provider';

export interface CoverProviderAccess {
  // Undefined until the user saves their credentials in Ajustes.
  current(): GameCoverProvider | undefined;
  // Resolves to false when the provider turns them down; rejects when it cannot be reached.
  acceptsCredentials(credentials: CoverProviderCredentials): Promise<boolean>;
  useCredentials(credentials: CoverProviderCredentials | undefined): void;
}
