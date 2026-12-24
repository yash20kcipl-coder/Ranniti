import React from 'react';
import { Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Theme } from '../../../constants/theme';
import { listSize } from '../listTokens';
import { detailText } from '../detailTokens';
import { TranslationKeys } from '../../../languages/en';
import { Voter } from '../../../store/reducers/voters';
import { MaterialDesignIcons } from '../../../components/MaterialDesignIcons';
import { RELATION_LABELS } from './VoterDetailHeader';
import { VoterInfoRow, VoterInfoSection } from './VoterInfoRow';

interface VoterFamilySectionProps {
  voter: Voter;
  t: (key: TranslationKeys) => string;
  theme: Theme;
  onViewFamily: () => void;
}

export const VoterFamilySection: React.FC<VoterFamilySectionProps> = ({ voter, t, theme, onViewFamily }) => {
  const relationKey = RELATION_LABELS[voter.relation || ''] || 'voterRelative';
  const selfAsHead = voter.familyInfluencedCount
    ? `${t('thisVoter')} (${voter.familyInfluencedCount} ${t('votersCount')})`
    : t('thisVoter');

  return (
    <VoterInfoSection icon="home" title={t('familyAndHome')} theme={theme}>
      <VoterInfoRow theme={theme} label={t(relationKey)} value={voter.relativeName} />
      <VoterInfoRow
        theme={theme}
        label={t('familyInfluencer')}
        value={voter.isFamilyHead ? selfAsHead : voter.familyInfluencerName}
      />
      <VoterInfoRow theme={theme} label={t('houseNo')} value={voter.houseNo} />
      <VoterInfoRow theme={theme} label={t('address')} value={voter.fullAddress} />
      <VoterInfoRow theme={theme} label={t('villageOrCity')} value={voter.village} />
      <VoterInfoRow theme={theme} label={t('talukaOrTehsil')} value={voter.taluka} />
      <VoterInfoRow theme={theme} label={t('district')} value={voter.districtName} />

      <TouchableOpacity
        activeOpacity={0.7}
        onPress={onViewFamily}
        style={styles.familyLink}
        accessibilityRole="button"
      >
        <MaterialDesignIcons name="account-group" size={listSize.icon} color={theme.colors.primary} />
        <Text style={[styles.familyLinkText, { color: theme.colors.primary }]}>{t('seeFamilyMembers')}</Text>
        <MaterialDesignIcons name="chevron-right" size={listSize.icon} color={theme.colors.primary} />
      </TouchableOpacity>
    </VoterInfoSection>
  );
};

const styles = StyleSheet.create({
  familyLink: {
    gap: 12,
    alignItems: 'center',
    flexDirection: 'row',
    minHeight: listSize.control,
  },
  familyLinkText: {
    ...detailText.bodyStrong,
    flex: 1,
  },
});
