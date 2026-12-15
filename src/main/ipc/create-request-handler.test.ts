import {describe, expect, it} from 'vitest';
import {z} from 'zod';
import {createRequestHandler} from './create-request-handler';

const greetChannel = {
  name: 'test.greet',
  request: z.object({name: z.string()}),
  response: z.object({greeting: z.string()}),
};

describe('createRequestHandler', () => {
  it('passes a valid request to the implementation and returns its response', async () => {
    const handler = createRequestHandler(greetChannel, request => ({
      greeting: `Hola, ${request.name}`,
    }));

    await expect(handler({name: 'Ana'}, undefined)).resolves.toEqual({greeting: 'Hola, Ana'});
  });

  it('rejects a request that does not match the channel schema', async () => {
    const handler = createRequestHandler(greetChannel, () => ({greeting: 'Hola'}));

    await expect(handler({name: 42}, undefined)).rejects.toThrow(z.ZodError);
  });

  it('rejects a response that does not match the channel schema', async () => {
    const handler = createRequestHandler(
      greetChannel,
      () => ({farewell: 'Adiós'}) as unknown as {greeting: string},
    );

    await expect(handler({name: 'Ana'}, undefined)).rejects.toThrow(z.ZodError);
  });
});
