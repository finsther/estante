import type {z} from 'zod';

export interface RequestChannel<
  RequestSchema extends z.ZodType = z.ZodType,
  ResponseSchema extends z.ZodType = z.ZodType,
> {
  readonly name: string;
  readonly request: RequestSchema;
  readonly response: ResponseSchema;
}

export type RequestOf<Channel extends RequestChannel> = z.output<Channel['request']>;

export type ResponseOf<Channel extends RequestChannel> = z.output<Channel['response']>;
