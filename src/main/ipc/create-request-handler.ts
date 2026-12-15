import type {RequestChannel, RequestOf, ResponseOf} from '../../shared/contract/request-channel';

export function createRequestHandler<Channel extends RequestChannel>(
  channel: Channel,
  handle: (request: RequestOf<Channel>) => ResponseOf<Channel> | Promise<ResponseOf<Channel>>,
): (rawRequest: unknown) => Promise<ResponseOf<Channel>> {
  return async rawRequest => {
    const request = channel.request.parse(rawRequest) as RequestOf<Channel>;
    const response = await handle(request);
    return channel.response.parse(response) as ResponseOf<Channel>;
  };
}
