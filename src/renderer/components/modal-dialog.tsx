import type {ReactNode} from 'react';
import {Dialog, Modal, ModalOverlay} from 'react-aria-components';
import styles from './modal-dialog.module.css';

interface ModalDialogProperties {
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
  role?: 'dialog' | 'alertdialog';
  size?: 'medium' | 'large';
  isDismissable?: boolean;
  isKeyboardDismissDisabled?: boolean;
}

export function ModalDialog({
  isOpen,
  onClose,
  children,
  role = 'dialog',
  size = 'medium',
  isDismissable = false,
  isKeyboardDismissDisabled = false,
}: ModalDialogProperties) {
  return (
    <ModalOverlay
      className={styles.overlay}
      isOpen={isOpen}
      // While it closes, a second press must not reach its buttons.
      inert={!isOpen}
      isDismissable={isDismissable}
      isKeyboardDismissDisabled={isKeyboardDismissDisabled}
      onOpenChange={shouldOpen => {
        if (!shouldOpen) {
          onClose();
        }
      }}
    >
      <Modal className={styles.modal} data-size={size}>
        <Dialog role={role} className={styles.dialog}>
          {children}
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
}
