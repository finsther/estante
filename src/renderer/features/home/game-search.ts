import type {GameSummary} from '../../../shared/model/game';
import {messages} from '../../messages';
import {byMostRecentlyAdded, recentGames} from '../games/recent-games';
import {searchableText} from '../games/searchable-text';

const RECENT_GAME_COUNT = 5;
const WORD_SEPARATORS = /[\s:·,.\-–—/]+/u;

enum Relevance {
  NameStart,
  NameWordStart,
  InsideName,
  DetailWordStart,
  InsideDetail,
}

// The details are searched as they are shown, so "acción" finds a game RAWG files under "Action".
export function gameDetailTexts(game: GameSummary): string[] {
  const {metadata} = game;
  if (metadata === null) {
    return [];
  }
  return [
    messages.gameMetadata.genreList(metadata.genres),
    messages.gameMetadata.developerList(metadata.developers),
    metadata.releaseYear === null ? '' : String(metadata.releaseYear),
  ].filter(text => text !== '');
}

function words(text: string): string[] {
  return text.split(WORD_SEPARATORS);
}

function hasWordStartingWith(text: string, searchedText: string): boolean {
  return words(text).some(word => word.startsWith(searchedText));
}

function relevance(game: GameSummary, searchedText: string): Relevance | undefined {
  const name = searchableText(game.name);
  if (name.startsWith(searchedText)) {
    return Relevance.NameStart;
  }
  if (hasWordStartingWith(name, searchedText)) {
    return Relevance.NameWordStart;
  }
  if (name.includes(searchedText)) {
    return Relevance.InsideName;
  }
  const details = gameDetailTexts(game).map(searchableText);
  if (details.some(detail => hasWordStartingWith(detail, searchedText))) {
    return Relevance.DetailWordStart;
  }
  if (details.some(detail => detail.includes(searchedText))) {
    return Relevance.InsideDetail;
  }
  return undefined;
}

// Games that match equally well keep the newest first.
export function searchGames(games: readonly GameSummary[], query: string): GameSummary[] {
  const searchedText = searchableText(query.trim());
  if (searchedText === '') {
    return recentGames(games, undefined).slice(0, RECENT_GAME_COUNT);
  }
  return games
    .toSorted(byMostRecentlyAdded)
    .map(game => ({game, relevance: relevance(game, searchedText)}))
    .filter(
      (result): result is {game: GameSummary; relevance: Relevance} =>
        result.relevance !== undefined,
    )
    .toSorted((first, second) => first.relevance - second.relevance)
    .map(result => result.game);
}

// Swapped neighbours ("hadse") are the most common typo, so they count as one edit, not two.
function editDistance(first: string, second: string): number {
  const distances = Array.from({length: first.length + 1}, (row, firstIndex) =>
    Array.from({length: second.length + 1}, (cell, secondIndex) =>
      firstIndex === 0 ? secondIndex : secondIndex === 0 ? firstIndex : 0,
    ),
  );
  const distance = (firstIndex: number, secondIndex: number) =>
    distances[firstIndex]?.[secondIndex] ?? 0;
  for (let firstIndex = 1; firstIndex <= first.length; firstIndex += 1) {
    for (let secondIndex = 1; secondIndex <= second.length; secondIndex += 1) {
      const isSameLetter = first[firstIndex - 1] === second[secondIndex - 1];
      const isSwapped =
        firstIndex > 1 &&
        secondIndex > 1 &&
        first[firstIndex - 1] === second[secondIndex - 2] &&
        first[firstIndex - 2] === second[secondIndex - 1];
      const row = distances[firstIndex] ?? [];
      row[secondIndex] = Math.min(
        distance(firstIndex - 1, secondIndex) + 1,
        distance(firstIndex, secondIndex - 1) + 1,
        distance(firstIndex - 1, secondIndex - 1) + (isSameLetter ? 0 : 1),
        isSwapped ? distance(firstIndex - 2, secondIndex - 2) + 1 : Number.POSITIVE_INFINITY,
      );
    }
  }
  return distance(first.length, second.length);
}

// A mistyped search is compared with the start of every name and with each of its words; a third of
// the letters may be wrong, so "hadse" still offers "Hades" but "zzz" offers nothing.
export function closestGameName(games: readonly GameSummary[], query: string): string | undefined {
  const searchedText = searchableText(query.trim());
  if (searchedText === '') {
    return undefined;
  }
  const allowedDistance = Math.max(1, Math.floor(searchedText.length / 3));
  let closest: {name: string; distance: number} | undefined;
  for (const game of games) {
    const name = searchableText(game.name);
    for (const candidate of [name.slice(0, searchedText.length), ...words(name)]) {
      const distance = editDistance(searchedText, candidate);
      if (distance <= allowedDistance && (closest === undefined || distance < closest.distance)) {
        closest = {name: game.name, distance};
      }
    }
  }
  return closest?.name;
}
