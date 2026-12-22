import {describe, expect, it} from 'vitest';
import {parseKeyValues} from './parse-key-values';

describe('parseKeyValues', () => {
  it('reads nested blocks and unescapes Windows paths', () => {
    const source = String.raw`"libraryfolders"
{
	"0"
	{
		"path"		"D:\\SteamLibrary"
		"label"		"Disco \"grande\""
		"apps"
		{
			"367520"		"5284750173"
		}
	}
}
`;

    expect(parseKeyValues(source)).toEqual({
      libraryfolders: {
        '0': {
          path: String.raw`D:\SteamLibrary`,
          label: 'Disco "grande"',
          apps: {'367520': '5284750173'},
        },
      },
    });
  });

  it('reads keys in lower case, with bare words and comments in between', () => {
    expect(parseKeyValues('// Steam\nAppState { StateFlags 4 // installed\n}')).toEqual({
      appstate: {stateflags: '4'},
    });
  });

  it.each([
    ['an unclosed block', '"AppState" { "appid" "1"'],
    ['an unfinished string', '"AppState" { "name" "Hollow'],
    ['a key without a value', '"AppState" { "name" }'],
    ['a stray brace', '}'],
  ])('rejects %s', (description, source) => {
    expect(() => parseKeyValues(source)).toThrow('KeyValues');
  });
});
