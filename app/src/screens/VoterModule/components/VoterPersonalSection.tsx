import React from 'react';
import moment from 'moment';
import { Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Theme } from '../../../constants/theme';
import { listSize } from '../listTokens';
import { detailText } from '../detailTokens';
import { TranslationKeys } from '../../../languages/en';
import { Voter } from '../../../store/reducers/voters';
import { VoterInfoRow, VoterInfoSection } from './VoterInfoRow';

interface VoterPersonalSectionProps {
  voter: Voter;
  t: (key: TranslationKeys) => string;
  theme: Theme;
  /** Set only when the volunteer may fill in missing details. */
  onAddDetails?: () => void;
}

const formatDob = (dob?: string) => {
  const parsed = moment(dob, moment.ISO_8601, true);
  return parsed.isValid() ? parsed.format('DD-MM-YYYY') : dob;
};

export const VoterPersonalSection: React.FC<VoterPersonalSectionProps> = ({ voter, t, theme, onAddDetails }) => {
  const rows = [
    { label: t('caste'), value: voter.casteName },
    { label: t('subCaste'), value: voter.subcasteName, optional: true },
    { label: t('religion'), value: voter.religionName },
    { label: t('profession'), value: voter.profession || voter.professionType },
    { label: t('dob'), value: formatDob(voter.dob) },
    { label: t('bloodGroup'), value: voter.bloodGroup },
    { label: t('email'), value: voter.email, optional: true },
  ];
  const missing = rows.filter((row) => !row.value && !row.optional).map((row) => row.label);
  const showMissing = Boolean(onAddDetails) && missing.length > 0;

  if (!showMissing && rows.every((row) => !row.value)) return null;

  return (
    <VoterInfoSection icon="account" title={t('voterPersonalDetails')} theme={theme}>
      {rows.map((row) => (
        <VoterInfoRow key={row.label} theme={theme} label={row.label} value={row.value} />
      ))}
      {showMissing && (
        <TouchableOpacity
          activeOpacity={0.7}
          style={styles.missing}
          onPress={onAddDetails}
          accessibilityRole="button"
        >
          <Text style={[styles.missingText, { color: theme.colors.textSecondary }]}>
            {t('detailsNotAdded')}: {missing.join(', ')}
          </Text>
          <Text style={[styles.addText, { color: theme.colors.primary }]}>{t('addVoterDetails')}</Text>
        </TouchableOpacity>
      )}
    </VoterInfoSection>
  );
};

const styles = StyleSheet.create({
  missing: {
    gap: 12,
    alignItems: 'center',
    flexDirection: 'row',
    minHeight: listSize.control,
  },
  missingText: {
    ...detailText.caption,
    flex: 1,
  },
  addText: detailText.bodyStrong,
});
