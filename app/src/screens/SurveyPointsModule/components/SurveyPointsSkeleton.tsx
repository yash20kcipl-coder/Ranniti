import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Skeleton } from '../../../components/Skeleton';
import { useAppTheme } from '../../../hooks/useAppTheme';

export const SurveyPointsSkeleton: React.FC = () => {
  const { theme } = useAppTheme();

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
      <View style={[styles.section, { borderBottomColor: theme.colors.border }]}>
        <View style={styles.rowBetween}>
          <Skeleton width={90} height={12} borderRadius={4} />
          <Skeleton width={64} height={14} borderRadius={4} />
        </View>
        <Skeleton width="100%" height={8} borderRadius={4} />
        <View style={styles.grid}>
          {[0, 1, 2, 3].map((idx) => (
            <View key={idx} style={styles.catItem}>
              <Skeleton width={26} height={26} borderRadius={8} />
              <Skeleton width="65%" height={12} borderRadius={4} />
            </View>
          ))}
        </View>
        <Skeleton width="100%" height={36} borderRadius={8} />
      </View>

      {[0, 1, 2, 3].map((idx) => (
        <View
          key={idx}
          style={[styles.row, { borderBottomColor: theme.colors.border }]}
        >
          <Skeleton width={36} height={36} borderRadius={18} />
          <View style={styles.col}>
            <Skeleton width="55%" height={14} borderRadius={4} />
            <Skeleton width="35%" height={11} borderRadius={4} />
          </View>
          <Skeleton width={52} height={22} borderRadius={999} />
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  section: {
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  catItem: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 0.5,
  },
  col: {
    flex: 1,
    gap: 5,
  },
});
