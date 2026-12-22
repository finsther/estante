import type {GameSummary} from '../../shared/model/game';
import type {GameInformation} from '../../shared/model/game-information';

export function uneditedInformation(
  information: Partial<GameInformation> & Pick<GameInformation, 'name'>,
): Pick<GameSummary, keyof GameInformation | 'originalInformation'> {
  const originalInformation: GameInformation = {
    genres: [],
    developers: [],
    releaseYear: null,
    description: null,
    ...information,
  };
  return {...originalInformation, originalInformation};
}
