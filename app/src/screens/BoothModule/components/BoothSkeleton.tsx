import React, { memo } from 'react';
import { View, StyleSheet } from 'react-native';
import { Skeleton } from '../../../components/Skeleton';
import { useAppTheme } from '../../../hooks/useAppTheme';
import { listSize } from '../../VoterModule/listTokens';

export const BoothSkeleton: React.FC = memo(() => {
  const { theme } = useAppTheme();

  return (
    <View style={[styles.row, { borderBottomColor: theme.colors.border }]}>
      <View style={styles.line}>
        <Skeleton
          width={listSize.avatar}
          height={listSize.avatar}
          borderRadius={listSize.avatar / 2}
        />
        <View style={styles.info}>
          <Skeleton width={150} height={15} borderRadius={4} />
          <Skeleton width={100} height={12} borderRadius={4} />
          <Skeleton width={170} height={11} borderRadius={4} />
        </View>
        <Skeleton width={52} height={28} borderRadius={6} />
      </View>

      <View style={styles.genderSection}>
        <Skeleton width="100%" height={4} borderRadius={2} />
        <View style={styles.genderRow}>
          <Skeleton width={96} height={12} borderRadius={4} />
          <Skeleton width={104} height={12} borderRadius={4} />
        </View>
      </View>
    </View>
  );
});

export default BoothSkeleton;

const styles = StyleSheet.create({
  row: {
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 0.5,
  },
  line: {
    gap: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  info: {
    flex: 1,
    gap: 5,
  },
  genderSection: {
    gap: 6,
    paddingLeft: listSize.avatar + 12,
  },
  genderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
});
