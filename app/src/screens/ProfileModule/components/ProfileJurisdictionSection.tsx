import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Theme } from '../../../constants/theme';
import { listText } from '../../VoterModule/listTokens';
import { ProfileInfoTile } from './ProfileInfoTile';

interface ProfileJurisdictionSectionProps {
  user: any;
  t: (key: any) => string;
  theme: Theme;
}

export const ProfileJurisdictionSection: React.FC<ProfileJurisdictionSectionProps> = ({
  user,
  t,
  theme,
}) => {
  const pc = user?.assignedPc || user?.assignedPcName || t('all');
  const area = user?.assignedArea || user?.assignedWard || t('all');
  const boothCount = user?.assignedBoothIds?.length || 0;
  const booths = boothCount > 0 ? `${boothCount} ${boothCount === 1 ? t('booth') : t('booths')}` : t('all');
  const parentLeader = user?.parentLeaderName || (user?.parentLeaderId ? `#${user.parentLeaderId}` : null);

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
        {t('jurisdictionDetails')}
      </Text>

      <ProfileInfoTile
        label={t('assignedPcLabel')}
        value={pc}
        icon="city-variant-outline"
        iconColor="#1E40AF"
        iconBg="#E8EEFD"
        theme={theme}
      />

      <ProfileInfoTile
        label={t('assignedBoothsLabel')}
        value={booths}
        icon="vote-outline"
        iconColor="#157A3C"
        iconBg="#E3F6EA"
        theme={theme}
      />

      <ProfileInfoTile
        label={t('assignedAreaLabel')}
        value={area}
        icon="map-marker-outline"
        iconColor="#B45309"
        iconBg="#FEF3C7"
        theme={theme}
        isLast={!parentLeader}
      />

      {Boolean(parentLeader) && (
        <ProfileInfoTile
          label={t('parentLeaderLabel')}
          value={parentLeader}
          icon="account-tie-outline"
          iconColor="#4338CA"
          iconBg="#EEF2FF"
          theme={theme}
          isLast
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    borderBottomWidth: 1,
    paddingTop: 12,
    paddingBottom: 4,
  },
  sectionTitle: {
    ...listText.captionStrong,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    paddingHorizontal: 16,
    marginBottom: 2,
  },
});
