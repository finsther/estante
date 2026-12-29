import {QueryClient} from '@tanstack/react-query';

// Requests go to Estante's own process, so being offline must never hold them back.
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {networkMode: 'always'},
      mutations: {networkMode: 'always'},
    },
  });
}
