export interface WritableKeyValues {
  readonly [key: string]: string | number | WritableKeyValues;
}

function writeText(text: string): Buffer {
  return Buffer.from(`${text}\0`, 'utf8');
}

function writeInteger(value: number): Buffer {
  const bytes = Buffer.alloc(4);
  bytes.writeInt32LE(value);
  return bytes;
}

// Writes the binary KeyValues that Steam keeps its achievements in, for tests to read.
export function writeBinaryKeyValues(entries: WritableKeyValues): Buffer {
  return Buffer.concat([
    ...Object.entries(entries).flatMap(([key, value]) => {
      if (typeof value === 'string') {
        return [Buffer.of(0x01), writeText(key), writeText(value)];
      }
      return typeof value === 'number'
        ? [Buffer.of(0x02), writeText(key), writeInteger(value)]
        : [Buffer.of(0x00), writeText(key), writeBinaryKeyValues(value)];
    }),
    Buffer.of(0x08),
  ]);
}
