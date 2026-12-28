import type {ReactNode} from 'react';
import {Dialog, Heading, Modal, ModalOverlay} from 'react-aria-components';
import {Button} from './button';
import styles from './confirmation-dialog.module.css';

interface ConfirmationDialogProperties {
  title: string;
  children: ReactNode;
  cancelLabel: string;
  confirmLabel: string;
  isOpen: boolean;
  isConfirming: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmationDialog({
  title,
  children,
  cancelLabel,
  confirmLabel,
  isOpen,
  isConfirming,
  onCancel,
  onConfirm,
}: ConfirmationDialogProperties) {
  return (
    <ModalOverlay
      className={styles.overlay}
      isOpen={isOpen}
      isKeyboardDismissDisabled={isConfirming}
      onOpenChange={shouldOpen => {
        if (!shouldOpen) {
          onCancel();
        }
      }}
    >
      <Modal className={styles.modal}>
        <Dialog role="alertdialog" className={styles.dialog}>
          <Heading slot="title" level={2} className={styles.title}>
            {title}
          </Heading>
          <div className={styles.content}>{children}</div>
          <div className={styles.actions}>
            <Button variant="text" autoFocus isDisabled={isConfirming} onPress={onCancel}>
              {cancelLabel}
            </Button>
            <Button variant="filled" isDisabled={isConfirming} onPress={onConfirm}>
              {confirmLabel}
            </Button>
          </div>
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
}
