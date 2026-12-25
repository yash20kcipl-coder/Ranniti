import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView as RNScrollView,
  TouchableOpacity,
} from 'react-native';
import { Skeleton } from '../../../components';
import { useLanguage } from '../../../languages';
import { darkColors } from '../../../constants/theme';
import { rfValue } from '../../../utils/responsive';
import { FontFamily } from '../../../utils/typography';
import { useAppTheme } from '../../../hooks/useAppTheme';
import { SafeImage } from '../../../components/SafeImage';
import { MaterialDesignIcons } from '../../../components/MaterialDesignIcons';
import {
  NextSurveyVoterItem,
  PendingFieldsSummary,
  SurveyFieldRule,
} from '../../../store/reducers/dashboard';
import { getMissingFieldLabel } from '../../../utils/surveyActivity';
import { SectionContainer } from './SectionContainer';

const MAX_PREVIEW_ROWS = 3;
const MAX_VISIBLE_CHIPS = 2;

interface SurveyQueueCardProps {
  pendingFields: PendingFieldsSummary | null;
  pendingLoading: boolean;
  voters: NextSurveyVoterItem[];
  votersLoading: boolean;
  rules?: Record<string, SurveyFieldRule>;
  onPressHeader: () => void;
  onPressVoter: (voter: NextSurveyVoterItem) => void;
}

export const SurveyQueueCard: React.FC<SurveyQueueCardProps> = ({
  pendingFields,
  pendingLoading,
  voters,
  votersLoading,
  rules,
  onPressHeader,
  onPressVoter,
}) => {
  const { t } = useLanguage();
  const { theme } = useAppTheme(() => ({}));
  const isDark = theme.colors.background === darkColors.background;

  const positiveBg = isDark ? 'rgba(16, 185, 129, 0.18)' : '#E3F6EA';
  const positiveText = isDark ? '#6EE7B7' : '#157A3C';
  const chipBg = isDark ? 'rgba(148, 163, 184, 0.12)' : '#F1F5F9';
  const fieldPillBg = isDark ? 'rgba(148, 163, 184, 0.08)' : '#F8FAFC';
  const countBadgeBg = isDark ? 'rgba(249, 115, 22, 0.18)' : '#FFF7ED';
  const countBadgeText = isDark ? '#FDBA74' : '#C2410C';

  const previewRows = voters.slice(0, MAX_PREVIEW_ROWS);
  const missingFields = pendingFields?.fields.filter((f) => f.missingCount > 0) || [];
  const isLoading = pendingLoading || votersLoading;

  // Hide cleanly when both sources failed or Super Admin disabled all queue fields
  if (
    !isLoading &&
    previewRows.length === 0 &&
    (!pendingFields || pendingFields.fields.length === 0)
  ) {
    return null;
  }

  return (
    <SectionContainer
      title={t('pendingUpdatesTitle')}
      accentColor="#EA580C"
      onPressHeader={onPressHeader}
      icon={<MaterialDesignIcons name="alert" size={14} color="#EA580C" />}
      rightElement={
        <View style={styles.headerRight}>
          {/* {pendingFields && pendingFields.pendingVotersCount > 0 && (
            <View style={[styles.totalPill, { backgroundColor: countBadgeBg }]}>
              <Text style={[styles.totalPillText, { color: countBadgeText }]}>
                {pendingFields.pendingVotersCount.toLocaleString()}
              </Text>
            </View>
          )} */}
          <Text style={[styles.viewAllText, { color: theme.colors.primary }]}>
            {t('viewAll')}
          </Text>
          <MaterialDesignIcons
            name="chevron-right"
            size={15}
            color={theme.colors.primary}
          />
        </View>
      }
      contentStyle={styles.cardBody}
    >
      {/* Top strip: horizontal scrollable pending-field counts */}
      {pendingLoading && !pendingFields ? (
        <View
          style={[
            styles.stripWrap,
            { borderBottomColor: theme.colors.border },
          ]}
        >
          <View style={styles.stripSkeletonRow}>
            <Skeleton width={92} height={26} borderRadius={999} />
            <Skeleton width={88} height={26} borderRadius={999} />
            <Skeleton width={76} height={26} borderRadius={999} />
          </View>
        </View>
      ) : missingFields.length > 0 ? (
        <RNScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.stripContent}
          style={[
            styles.stripWrap,
            { borderBottomColor: theme.colors.border },
          ]}
        >
          {missingFields.map((field) => (
            <TouchableOpacity
              key={field.key}
              activeOpacity={0.75}
              onPress={onPressHeader}
              style={[
                styles.fieldPill,
                {
                  backgroundColor: fieldPillBg,
                  borderColor: theme.colors.border,
                },
              ]}
            >
              <Text
                style={[styles.fieldPillLabel, { color: theme.colors.textSecondary }]}
                numberOfLines={1}
              >
                {getMissingFieldLabel(field.key, t, rules, field.label)}
              </Text>
              <Text style={[styles.fieldPillCount, { color: theme.colors.text }]}>
                {field.missingCount.toLocaleString()}
              </Text>
            </TouchableOpacity>
          ))}
        </RNScrollView>
      ) : null}

      {/* Bottom rows: Next 3 voters preview */}
      <View style={styles.listWrap}>
        {votersLoading && previewRows.length === 0 ? (
          <View style={styles.skeletonWrap}>
            <Skeleton width="100%" height={40} borderRadius={8} />
            <Skeleton width="100%" height={40} borderRadius={8} />
            <Skeleton width="100%" height={40} borderRadius={8} />
          </View>
        ) : previewRows.length === 0 ? (
          <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
            {t('allVotersUpdated')}
          </Text>
        ) : (
          previewRows.map((voter, index) => {
            const engName = [voter.engFirstName, voter.engMiddleName, voter.engSurname]
              .filter(Boolean)
              .join(' ');
            const nativeName = [voter.firstName, voter.middleName, voter.surname]
              .filter(Boolean)
              .join(' ');
            const displayName = engName || nativeName || voter.epicNo;
            const metaText = [
              voter.boothNumber ? `${t('booth')} #${voter.boothNumber}` : '',
              voter.serialNo ? `${t('serialShort')} #${voter.serialNo}` : '',
            ]
              .filter(Boolean)
              .join(' · ');
            const visibleMissing = voter.missingFields.slice(0, MAX_VISIBLE_CHIPS);
            const hiddenCount = Math.max(0, voter.missingFields.length - MAX_VISIBLE_CHIPS);
            const isLast = index === previewRows.length - 1;

            return (
              <TouchableOpacity
                key={voter.id}
                activeOpacity={0.7}
                accessibilityRole="button"
                onPress={() => onPressVoter(voter)}
                style={[
                  styles.row,
                  !isLast && {
                    borderBottomWidth: 0.5,
                    borderBottomColor: theme.colors.border,
                  },
                ]}
              >
                <SafeImage
                  uri={voter.avatar}
                  name={displayName}
                  placeholderType="avatar"
                  style={styles.avatar}
                  containerStyles={styles.avatar}
                />

                <View style={styles.rowMain}>
                  <View style={styles.topLine}>
                    <Text style={[styles.name, { color: theme.colors.text }]} numberOfLines={1}>
                      {displayName}
                    </Text>
                    {voter.potentialPoints > 0 && (
                      <View style={[styles.ptsBadge, { backgroundColor: positiveBg }]}>
                        <Text style={[styles.ptsBadgeText, { color: positiveText }]}>
                          +{voter.potentialPoints} {t('ptsSuffix')}
                        </Text>
                      </View>
                    )}
                  </View>

                  <View style={styles.bottomLine}>
                    {Boolean(metaText) && (
                      <Text
                        style={[styles.meta, { color: theme.colors.textSecondary }]}
                        numberOfLines={1}
                      >
                        {metaText}
                      </Text>
                    )}
                    <View style={styles.chipsRow}>
                      {visibleMissing.map((field) => (
                        <View key={field} style={[styles.chip, { backgroundColor: chipBg }]}>
                          <Text
                            numberOfLines={1}
                            style={[styles.chipText, { color: theme.colors.textSecondary }]}
                          >
                            {getMissingFieldLabel(field, t, rules)}
                          </Text>
                        </View>
                      ))}
                      {hiddenCount > 0 && (
                        <View style={[styles.chip, { backgroundColor: chipBg }]}>
                          <Text style={[styles.overflowText, { color: theme.colors.text }]}>
                            +{hiddenCount}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </View>
    </SectionContainer>
  );
};

const styles = StyleSheet.create({
  cardBody: {
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  totalPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  totalPillText: {
    fontFamily: FontFamily.bold,
    fontSize: rfValue(10),
    fontVariant: ['tabular-nums'],
  },
  viewAllText: {
    fontFamily: FontFamily.bold,
    fontSize: rfValue(11),
  },
  stripWrap: {
    borderBottomWidth: 0.5,
  },
  stripContent: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    gap: 6,
  },
  stripSkeletonRow: {
    flexDirection: 'row',
    paddingHorizontal: 14,
    paddingVertical: 9,
    gap: 6,
  },
  fieldPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 0.5,
  },
  fieldPillLabel: {
    fontFamily: FontFamily.medium,
    fontSize: rfValue(11),
  },
  fieldPillCount: {
    fontFamily: FontFamily.bold,
    fontSize: rfValue(11),
    fontVariant: ['tabular-nums'],
  },
  listWrap: {
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  skeletonWrap: {
    gap: 8,
    paddingVertical: 8,
  },
  emptyText: {
    fontFamily: FontFamily.medium,
    fontSize: rfValue(11.5),
    paddingVertical: 10,
  },
  row: {
    gap: 10,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 38,
    height: 38,
    marginTop: 2,
    borderRadius: 30,
  },
  rowMain: {
    flex: 1,
    minWidth: 0,
  },
  topLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  name: {
    fontFamily: FontFamily.bold,
    fontSize: rfValue(12),
    flex: 1,
  },
  ptsBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
    flexShrink: 0,
  },
  ptsBadgeText: {
    fontFamily: FontFamily.bold,
    fontSize: rfValue(9.5),
    fontVariant: ['tabular-nums'],
  },
  bottomLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minWidth: 0,
  },
  meta: {
    fontFamily: FontFamily.medium,
    fontSize: rfValue(10.5),
    fontVariant: ['tabular-nums'],
    flexShrink: 0,
  },
  chipsRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'nowrap',
    gap: 4,
    overflow: 'hidden',
  },
  chip: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
    flexShrink: 1,
  },
  chipText: {
    fontFamily: FontFamily.medium,
    fontSize: rfValue(9.5),
  },
  overflowText: {
    fontFamily: FontFamily.bold,
    fontSize: rfValue(9.5),
    fontVariant: ['tabular-nums'],
  },
});

export default SurveyQueueCard;
