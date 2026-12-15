import {create} from 'zustand';

interface SnackbarState {
  message: string | undefined;
  messageNumber: number;
  showMessage: (message: string) => void;
  dismiss: () => void;
}

export const useSnackbarStore = create<SnackbarState>()(set => ({
  message: undefined,
  messageNumber: 0,
  showMessage: message => {
    set(state => ({message, messageNumber: state.messageNumber + 1}));
  },
  dismiss: () => {
    set({message: undefined});
  },
}));
