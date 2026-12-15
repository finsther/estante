import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import {render, screen} from '@testing-library/react';
import {beforeEach, describe, expect, it} from 'vitest';
import type {EstanteApi} from '../shared/contract/estante-api';
import {Application} from './application';

const estanteApi: EstanteApi = {
  getApplicationInformation: () => Promise.resolve({version: '0.1.0'}),
};

describe('Application', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'estante', {value: estanteApi, configurable: true});
  });

  it('shows the application name and the version from the main process', async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <Application />
      </QueryClientProvider>,
    );

    expect(screen.getByRole('heading', {name: 'Estante'})).toBeDefined();
    expect(await screen.findByText('Versión 0.1.0')).toBeDefined();
  });
});
