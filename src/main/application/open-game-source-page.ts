import type {MetadataProviderId} from '../../shared/model/game';
import {failure, success, type Result} from '../../shared/result';
import type {GameMetadataRepository} from '../ports/game-metadata-repository';
import type {WebBrowser} from '../ports/web-browser';

export interface OpenGameSourcePageDependencies {
  readonly metadata: GameMetadataRepository;
  readonly webBrowser: WebBrowser;
}

export async function openGameSourcePage(
  {metadata, webBrowser}: OpenGameSourcePageDependencies,
  gameId: number,
  provider: MetadataProviderId,
): Promise<Result<undefined, 'unknownSourcePage'>> {
  const sourceUrl = metadata.findSourceUrl(gameId, provider);
  if (sourceUrl === undefined) {
    return failure('unknownSourcePage');
  }
  await webBrowser.open(sourceUrl);
  return success(undefined);
}
