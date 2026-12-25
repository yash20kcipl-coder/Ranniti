import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Theme } from '../../../constants/theme';
import { listText } from '../../VoterModule/listTokens';
import { formatPhoneNumber } from '../../../utils/phoneUtils';
import toast from '../../../utils/toast';
import { ProfileInfoTile } from './ProfileInfoTile';

interface ProfileContactSectionProps {
  user: any;
  t: (key: any) => string;
  theme: Theme;
}

export const ProfileContactSection: React.FC<ProfileContactSectionProps> = ({ user, t, theme }) => {
  const phone = formatPhoneNumber(user?.phone || user?.mobile);
  const email = user?.email || '—';

  const rawStatus = String(user?.status || 'active').toLowerCase();
  const statusLabel =
    rawStatus === 'inactive'
      ? t('inactive')
      : rawStatus === 'suspended'
        ? t('suspended')
        : t('active');

  const handleCopy = (text: string, label: string) => {
    if (text && text !== '—') {
      toast.success(`${label}: ${text}`);
    }
  };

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
        {t('contactInformation')}
      </Text>

      <ProfileInfoTile
        label={t('phoneNumber')}
        value={phone}
        icon="phone-outline"
        iconColor="#1E40AF"
        iconBg="#E8EEFD"
        onPress={() => handleCopy(phone, t('phoneNumber'))}
        theme={theme}
      />

      <ProfileInfoTile
        label={t('emailAddress')}
        value={email}
        icon="email-outline"
        iconColor="#4338CA"
        iconBg="#EEF2FF"
        onPress={() => handleCopy(email, t('emailAddress'))}
        theme={theme}
      />

      <ProfileInfoTile
        label={t('accountStatus')}
        value={statusLabel}
        icon="check-decagram"
        iconColor={rawStatus === 'active' ? '#157A3C' : theme.colors.textSecondary}
        iconBg={rawStatus === 'active' ? '#E3F6EA' : theme.colors.inputBackground}
        valueColor={rawStatus === 'active' ? '#157A3C' : theme.colors.text}
        theme={theme}
        isLast
      />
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
