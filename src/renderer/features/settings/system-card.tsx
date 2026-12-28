import {useMutation, useQuery, useQueryClient} from '@tanstack/react-query';
import {useId} from 'react';
import {MenuTrigger, Text} from 'react-aria-components';
import {
  languagePreferences,
  type LanguagePreference,
} from '../../../shared/model/interface-language';
import type {SystemSettingsChange} from '../../../shared/model/system-settings';
import {queryKeys} from '../../api/query-keys';
import {Button} from '../../components/button';
import {classNames} from '../../components/class-names';
import {Icon} from '../../components/icon';
import {SelectionMenu} from '../../components/selection-menu';
import {Switch} from '../../components/switch';
import {messages} from '../../messages';
import styles from './settings-screen.module.css';

const systemMessages = messages.settings.system;

interface SettingSwitchProperties {
  iconName: string;
  title: string;
  description: string;
  isSelected: boolean;
  isDisabled?: boolean;
  onChange: (isSelected: boolean) => void;
}

function SettingSwitch({
  iconName,
  title,
  description,
  isSelected,
  isDisabled = false,
  onChange,
}: SettingSwitchProperties) {
  const titleId = useId();

  // Named by its title alone; the description is read after it, not as part of the name.
  return (
    <Switch
      aria-labelledby={titleId}
      className={classNames(styles.row, styles.switchRow)}
      isSelected={isSelected}
      isDisabled={isDisabled}
      onChange={onChange}
    >
      <Icon name={iconName} className={styles.rowIcon} />
      <span className={styles.rowText}>
        <span id={titleId} className={styles.rowTitle}>
          {title}
        </span>
        <Text slot="description" className={styles.rowSupportingText}>
          {description}
        </Text>
      </span>
    </Switch>
  );
}

const languageOptions = languagePreferences.map(language => ({
  key: language,
  label: systemMessages.languages[language],
}));

interface LanguageSettingProperties {
  language: LanguagePreference;
  onChange: (language: LanguagePreference) => void;
}

function LanguageSetting({language, onChange}: LanguageSettingProperties) {
  return (
    <div className={styles.row}>
      <Icon name="language" className={styles.rowIcon} />
      <span className={styles.rowTitle}>{systemMessages.language}</span>
      <MenuTrigger>
        <Button
          variant="outlined"
          aria-label={systemMessages.languageLabel(systemMessages.languages[language])}
        >
          {systemMessages.languages[language]}
          <Icon name="arrow_drop_down" />
        </Button>
        <SelectionMenu
          label={systemMessages.language}
          placement="bottom end"
          options={languageOptions}
          selectedKey={language}
          onSelect={onChange}
        />
      </MenuTrigger>
    </div>
  );
}

export function SystemCard() {
  const queryClient = useQueryClient();
  const systemSettings = useQuery({
    queryKey: queryKeys.systemSettings,
    queryFn: () => window.estante.getSystemSettings(),
  });
  const changeSettings = useMutation({
    mutationFn: (settingsChange: SystemSettingsChange) =>
      window.estante.changeSystemSettings(settingsChange),
    onSuccess: settings => {
      queryClient.setQueryData(queryKeys.systemSettings, settings);
    },
  });
  const settings = systemSettings.data;

  return (
    <section className={styles.card} aria-labelledby="system-heading">
      <h2 id="system-heading" className={styles.cardHeading}>
        {systemMessages.heading}
      </h2>
      {settings && (
        <>
          <LanguageSetting
            language={settings.language}
            onChange={language => {
              changeSettings.mutate({language});
            }}
          />
          <SettingSwitch
            iconName="timer"
            title={systemMessages.keepRunningInTray}
            description={systemMessages.keepRunningInTrayDescription}
            isSelected={settings.keepRunningInTray}
            onChange={keepRunningInTray => {
              changeSettings.mutate({keepRunningInTray});
            }}
          />
          <SettingSwitch
            iconName="power_settings_new"
            title={systemMessages.openAtLogin}
            description={
              settings.canOpenAtLogin
                ? systemMessages.openAtLoginDescription
                : systemMessages.openAtLoginUnavailable
            }
            isSelected={settings.openAtLogin}
            isDisabled={!settings.canOpenAtLogin}
            onChange={openAtLogin => {
              changeSettings.mutate({openAtLogin});
            }}
          />
        </>
      )}
    </section>
  );
}
