import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Theme } from '../../../constants/theme';
import { LanguageCode } from '../../../languages';
import { getFormattedAppVersion } from '../../../utils/version';
import { listSize, listText } from '../../VoterModule/listTokens';
import { MaterialDesignIcons } from '../../../components/MaterialDesignIcons';

interface ProfileSettingsSectionProps {
  language: string;
  setLanguage: (lang: LanguageCode) => void;
  t: (key: any) => string;
  theme: Theme;
}

const LANGUAGES: Array<{ code: LanguageCode; labelKey: string }> = [
  { code: 'en', labelKey: 'english' },
  { code: 'hi', labelKey: 'hindi' },
  { code: 'gu', labelKey: 'gujarati' },
];

export const ProfileSettingsSection: React.FC<ProfileSettingsSectionProps> = ({
  language,
  setLanguage,
  t,
  theme,
}) => {
  const formattedVersion = getFormattedAppVersion();

  return (
    <View
      style={[
        styles.section,
        {
          backgroundColor: theme.colors.surface,
          borderBottomColor: theme.colors.border,
        },
      ]}
    >
      <Text style={[styles.sectionTitle, { color: theme.colors.textSecondary }]}>
        {t('selectLanguage')}
      </Text>

      <View style={styles.langRow}>
        {LANGUAGES.map((lang) => {
          const active = language === lang.code;
          return (
            <TouchableOpacity
              key={lang.code}
              activeOpacity={0.8}
              onPress={() => setLanguage(lang.code)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[
                styles.langChip,
                active
                  ? { backgroundColor: theme.colors.primary }
                  : { backgroundColor: theme.colors.inputBackground },
              ]}
            >
              <Text
                style={[
                  styles.langText,
                  { color: active ? '#FFFFFF' : theme.colors.text },
                ]}
                numberOfLines={1}
              >
                {t(lang.labelKey)}
              </Text>
              {active && (
                <MaterialDesignIcons name="check-circle" size={14} color="#FFFFFF" />
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={[styles.versionText, { color: theme.colors.textSecondary }]}>
        {t('appName')} {t('appVersion')} {formattedVersion}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    gap: 10,
    borderBottomWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  sectionTitle: {
    ...listText.captionStrong,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  langRow: {
    flexDirection: 'row',
    gap: 8,
  },
  langChip: {
    flex: 1,
    height: listSize.control,
    borderRadius: listSize.radius,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 8,
  },
  langText: {
    ...listText.bodyStrong,
  },
  versionText: {
    ...listText.caption,
  },
});
