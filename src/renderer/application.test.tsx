import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import {act, render, screen} from '@testing-library/react';
import {beforeEach, describe, expect, it} from 'vitest';
import type {EstanteApi} from '../shared/contract/estante-api';
import type {LibraryScanProgress} from '../shared/model/library-folder';
import {Application} from './application';

const addedAt = new Date('2026-12-15T10:00:00Z');
let scanProgressListeners: ((progress: LibraryScanProgress) => void)[];

const estanteApi: EstanteApi = {
  getApplicationInformation: () => Promise.resolve({version: '0.1.0'}),
  addLibraryFolder: () => Promise.resolve({ok: false, error: {code: 'selectionCancelled'}}),
  listLibraryFolders: () =>
    Promise.resolve([{id: 1, path: 'D:\\Juegos', addedAt, lastScannedAt: null, isFound: true}]),
  scanLibraryFolder: () => Promise.resolve({ok: true, value: {addedGameCount: 0}}),
  listGames: () =>
    Promise.resolve([
      {
        id: 7,
        name: 'Celeste',
        executablePath: 'D:\\Juegos\\Celeste\\Celeste.exe',
        gameFolderPath: 'D:\\Juegos\\Celeste',
        addedAt,
      },
    ]),
  onLibraryChanged: () => () => undefined,
  onScanProgressed: listener => {
    scanProgressListeners.push(listener);
    return () => undefined;
  },
};

function renderApplication(): void {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <Application />
    </QueryClientProvider>,
  );
}

describe('Application', () => {
  beforeEach(() => {
    scanProgressListeners = [];
    Object.defineProperty(window, 'estante', {value: estanteApi, configurable: true});
  });

  it('shows the application name and the version from the main process', async () => {
    renderApplication();

    expect(screen.getByRole('heading', {name: 'Estante'})).toBeDefined();
    expect(await screen.findByText('Versión 0.1.0')).toBeDefined();
  });

  it('lists the library folders and their games', async () => {
    renderApplication();

    expect(await screen.findByText('D:\\Juegos')).toBeDefined();
    expect(screen.getByText('Aún sin escanear')).toBeDefined();
    expect(await screen.findByRole('heading', {name: '1 juego'})).toBeDefined();
    expect(screen.getByText('Celeste')).toBeDefined();
  });

  it('shows scan progress on the folder being scanned', async () => {
    renderApplication();
    await screen.findByText('D:\\Juegos');

    act(() => {
      for (const listener of scanProgressListeners) {
        listener({libraryFolderId: 1, scannedFolderCount: 3, totalFolderCount: 12});
      }
    });

    expect(screen.getByText('Escaneando 3 de 12')).toBeDefined();
    expect(screen.getByRole('button', {name: 'Escanear de nuevo'}).hasAttribute('disabled')).toBe(
      true,
    );
  });
});
