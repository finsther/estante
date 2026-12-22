import type {GameInformation} from '../../../shared/model/game-information';

export interface GameInformationDraft {
  readonly name: string;
  readonly genres: readonly string[];
  readonly releaseYear: string;
  readonly developers: string;
  readonly description: string;
}

const RELEASE_YEAR = /^[1-9]\d{3}$/;
const DEVELOPER_SEPARATOR = ', ';

export function draftOf(information: GameInformation): GameInformationDraft {
  return {
    name: information.name,
    genres: information.genres,
    releaseYear: information.releaseYear === null ? '' : String(information.releaseYear),
    developers: information.developers.join(DEVELOPER_SEPARATOR),
    description: information.description ?? '',
  };
}

export function hasValidReleaseYear({releaseYear}: GameInformationDraft): boolean {
  return releaseYear.trim() === '' || RELEASE_YEAR.test(releaseYear.trim());
}

// A studio such as "Rockstar Games, Inc." has a comma of its own, so untouched text keeps its studios.
function developersFrom(text: string, original: GameInformation): string[] {
  if (text === draftOf(original).developers) {
    return original.developers;
  }
  return text
    .split(',')
    .map(developer => developer.trim())
    .filter(developer => developer !== '');
}

function descriptionFrom(text: string, original: GameInformation): string | null {
  if (text === draftOf(original).description) {
    return original.description;
  }
  return text.trim() === '' ? null : text.trim();
}

export function informationFrom(
  draft: GameInformationDraft,
  original: GameInformation,
): GameInformation {
  const releaseYear = draft.releaseYear.trim();
  return {
    name: draft.name === original.name ? original.name : draft.name.trim(),
    genres: [...draft.genres],
    releaseYear: releaseYear === '' ? null : Number(releaseYear),
    developers: developersFrom(draft.developers, original),
    description: descriptionFrom(draft.description, original),
  };
}
