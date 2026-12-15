import {classNames} from './class-names';
import styles from './icon.module.css';

interface IconProperties {
  name: string;
  isFilled?: boolean;
  className?: string;
}

export function Icon({name, isFilled = false, className}: IconProperties) {
  return (
    <span
      className={classNames('material-symbols-rounded', styles.icon, className)}
      data-filled={isFilled || undefined}
      aria-hidden="true"
    >
      {name}
    </span>
  );
}
