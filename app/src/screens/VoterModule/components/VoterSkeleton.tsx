import React, { memo } from 'react';
import { listSize } from '../listTokens';
import { View, StyleSheet } from 'react-native';
import { Skeleton } from '../../../components/Skeleton';
import { useAppTheme } from '../../../hooks/useAppTheme';

export const VoterSkeleton: React.FC = memo(() => {
  const { theme } = useAppTheme();

  return (
    <View style={[styles.row, { borderBottomColor: theme.colors.border }]}>
      <View style={styles.line}>
        <Skeleton width={listSize.avatar} height={listSize.avatar} borderRadius={listSize.avatar / 2} />
        <View style={styles.info}>
          <Skeleton width={140} height={16} borderRadius={4} />
          <Skeleton width={110} height={14} borderRadius={4} />
        </View>
        <Skeleton width={64} height={24} borderRadius={4} />
      </View>

      <View style={styles.line}>
        <View style={styles.actions}>
          {[0, 1, 2].map((key) => (
            <Skeleton
              key={key}
              width={listSize.rowControl}
              height={listSize.rowControl}
              borderRadius={listSize.radius}
            />
          ))}
        </View>
        <View style={styles.booth}>
          <Skeleton width={90} height={12} borderRadius={4} />
          <Skeleton width={64} height={14} borderRadius={4} />
        </View>
      </View>
    </View>
  );
});

export default VoterSkeleton;

const styles = StyleSheet.create({
  row: {
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  line: {
    gap: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  info: {
    flex: 1,
    gap: 8,
  },
  actions: {
    gap: 8,
    flexDirection: 'row',
  },
  booth: {
    flex: 1,
    gap: 8,
    alignItems: 'flex-end',
  },
});
