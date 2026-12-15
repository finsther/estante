import {Button, MenuTrigger} from 'react-aria-components';
import {Icon} from '../../components/icon';
import {SelectionMenu, type SelectionMenuOption} from '../../components/selection-menu';
import {messages} from '../../messages';
import styles from './library-toolbar.module.css';

const noFilterKey = 'noFilter';

interface FilterChipMenuProperties<Key extends string> {
  filterName: string;
  noFilterLabel: string;
  options: readonly SelectionMenuOption<Key>[];
  selectedKey: Key | undefined;
  onSelectionChange: (key: Key | undefined) => void;
}

export function FilterChipMenu<Key extends string>({
  filterName,
  noFilterLabel,
  options,
  selectedKey,
  onSelectionChange,
}: FilterChipMenuProperties<Key>) {
  const selectedOption = options.find(option => option.key === selectedKey);

  return (
    <MenuTrigger>
      <Button
        className={styles.filterChip}
        data-active={selectedOption !== undefined || undefined}
        aria-label={messages.library.filterChipLabel(filterName, selectedOption?.label)}
      >
        <Icon name="check" className={styles.filterChipCheck} />
        <span className={styles.filterChipValue}>{selectedOption?.label ?? filterName}</span>
        <Icon name="arrow_drop_down" className={styles.filterChipIcon} />
      </Button>
      <SelectionMenu<Key | typeof noFilterKey>
        label={filterName}
        placement="bottom start"
        options={[{key: noFilterKey, label: noFilterLabel}, ...options]}
        selectedKey={selectedKey ?? noFilterKey}
        onSelect={key => {
          onSelectionChange(key === noFilterKey ? undefined : key);
        }}
      />
    </MenuTrigger>
  );
}
