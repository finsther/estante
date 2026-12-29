import type {ReactNode} from 'react';
import {Form, Heading} from 'react-aria-components';
import {Button} from './button';
import styles from './modal-dialog.module.css';

interface DialogFormProperties {
  title: string;
  children: ReactNode;
  cancelLabel: string;
  submitLabel: string;
  isSubmitDisabled: boolean;
  onCancel: () => void;
  onSubmit: () => void;
}

export function DialogForm({
  title,
  children,
  cancelLabel,
  submitLabel,
  isSubmitDisabled,
  onCancel,
  onSubmit,
}: DialogFormProperties) {
  return (
    <Form
      className={styles.form}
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
  );
}
