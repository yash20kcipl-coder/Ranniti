import React, { memo } from 'react';
import { View, StyleSheet } from 'react-native';
import { Skeleton } from '../../../components/Skeleton';
import { useAppTheme } from '../../../hooks/useAppTheme';
import { listSize } from '../../VoterModule/listTokens';

export const InfluencerCardSkeleton: React.FC = memo(() => {
  const { theme } = useAppTheme();

  return (
    <View style={[styles.row, { borderBottomColor: theme.colors.border }]}>
      <View style={styles.line}>
        <Skeleton width={listSize.avatar} height={listSize.avatar} borderRadius={listSize.avatar / 2} />
        <View style={styles.info}>
          <Skeleton width={140} height={15} borderRadius={4} />
          <Skeleton width={110} height={13} borderRadius={4} />
          <Skeleton width={90} height={11} borderRadius={4} />
        </View>
        <Skeleton width={52} height={28} borderRadius={6} />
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
        <View style={styles.rightMeta}>
          <Skeleton width={76} height={13} borderRadius={4} />
        </View>
      </View>
    </View>
  );
});

export default InfluencerCardSkeleton;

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
    gap: 6,
  },
  actions: {
    gap: 8,
    flexDirection: 'row',
  },
  rightMeta: {
    flex: 1,
    alignItems: 'flex-end',
  },
});
