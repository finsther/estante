import type {ReactNode} from 'react';
import {Form} from 'react-aria-components';
import {Button} from '../../components/button';
import {Icon} from '../../components/icon';
import styles from './settings-screen.module.css';

interface ProviderAccessCardProperties {
  headingId: string;
  heading: string;
  title: string;
  // Undefined until it is known whether Estante has access.
  state: string | undefined;
  removeLabel: string;
  isRemoveShown: boolean;
  isRemoving: boolean;
  onRemove: () => void;
  // The fields for the key or the credentials.
  children: ReactNode;
  saveLabel: string;
  isSaveDisabled: boolean;
  onSave: () => void;
  getAccessLabel: string;
  onGetAccess: () => void;
}

export function ProviderAccessCard({
  headingId,
  heading,
  title,
  state,
  removeLabel,
  isRemoveShown,
  isRemoving,
  onRemove,
  children,
  saveLabel,
  isSaveDisabled,
  onSave,
  getAccessLabel,
  onGetAccess,
}: ProviderAccessCardProperties) {
  return (
    <section className={styles.card} aria-labelledby={headingId}>
      <h2 id={headingId} className={styles.cardHeading}>
        {heading}
      </h2>
      <div className={styles.row}>
        <Icon name="key" className={styles.rowIcon} />
        <div className={styles.rowText}>
          <span className={styles.rowTitle}>{title}</span>
          {state !== undefined && <span className={styles.rowSupportingText}>{state}</span>}
        </div>
        {isRemoveShown && (
          <Button variant="text" isDisabled={isRemoving} onPress={onRemove}>
            {removeLabel}
          </Button>
        )}
      </div>
      <Form
        className={styles.accessForm}
        validationBehavior="aria"
        onSubmit={event => {
          event.preventDefault();
          onSave();
        }}
      >
        {children}
        <div className={styles.cardFooter}>
          <Button variant="filled" type="submit" isDisabled={isSaveDisabled}>
            {saveLabel}
          </Button>
          <Button variant="text" iconName="open_in_new" onPress={onGetAccess}>
            {getAccessLabel}
          </Button>
        </div>
      </Form>
    </section>
  );
}
