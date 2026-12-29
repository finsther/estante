import {describe, expect, it} from 'vitest';
import {LAUNCH_ARGUMENTS_MAXIMUM_LENGTH} from '../model/game';
import {requestChannels} from './request-channels';

const edit = {
  gameId: 7,
  information: {
    name: 'Celeste',
    genres: [],
    developers: [],
    releaseYear: null,
    description: null,
  },
};

function receivedLaunchArguments(launchArguments: string): string | undefined {
  return requestChannels.editGameInformation.request.parse({...edit, launchArguments})
    .launchArguments;
}

describe('launch parameters in an edit', () => {
  it.each([
    String.raw`-profile "D:\Mis juegos\Celeste\perfil"`,
    String.raw`-name="Mi \"Madeline\""  -windowed`,
    '',
  ])('arrive as they were written: %s', launchArguments => {
    expect(receivedLaunchArguments(launchArguments)).toBe(launchArguments);
  });

  it('lose the spaces around them, which mean nothing to a program', () => {
    expect(receivedLaunchArguments('  -windowed ')).toBe('-windowed');
    expect(receivedLaunchArguments('   ')).toBe('');
  });

  it('are optional, because a store opens its own games', () => {
    expect(requestChannels.editGameInformation.request.parse(edit)).toEqual(edit);
  });

  it('cannot be longer than what Windows opens', () => {
    expect(() =>
      receivedLaunchArguments('a'.repeat(LAUNCH_ARGUMENTS_MAXIMUM_LENGTH + 1)),
    ).toThrow();
  });
});
