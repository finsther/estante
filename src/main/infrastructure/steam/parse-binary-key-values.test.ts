import {describe, expect, it} from 'vitest';
import {writeBinaryKeyValues} from '../../testing/write-binary-key-values';
import {parseBinaryKeyValues} from './parse-binary-key-values';

describe('parseBinaryKeyValues', () => {
  it('reads nested blocks, texts and numbers with their keys in lower case', () => {
    const source = Buffer.from(
      '0063616368650001 4e616d6500 c39163 00 02 4461746100 ffffffff 08 08'.replaceAll(' ', ''),
      'hex',
    );

    expect(parseBinaryKeyValues(source)).toEqual({cache: {name: 'Ñc', data: -1}});
  });

  it('reads the number types Steam uses besides integers', () => {
    const source = Buffer.concat([
      Buffer.from('036100', 'hex'),
      Buffer.from('0000c03f', 'hex'),
      Buffer.from('076200', 'hex'),
      Buffer.from('0100000001000000', 'hex'),
      Buffer.of(0x08),
    ]);

    expect(parseBinaryKeyValues(source)).toEqual({a: 1.5, b: 4_294_967_297n});
  });

  it.each([
    ['cut short', writeBinaryKeyValues({cache: {data: 7}}).subarray(0, -3)],
    ['without the end of a text', Buffer.from('016162', 'hex')],
    ['with an unknown type of value', Buffer.from('0c610008', 'hex')],
    ['empty', Buffer.alloc(0)],
  ])('rejects a file %s', (...[, source]) => {
    expect(() => parseBinaryKeyValues(source)).toThrow();
  });
});
