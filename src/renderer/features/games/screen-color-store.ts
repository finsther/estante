import {create} from 'zustand';

interface ScreenColorState {
  // Undefined while the screen shown has no game of its own to take the colors from.
  imageUrl: string | null | undefined;
  wearColorsOf: (imageUrl: string | null | undefined) => void;
}

export const useScreenColorStore = create<ScreenColorState>()(set => ({
  imageUrl: undefined,
  wearColorsOf: imageUrl => {
    set({imageUrl});
  },
}));
