import type {ReactNode} from 'react';
import {Dialog, Form, Heading, Modal, ModalOverlay} from 'react-aria-components';
import {Button} from './button';
import styles from './confirmation-dialog.module.css';

interface FormDialogProperties {
  title: string;
  children: ReactNode;
  cancelLabel: string;
  submitLabel: string;
  isSubmitDisabled: boolean;
  onCancel: () => void;
  onSubmit: () => void;
}

// Shown for as long as it is rendered, so what was written in it is gone the next time.
export function FormDialog({
  title,
  children,
  cancelLabel,
  submitLabel,
  isSubmitDisabled,
  onCancel,
  onSubmit,
}: FormDialogProperties) {
  return (
    <ModalOverlay
      className={styles.overlay}
      isOpen
      onOpenChange={shouldOpen => {
        if (!shouldOpen) {
          onCancel();
        }
      }}
    >
      <Modal className={styles.modal}>
        <Dialog>
          <Form
            className={styles.dialog}
            validationBehavior="aria"
            onSubmit={event => {
              event.preventDefault();
              onSubmit();
            }}
          >
            <Heading slot="title" level={2} className={styles.title}>
              {title}
            </Heading>
            {children}
            <div className={styles.actions}>
              <Button variant="text" onPress={onCancel}>
                {cancelLabel}
              </Button>
              <Button variant="filled" type="submit" isDisabled={isSubmitDisabled}>
                {submitLabel}
              </Button>
            </div>
          </Form>
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
}
