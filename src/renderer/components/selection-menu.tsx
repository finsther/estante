import {Menu, MenuItem, Popover, type PopoverProps} from 'react-aria-components';
import {Icon} from './icon';
import styles from './selection-menu.module.css';

export interface SelectionMenuOption<Key extends string> {
  key: Key;
  label: string;
}

interface SelectionMenuProperties<Key extends string> {
  label: string;
  options: readonly SelectionMenuOption<Key>[];
  selectedKey: Key;
  onSelect: (key: Key) => void;
  placement: PopoverProps['placement'];
}

export function SelectionMenu<Key extends string>({
  label,
  options,
  selectedKey,
  onSelect,
  placement,
}: SelectionMenuProperties<Key>) {
  return (
    <Popover className={styles.popover} placement={placement} offset={4}>
      <Menu
        className={styles.menu}
        aria-label={label}
        items={options}
        selectionMode="single"
        selectedKeys={[selectedKey]}
        disallowEmptySelection
        onAction={chosenKey => {
          const chosenOption = options.find(option => option.key === chosenKey);
          if (chosenOption !== undefined) {
            onSelect(chosenOption.key);
          }
        }}
      >
        {option => (
          <MenuItem id={option.key} className={styles.item}>
            <Icon name="check" className={styles.checkIcon} />
            {option.label}
          </MenuItem>
        )}
      </Menu>
    </Popover>
  );
}
