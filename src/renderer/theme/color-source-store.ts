import {create} from 'zustand';
import type {ColorSource} from './color-scheme';

export const emptyLibraryColorSource: ColorSource = {kind: 'cover', seedColor: '#009c9a'};

interface ColorSourceState {
  colorSource: ColorSource;
  showColorSource: (colorSource: ColorSource) => void;
}

export const useColorSourceStore = create<ColorSourceState>()(set => ({
  colorSource: emptyLibraryColorSource,
  showColorSource: colorSource => {
    set({colorSource});
  },
}));
