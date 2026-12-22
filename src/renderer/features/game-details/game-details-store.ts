import {create} from 'zustand';

interface GameDetailsState {
  openGameId: number | undefined;
  isEditing: boolean;
  hasStoppedEditing: boolean;
  openGameDetails: (gameId: number) => void;
  closeGameDetails: () => void;
  startEditing: () => void;
  stopEditing: () => void;
}

export const useGameDetailsStore = create<GameDetailsState>()(set => ({
  openGameId: undefined,
  isEditing: false,
  hasStoppedEditing: false,
  openGameDetails: gameId => {
    set({openGameId: gameId, isEditing: false, hasStoppedEditing: false});
  },
  closeGameDetails: () => {
    set({openGameId: undefined, isEditing: false, hasStoppedEditing: false});
  },
  startEditing: () => {
    set({isEditing: true});
  },
  stopEditing: () => {
    set({isEditing: false, hasStoppedEditing: true});
  },
}));
