import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Theme } from '../../../constants/theme';
import { listSize, listText } from '../../VoterModule/listTokens';
import { MaterialDesignIcons } from '../../../components/MaterialDesignIcons';

interface ProfileLogoutSectionProps {
  onPressLogout: () => void;
  t: (key: any) => string;
  theme: Theme;
}

export const ProfileLogoutSection: React.FC<ProfileLogoutSectionProps> = ({
  onPressLogout,
  t,
}) => {
  return (
    <View style={styles.container}>
      <TouchableOpacity
        activeOpacity={0.75}
        style={styles.logoutBtn}
        onPress={onPressLogout}
        accessibilityRole="button"
        accessibilityLabel={t('logout')}
      >
        <MaterialDesignIcons name="logout" size={18} color="#DC2626" />
        <Text style={styles.logoutText}>{t('logout')}</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 44,
    borderRadius: listSize.radius,
    backgroundColor: '#FEE2E2',
  },
  logoutText: {
    ...listText.bodyStrong,
    color: '#DC2626',
  },
});
