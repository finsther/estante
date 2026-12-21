import type {ComponentProps} from 'react';
import {classNames} from './class-names';
import styles from './keyboard-key.module.css';

export function KeyboardKey({className, ...properties}: ComponentProps<'kbd'>) {
  return <kbd className={classNames(styles.key, className)} {...properties} />;
}
