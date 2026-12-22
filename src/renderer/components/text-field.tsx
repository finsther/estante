import {
  FieldError,
  Input,
  Label,
  Text,
  TextArea,
  TextField as AriaTextField,
  type TextFieldProps as AriaTextFieldProperties,
} from 'react-aria-components';
import {classNames} from './class-names';
import styles from './text-field.module.css';

interface TextFieldProperties extends Omit<
  AriaTextFieldProperties,
  'className' | 'children' | 'isInvalid'
> {
  label: string;
  description?: string;
  errorMessage?: string | undefined;
  isMultiline?: boolean;
  className?: string | undefined;
  isMonospaced?: boolean;
}

export function TextField({
  label,
  description,
  errorMessage,
  isMultiline = false,
  className,
  isMonospaced = false,
  ...ariaTextFieldProperties
}: TextFieldProperties) {
  const inputClassName = classNames(styles.input, isMonospaced && styles.monospaced);

  return (
    <AriaTextField
      {...ariaTextFieldProperties}
      className={classNames(styles.textField, className)}
      isInvalid={errorMessage !== undefined}
    >
      <Label className={styles.label}>{label}</Label>
      {isMultiline ? (
        <TextArea className={classNames(inputClassName, styles.multiline)} />
      ) : (
        <Input className={inputClassName} />
      )}
      {description !== undefined && (
        <Text slot="description" className={styles.description}>
          {description}
        </Text>
      )}
      <FieldError className={styles.error}>{errorMessage}</FieldError>
    </AriaTextField>
  );
}
