import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Skeleton } from '../../../components/Skeleton';
import { Theme } from '../../../constants/theme';
import { listSize } from '../../VoterModule/listTokens';

interface ProfileSkeletonProps {
  theme: Theme;
}

export const ProfileSkeleton: React.FC<ProfileSkeletonProps> = ({ theme }) => {
  return (
    <View>
      <View style={[styles.header, { backgroundColor: theme.colors.header }]}>
        <Skeleton width={140} height={18} borderRadius={6} />
        <View style={styles.identityRow}>
          <Skeleton width={56} height={56} borderRadius={28} />
          <View style={styles.col}>
            <Skeleton width={150} height={18} borderRadius={4} />
            <Skeleton width={100} height={13} borderRadius={4} />
          </View>
        </View>
      </View>

      <View style={[styles.section, { borderBottomColor: theme.colors.border }]}>
        <Skeleton width={110} height={12} borderRadius={4} />
        {[0, 1, 2].map((key) => (
          <View key={key} style={styles.row}>
            <Skeleton width={34} height={34} borderRadius={listSize.radius} />
            <View style={styles.col}>
              <Skeleton width={90} height={11} borderRadius={4} />
              <Skeleton width={170} height={14} borderRadius={4} />
            </View>
          </View>
        ))}
      </View>

      <View style={[styles.section, { borderBottomColor: theme.colors.border }]}>
        <Skeleton width={120} height={12} borderRadius={4} />
        {[0, 1].map((key) => (
          <View key={key} style={styles.row}>
            <Skeleton width={34} height={34} borderRadius={listSize.radius} />
            <View style={styles.col}>
              <Skeleton width={100} height={11} borderRadius={4} />
              <Skeleton width={150} height={14} borderRadius={4} />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    gap: 14,
    paddingHorizontal: 16,
    paddingTop: 56,
    paddingBottom: 16,
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  section: {
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  col: {
    flex: 1,
    gap: 6,
  },
});
