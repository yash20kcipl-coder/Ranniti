import React, { memo } from 'react';
import { listSize } from '../listTokens';
import { View, StyleSheet } from 'react-native';
import { Skeleton } from '../../../components/Skeleton';
import { useAppTheme } from '../../../hooks/useAppTheme';

export const SocietyCardSkeleton: React.FC = memo(() => {
  const { theme } = useAppTheme();

  return (
    <View style={[styles.row, { borderBottomColor: theme.colors.border }]}>
      <Skeleton width={listSize.avatar} height={listSize.avatar} borderRadius={listSize.radius} />
      <View style={styles.info}>
        <Skeleton width={150} height={16} borderRadius={4} />
        <Skeleton width={90} height={12} borderRadius={4} />
        <Skeleton width={110} height={12} borderRadius={4} />
        <Skeleton width={130} height={12} borderRadius={4} />
      </View>
      <Skeleton width={48} height={32} borderRadius={4} />
    </View>
  );
});

export default SocietyCardSkeleton;

const styles = StyleSheet.create({
  row: {
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  info: {
    flex: 1,
    gap: 8,
  },
});
