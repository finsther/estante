import {create} from 'zustand';

interface FeaturedGameState {
  featuredGameId: number | undefined;
  featureGame: (gameId: number) => void;
}

export const useFeaturedGameStore = create<FeaturedGameState>()(set => ({
  featuredGameId: undefined,
  featureGame: gameId => {
    set({featuredGameId: gameId});
  },
}));
