import {Menu, MenuItem, Popover, type PopoverProps} from 'react-aria-components';
import {Icon} from './icon';
import styles from './action-menu.module.css';

export interface ActionMenuItem<Key extends string> {
  key: Key;
  label: string;
  iconName: string;
}

interface ActionMenuProperties<Key extends string> {
  label: string;
  items: readonly ActionMenuItem<Key>[];
  onAction: (key: Key) => void;
  placement: PopoverProps['placement'];
  offset?: number;
}

export function ActionMenu<Key extends string>({
  label,
  items,
  onAction,
  placement,
  offset = 8,
}: ActionMenuProperties<Key>) {
  return (
    <Popover className={styles.popover} placement={placement} offset={offset}>
      <Menu
        className={styles.menu}
        aria-label={label}
        items={items}
        onAction={chosenKey => {
          const chosenItem = items.find(item => item.key === chosenKey);
          if (chosenItem !== undefined) {
            onAction(chosenItem.key);
          }
        }}
      >
        {item => (
          <MenuItem id={item.key} className={styles.item} textValue={item.label}>
            <Icon name={item.iconName} className={styles.itemIcon} />
            {item.label}
          </MenuItem>
        )}
      </Menu>
    </Popover>
  );
}
