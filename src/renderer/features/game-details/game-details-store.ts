import {create} from 'zustand';

interface GameDetailsState {
  openGameId: number | undefined;
  openGameDetails: (gameId: number) => void;
  closeGameDetails: () => void;
}

export const useGameDetailsStore = create<GameDetailsState>()(set => ({
  openGameId: undefined,
  openGameDetails: gameId => {
    set({openGameId: gameId});
  },
  closeGameDetails: () => {
    set({openGameId: undefined});
  },
}));
