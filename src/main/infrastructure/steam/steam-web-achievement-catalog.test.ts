import axios, {type AxiosAdapter} from 'axios';
import {describe, expect, it, vi} from 'vitest';
import {
  GAME_ACHIEVEMENTS_URL,
  STORE_SEARCH_URL,
  SteamWebAchievementCatalog,
} from './steam-web-achievement-catalog';

type Answer = (parameters: Record<string, unknown>) => unknown;

function catalogAnswering(answers: Record<string, Answer>) {
  const adapter = vi.fn<AxiosAdapter>(config => {
    const answer = answers[config.url ?? ''];
    if (answer === undefined) {
      return Promise.reject(new Error(`Unexpected request to ${String(config.url)}`));
    }
    const data = answer(config.params as Record<string, unknown>);
    return Promise.resolve({data, status: 200, statusText: 'OK', headers: {}, config});
  });
  return {catalog: new SteamWebAchievementCatalog(axios.create({adapter})), adapter};
}

const translations: Record<string, {name: string; description: string}> = {
  latam: {name: 'Escaped', description: 'Clear the cave'},
  spanish: {name: 'Fuga', description: 'Supera la cueva'},
  english: {name: 'Escaped', description: 'Clear the cave'},
};

describe('SteamWebAchievementCatalog', () => {
  it('finds the game with the same name among the results of the store', async () => {
    const {catalog} = catalogAnswering({
      [STORE_SEARCH_URL]: () => ({
        total: 3,
        items: [
          {type: 'app', id: 300, name: 'Hades II'},
          {type: 'sub', id: 301, name: 'Hades'},
          {type: 'app', id: 302, name: 'Hades'},
        ],
      }),
    });

    await expect(catalog.findAppId('Hades')).resolves.toBe('302');
  });

  it('tries the other spellings of a name before giving up', async () => {
    const {catalog, adapter} = catalogAnswering({
      [STORE_SEARCH_URL]: ({term}) => ({
        total: 0,
        items: term === 'portal ii' ? [{type: 'app', id: 620, name: 'Portal 2'}] : [],
      }),
    });

    await expect(catalog.findAppId('Portal 2')).resolves.toBe('620');
    await expect(catalog.findAppId('Unknown Game')).resolves.toBeUndefined();
    // Without a country, the store answers that it has nothing.
    expect(adapter.mock.calls[0]?.[0].params).toMatchObject({cc: 'MX'});
  });

  it('lists the achievements in the best Spanish that Steam has', async () => {
    const {catalog} = catalogAnswering({
      [GAME_ACHIEVEMENTS_URL]: ({language}) => ({
        response: {
          achievements: [
            {
              internal_name: 'ESCAPED',
              localized_name: translations[String(language)]?.name,
              localized_desc: translations[String(language)]?.description,
              hidden: false,
              player_percent_unlocked: '81.7',
            },
            {internal_name: 'SECRET', localized_name: 'Secret', localized_desc: '', hidden: true},
          ],
        },
      }),
    });

    await expect(catalog.listAchievements('302')).resolves.toEqual([
      {id: 'ESCAPED', name: 'Fuga', description: 'Supera la cueva', isHidden: false},
      {id: 'SECRET', name: 'Secret', description: null, isHidden: true},
    ]);
  });

  it('tells which percentage of the players has each achievement, when Steam knows it', async () => {
    const {catalog} = catalogAnswering({
      [GAME_ACHIEVEMENTS_URL]: () => ({
        response: {
          achievements: [
            {internal_name: 'COMMON', player_percent_unlocked: '76.6'},
            {internal_name: 'NOBODY', player_percent_unlocked: '0.0'},
            {internal_name: 'NOT_TOLD'},
            {internal_name: 'EMPTY', player_percent_unlocked: ''},
            {internal_name: 'NOT_A_NUMBER', player_percent_unlocked: 'n/a'},
          ],
        },
      }),
    });

    await expect(catalog.listRarities('302')).resolves.toEqual([
      {achievementId: 'COMMON', playerPercentage: 76.6},
      {achievementId: 'NOBODY', playerPercentage: 0},
    ]);
  });

  it('lists nothing for a game without achievements', async () => {
    const {catalog} = catalogAnswering({[GAME_ACHIEVEMENTS_URL]: () => ({response: {}})});

    await expect(catalog.listAchievements('302')).resolves.toEqual([]);
  });

  it('rejects an answer it does not understand', async () => {
    const {catalog} = catalogAnswering({[STORE_SEARCH_URL]: () => '<html>Busy</html>'});

    await expect(catalog.findAppId('Hades')).rejects.toThrow();
  });
});
