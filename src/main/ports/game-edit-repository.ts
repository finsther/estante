import type {GameInformationEdits} from '../../shared/model/game-information';

export interface GameEditRepository {
  save(gameId: number, edits: GameInformationEdits): void;
  remove(gameId: number): void;
}
