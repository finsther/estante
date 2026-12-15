import {create} from 'zustand';

interface SnackbarAction {
  readonly label: string;
  readonly onPress: () => void;
}

interface SnackbarMessage {
  readonly text: string;
  readonly action?: SnackbarAction;
  readonly onDismiss?: () => void;
}

interface SnackbarState {
  message: SnackbarMessage | undefined;
  messageNumber: number;
  showMessage: (text: string, options?: Omit<SnackbarMessage, 'text'>) => void;
  dismiss: () => void;
  pressAction: () => void;
}

export const useSnackbarStore = create<SnackbarState>()((set, get) => ({
  message: undefined,
  messageNumber: 0,
  showMessage: (text, options) => {
    get().message?.onDismiss?.();
    set(state => ({message: {text, ...options}, messageNumber: state.messageNumber + 1}));
  },
  dismiss: () => {
    const {message} = get();
    set({message: undefined});
    message?.onDismiss?.();
  },
  pressAction: () => {
    const {message} = get();
    set({message: undefined});
    message?.action?.onPress();
  },
}));
