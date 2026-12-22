export interface BinaryKeyValues {
  readonly [key: string]: string | number | bigint | BinaryKeyValues;
}

const VALUE_TYPES = {
  nested: 0x00,
  text: 0x01,
  integer: 0x02,
  float: 0x03,
  unsignedLong: 0x07,
  end: 0x08,
} as const;

/*
 * Reads the binary form of Valve's KeyValues, as its own reader does (KeyValues::ReadAsBinary):
 * https://github.com/ValveSoftware/source-sdk-2013/blob/master/src/tier1/KeyValues.cpp
 * Keys are read in lower case, like those of the text form.
 */
export function parseBinaryKeyValues(source: Buffer): BinaryKeyValues {
  let position = 0;

  function advance(length: number): number {
    const start = position;
    position += length;
    return start;
  }

  function readText(): string {
    const end = source.indexOf(0, position);
    if (end === -1) {
      throw new Error('The binary KeyValues have an unfinished text');
    }
    const text = source.toString('utf8', position, end);
    position = end + 1;
    return text;
  }

  function readValue(type: number): BinaryKeyValues[string] {
    switch (type) {
      case VALUE_TYPES.nested: {
        return readEntries();
      }
      case VALUE_TYPES.text: {
        return readText();
      }
      case VALUE_TYPES.integer: {
        return source.readInt32LE(advance(4));
      }
      case VALUE_TYPES.float: {
        return source.readFloatLE(advance(4));
      }
      case VALUE_TYPES.unsignedLong: {
        return source.readBigUInt64LE(advance(8));
      }
      default: {
        throw new Error(`The binary KeyValues have a value of unknown type ${String(type)}`);
      }
    }
  }

  function readEntries(): BinaryKeyValues {
    const entries = new Map<string, BinaryKeyValues[string]>();
    for (;;) {
      const type = source.readUInt8(advance(1));
      if (type === VALUE_TYPES.end) {
        return Object.fromEntries(entries);
      }
      const key = readText().toLowerCase();
      entries.set(key, readValue(type));
    }
  }

  return readEntries();
}
