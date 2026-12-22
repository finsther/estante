import {useId} from 'react';
import {ToggleButton, ToggleButtonGroup} from 'react-aria-components';
import {knownGenres} from '../../../shared/model/game-information';
import {Icon} from '../../components/icon';
import {messages} from '../../messages';
import styles from './genre-chips.module.css';

interface GenreChipsProperties {
  originalGenres: readonly string[];
  selectedGenres: readonly string[];
  onChange: (genres: string[]) => void;
}

const genreOrder = new Intl.Collator(messages.locale);

export function GenreChips({originalGenres, selectedGenres, onChange}: GenreChipsProperties) {
  const labelId = useId();
  const genres = [...new Set([...knownGenres, ...originalGenres, ...selectedGenres])].toSorted(
    (first, second) =>
      genreOrder.compare(
        messages.gameMetadata.genreName(first),
        messages.gameMetadata.genreName(second),
      ),
  );

  return (
    <div className={styles.field}>
      <span id={labelId} className={styles.label}>
        {messages.gameMetadata.genres}
      </span>
      <ToggleButtonGroup
        className={styles.chips}
        aria-labelledby={labelId}
        selectionMode="multiple"
        selectedKeys={selectedGenres}
        onSelectionChange={keys => {
          // The first genres are the ones Inicio shows, so the original ones keep their place.
          const kept = originalGenres.filter(genre => keys.has(genre));
          const added = [...keys].map(String).filter(genre => !originalGenres.includes(genre));
          onChange([...kept, ...added]);
        }}
      >
        {genres.map(genre => (
          <ToggleButton key={genre} id={genre} className={styles.chip}>
            <Icon name="check" className={styles.check} />
            {messages.gameMetadata.genreName(genre)}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
    </div>
  );
}
