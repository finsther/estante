export interface KeyValues {
  readonly [key: string]: string | KeyValues;
}

const TOKENS = /\s+|\/\/[^\n]*|(?<brace>[{}])|"(?<quoted>(?:[^"\\]|\\.)*)"|(?<bare>[^\s{}"]+)/gsuy;
const ESCAPED_CHARACTERS = /\\(.)/gsu;
const CONTROL_CHARACTERS: Partial<Record<string, string>> = {n: '\n', t: '\t'};

type Token = {readonly brace: string} | {readonly text: string};

function readTokens(source: string): Token[] {
  const tokens: Token[] = [];
  let readLength = 0;
  for (const match of source.matchAll(TOKENS)) {
    readLength = match.index + match[0].length;
    const {brace, quoted, bare} = match.groups ?? {};
    if (brace !== undefined) {
      tokens.push({brace});
    } else if (quoted !== undefined) {
      tokens.push({
        text: quoted.replaceAll(
          ESCAPED_CHARACTERS,
          (escaped, character: string) => CONTROL_CHARACTERS[character] ?? character,
        ),
      });
    } else if (bare !== undefined) {
      tokens.push({text: bare});
    }
  }
  if (readLength !== source.length) {
    throw new Error('The KeyValues text has an unfinished string');
  }
  return tokens;
}

/*
 * Reads Valve's KeyValues text format, which Steam writes its .vdf and .acf files in:
 * https://developer.valvesoftware.com/wiki/KeyValues
 * Steam does not keep the case of its keys steady between versions, so they are read in lower case.
 */
export function parseKeyValues(source: string): KeyValues {
  const tokens = readTokens(source.replace(/^\uFEFF/u, '')).values();

  function readEntries(isNested: boolean): KeyValues {
    const entries = new Map<string, string | KeyValues>();
    for (;;) {
      const key = tokens.next().value;
      if (key === undefined) {
        if (isNested) {
          throw new Error('The KeyValues text has an unclosed block');
        }
        return Object.fromEntries(entries);
      }
      if ('brace' in key) {
        if (isNested && key.brace === '}') {
          return Object.fromEntries(entries);
        }
        throw new Error('The KeyValues text has a brace where a key belongs');
      }
      const value = tokens.next().value;
      if (value === undefined || ('brace' in value && value.brace === '}')) {
        throw new Error('The KeyValues text has a key without a value');
      }
      entries.set(key.text.toLowerCase(), 'brace' in value ? readEntries(true) : value.text);
    }
  }

  return readEntries(false);
}
