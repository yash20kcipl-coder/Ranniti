import React from 'react';
import { useLanguage } from '../../../languages';
import { listSize, listText } from '../listTokens';
import { useAppTheme } from '../../../hooks/useAppTheme';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialDesignIcons } from '../../../components/MaterialDesignIcons';

interface VoterListEmptyStateProps {
  hasActiveFilters: boolean;
  searchQuery?: string;
  onClearFilters: () => void;
  onOpenFilterModal?: () => void;
  onRefresh?: () => void;
  t?: (key: any) => string;
  title?: string;
  description?: string;
  icon?: string;
}

export const VoterListEmptyState: React.FC<VoterListEmptyStateProps> = ({
  hasActiveFilters,
  searchQuery,
  onClearFilters,
  onOpenFilterModal,
  onRefresh,
  t,
  title,
  description,
  icon,
}) => {
  const { theme } = useAppTheme();
  const { t: hookT } = useLanguage();
  const translate = t || hookT;

  const isSearchOnly = Boolean(searchQuery && !hasActiveFilters);

  return (
    <View style={styles.container}>
      {/* Visual Illustration Badge Container */}
      <View style={styles.illustrationWrapper}>
        <View
          style={[
            styles.outerCircle,
            {
              backgroundColor: hasActiveFilters
                ? `${theme.colors.primary}10`
                : `${theme.colors.subtleSurface || '#F1F5F9'}`,
              borderColor: hasActiveFilters
                ? `${theme.colors.primary}25`
                : `${theme.colors.border || '#E2E8F0'}`,
            },
          ]}
        >
          <View
            style={[
              styles.innerCircle,
              {
                backgroundColor: hasActiveFilters
                  ? `${theme.colors.primary}18`
                  : '#FFFFFF',
              },
            ]}
          >
            <MaterialDesignIcons
              name={
                icon ||
                (hasActiveFilters
                  ? 'filter-remove-outline'
                  : isSearchOnly
                    ? 'account-search-outline'
                    : 'account-group-outline')
              }
              size={30}
              color={hasActiveFilters ? theme.colors.primary : '#64748B'}
            />
          </View>
        </View>

        {/* Floating Mini Decorative Badge */}
        {hasActiveFilters && (
          <View style={[styles.floatingBadge, { backgroundColor: '#EF4444' }]}>
            <MaterialDesignIcons name="close" size={14} color="#FFFFFF" />
          </View>
        )}
      </View>

      {/* Title */}
      <Text style={[styles.title, { color: theme.colors.text || '#0F172A' }]}>
        {title ||
          (hasActiveFilters
            ? translate('noMatchingVoters')
            : isSearchOnly
              ? translate('noSearchResults')
              : translate('noVotersAvailable'))}
      </Text>

      {/* Description */}
      <Text style={[styles.description, { color: theme.colors.textSecondary || '#64748B' }]}>
        {description ||
          (hasActiveFilters
            ? translate('noMatchingVotersDesc')
            : isSearchOnly
              ? searchQuery
                ? `${translate('noSearchResultsDesc')} ("${searchQuery}")`
                : translate('noSearchResultsDesc')
              : translate('noVotersAvailableDesc'))}
      </Text>

      {/* Action Buttons Row */}
      <View style={styles.actionsContainer}>
        {hasActiveFilters ? (
          <>
            <TouchableOpacity
              style={[
                styles.primaryButton,
                { backgroundColor: theme.colors.primary },
              ]}
              onPress={onClearFilters}
              activeOpacity={0.8}
            >
              <MaterialDesignIcons name="filter-off-outline" size={listSize.icon} color="#FFFFFF" />
              <Text style={styles.primaryButtonText}>
                {translate('clearAllFilters')}
              </Text>
            </TouchableOpacity>

            {onOpenFilterModal && (
              <TouchableOpacity
                style={[
                  styles.secondaryButton,
                  {
                    borderColor: theme.colors.border || '#CBD5E1',
                    backgroundColor: theme.colors.surface || '#FFFFFF',
                  },
                ]}
                onPress={onOpenFilterModal}
                activeOpacity={0.7}
              >
                <MaterialDesignIcons
                  name="tune-vertical"
                  size={listSize.icon}
                  color={theme.colors.text || '#1E293B'}
                />
                <Text
                  style={[
                    styles.secondaryButtonText,
                    { color: theme.colors.text || '#1E293B' },
                  ]}
                >
                  {translate('adjustFilters')}
                </Text>
              </TouchableOpacity>
            )}
          </>
        ) : (
          <TouchableOpacity
            style={[
              styles.primaryButton,
              { backgroundColor: theme.colors.primary },
            ]}
            onPress={onRefresh || onClearFilters}
            activeOpacity={0.8}
          >
            <MaterialDesignIcons name="refresh" size={listSize.icon} color="#FFFFFF" />
            <Text style={styles.primaryButtonText}>
              {translate('refreshDirectory')}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

export default VoterListEmptyState;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingVertical: 48,
    alignItems: 'center',
    paddingHorizontal: 24,
    justifyContent: 'center',
  },
  illustrationWrapper: {
    position: 'relative',
    marginBottom: 20,
  },
  outerCircle: {
    width: 104,
    height: 104,
    borderRadius: 52,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  innerCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...listText.name,
    marginBottom: 8,
    textAlign: 'center',
  },
  description: {
    ...listText.body,
    maxWidth: 320,
    marginBottom: 24,
    textAlign: 'center',
  },
  actionsContainer: {
    gap: 12,
    flexWrap: 'wrap',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButton: {
    gap: 8,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    height: listSize.control,
    borderRadius: listSize.radius,
  },
  primaryButtonText: {
    ...listText.bodyStrong,
    color: '#FFFFFF',
  },
  secondaryButton: {
    gap: 8,
    borderWidth: 1,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    height: listSize.control,
    borderRadius: listSize.radius,
  },
  secondaryButtonText: listText.bodyStrong,
});
