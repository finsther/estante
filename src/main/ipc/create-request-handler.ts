import type {RequestChannel, RequestOf, ResponseOf} from '../../shared/contract/request-channel';

export type RequestImplementation<Channel extends RequestChannel, Context> = (
  request: RequestOf<Channel>,
  context: Context,
) => ResponseOf<Channel> | Promise<ResponseOf<Channel>>;

export function createRequestHandler<Channel extends RequestChannel, Context>(
  channel: Channel,
  implementation: RequestImplementation<Channel, Context>,
): (rawRequest: unknown, context: Context) => Promise<ResponseOf<Channel>> {
  return async (rawRequest, context) => {
    const request = channel.request.parse(rawRequest) as RequestOf<Channel>;
    const response = await implementation(request, context);
    return channel.response.parse(response) as ResponseOf<Channel>;
  };
}
