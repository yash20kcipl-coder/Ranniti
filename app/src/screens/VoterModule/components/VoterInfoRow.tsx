import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { listSize } from '../listTokens';
import { detailText } from '../detailTokens';
import { Theme } from '../../../constants/theme';
import { MaterialDesignIcons } from '../../../components/MaterialDesignIcons';

interface VoterInfoSectionProps {
  icon: string;
  title: string;
  theme: Theme;
  children: React.ReactNode;
}

/** A section of the voter details screen: heading, then plain rows, with a line below. */
export const VoterInfoSection: React.FC<VoterInfoSectionProps> = ({ icon, title, theme, children }) => (
  <View style={[styles.section, { borderBottomColor: theme.colors.border }]}>
    <View style={styles.heading}>
      <MaterialDesignIcons name={icon} size={listSize.icon} color={theme.colors.primary} />
      <Text style={[styles.title, { color: theme.colors.primary }]} accessibilityRole="header">
        {title}
      </Text>
    </View>
    {children}
  </View>
);

interface VoterInfoRowProps {
  label: string;
  value?: string | number | null;
  theme: Theme;
}

/** Label on the left, value on the right. Renders nothing when there is no value. */
export const VoterInfoRow: React.FC<VoterInfoRowProps> = ({ label, value, theme }) => {
  if (!value) return null;

  return (
    <View style={styles.row}>
      <Text style={[styles.label, { color: theme.colors.textSecondary }]}>{label}</Text>
      <Text style={[styles.value, { color: theme.colors.text }]} selectable>
        {value}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    gap: 6,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  heading: {
    gap: 8,
    alignItems: 'center',
    flexDirection: 'row',
  },
  title: detailText.bodyStrong,
  row: {
    gap: 12,
    flexDirection: 'row',
  },
  label: {
    ...detailText.body,
    width: '34%',
  },
  value: {
    ...detailText.value,
    flex: 1,
  },
});
