import type {ReactNode} from 'react';
import {Heading} from 'react-aria-components';
import {Button} from './button';
import {ModalDialog} from './modal-dialog';
import styles from './modal-dialog.module.css';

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
    <ModalDialog
      role="alertdialog"
      isOpen={isOpen}
      isKeyboardDismissDisabled={isConfirming}
      onClose={onCancel}
    >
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
    </ModalDialog>
  );
}
