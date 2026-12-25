import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView as RNScrollView,
  TouchableOpacity,
} from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import NoData from '../../../components/NoData';
import { darkColors } from '../../../constants/theme';
import { Skeleton } from '../../../components/Skeleton';
import { SafeImage } from '../../../components/SafeImage';
import {
  NextSurveyVoterItem,
  PendingFieldsSummary,
  SurveyFieldRule,
} from '../../../store/reducers/dashboard';
import { getMissingFieldLabel } from '../../../utils/surveyActivity';
import { listSize, listText } from '../../VoterModule/listTokens';
import { rfValue } from '../../../utils/responsive';
import { PendingFieldsModal } from './PendingFieldsModal';

const MAX_VISIBLE_MISSING = 2;

interface NextVotersSectionProps {
  voters: NextSurveyVoterItem[];
  rules?: Record<string, SurveyFieldRule>;
  loading: boolean;
  pendingFields?: PendingFieldsSummary | null;
  pendingLoading?: boolean;
  onPressVoter: (voter: NextSurveyVoterItem) => void;
  onSkipVoter: (voterId: string) => void;
  theme: any;
  t: (key: any) => string;
}

export const NextVotersSection: React.FC<NextVotersSectionProps> = ({
  voters,
  rules,
  loading,
  pendingFields,
  pendingLoading,
  onPressVoter,
  onSkipVoter,
  theme,
  t,
}) => {
  const [pendingModalVisible, setPendingModalVisible] = useState(false);
  const isDark = theme.colors.background === darkColors.background;
  const positiveBg = isDark ? 'rgba(16, 185, 129, 0.18)' : '#E3F6EA';
  const positiveText = isDark ? '#6EE7B7' : '#157A3C';
  const chipBg = isDark ? 'rgba(148, 163, 184, 0.14)' : '#F1F5F9';
  const fieldPillBg = isDark ? 'rgba(148, 163, 184, 0.08)' : '#F8FAFC';
  const skipBg = isDark ? 'rgba(249, 115, 22, 0.16)' : '#FFF7ED';
  const skipBorder = isDark ? 'rgba(253, 186, 116, 0.3)' : '#FED7AA';
  const skipText = isDark ? '#FDBA74' : '#C2410C';
  const missingFields = pendingFields?.fields.filter((f) => f.missingCount > 0) || [];

  return (
    <View style={{ backgroundColor: theme.colors.surface }}>
      {/* Pending fields summary strip */}
      {pendingLoading && !pendingFields ? (
        <View style={[styles.pendingWrap, { borderBottomColor: theme.colors.border }]}>
          <View style={styles.pendingHeader}>
            <Skeleton width={110} height={11} borderRadius={4} />
            <Skeleton width={48} height={11} borderRadius={4} />
          </View>
          <View style={styles.stripRow}>
            <Skeleton width={92} height={26} borderRadius={999} />
            <Skeleton width={88} height={26} borderRadius={999} />
            <Skeleton width={76} height={26} borderRadius={999} />
          </View>
        </View>
      ) : missingFields.length > 0 ? (
        <View style={[styles.pendingWrap, { borderBottomColor: theme.colors.border }]}>
          <View style={styles.pendingHeader}>
            <View style={styles.pendingTitleGroup}>
              <Text style={[styles.pendingLabel, { color: theme.colors.textSecondary }]}>
                {t('pendingUpdatesTitle')}
              </Text>
              {pendingFields && pendingFields.pendingVotersCount > 0 && (
                <View style={[styles.pendingTotalBadge, { backgroundColor: skipBg, borderColor: skipBorder }]}>
                  <Text style={[styles.pendingTotalText, { color: skipText }]}>
                    {pendingFields.pendingVotersCount.toLocaleString()}
                  </Text>
                </View>
              )}
            </View>
            <TouchableOpacity
              hitSlop={6}
              activeOpacity={0.7}
              onPress={() => setPendingModalVisible(true)}
              accessibilityRole="button"
              style={styles.viewAllBtn}
            >
              <Text style={[styles.viewAllText, { color: theme.colors.primary }]}>
                {t('viewAll')}
              </Text>
              <ChevronRight {...({ size: 14, color: theme.colors.primary } as any)} />
            </TouchableOpacity>
          </View>
          <RNScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.stripContent}
          >
            {missingFields.map((field) => (
              <View
                key={field.key}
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
              </View>
            ))}
          </RNScrollView>
        </View>
      ) : null}

      {loading && voters.length === 0 ? (
        <View>
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <View
              key={idx}
              style={[
                styles.row,
                { borderBottomWidth: 0.5, borderBottomColor: theme.colors.border },
              ]}
            >
              <Skeleton width={38} height={38} borderRadius={19} />
              <View style={styles.skeletonCol}>
                <View style={styles.topLine}>
                  <Skeleton width="52%" height={15} borderRadius={4} />
                  <Skeleton width={52} height={20} borderRadius={999} />
                </View>
                <Skeleton width="36%" height={11} borderRadius={4} />
                <Skeleton width="58%" height={11} borderRadius={4} />
                <View style={styles.bottomLine}>
                  <Skeleton width={110} height={20} borderRadius={6} />
                  <Skeleton width={46} height={22} borderRadius={6} />
                </View>
              </View>
            </View>
          ))}
        </View>
      ) : voters.length === 0 ? (
        <NoData
          text={t('allVotersUpdated')}
          icon="check-decagram"
        />
      ) : (
        voters.map((voter, idx) => {
          const engName = [voter.engFirstName, voter.engMiddleName, voter.engSurname]
            .filter(Boolean)
            .join(' ');
          const nativeName = [voter.firstName, voter.middleName, voter.surname]
            .filter(Boolean)
            .join(' ');
          const displayName = engName || nativeName || voter.epicNo;
          const nativeSub = nativeName && engName && nativeName !== engName ? nativeName : '';
          const serialParts = [
            voter.boothNumber ? `${t('booth')} #${voter.boothNumber}` : '',
            voter.serialNo ? `${t('serialShort')} #${voter.serialNo}` : '',
            voter.epicNo || '',
          ].filter(Boolean);
          const visibleMissing = voter.missingFields.slice(0, MAX_VISIBLE_MISSING);
          const hiddenCount = Math.max(0, voter.missingFields.length - MAX_VISIBLE_MISSING);
          const isLast = idx === voters.length - 1;

          return (
            <TouchableOpacity
              key={voter.id}
              activeOpacity={0.7}
              onPress={() => onPressVoter(voter)}
              accessibilityRole="button"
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
                style={styles.avatar}
                placeholderType="avatar"
                containerStyles={styles.avatar}
              />

              <View style={styles.infoCol}>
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

                {Boolean(nativeSub) && (
                  <Text
                    style={[styles.nativeName, { color: theme.colors.textSecondary }]}
                    numberOfLines={1}
                  >
                    {nativeSub}
                  </Text>
                )}

                {serialParts.length > 0 && (
                  <Text
                    style={[styles.meta, { color: theme.colors.textSecondary }]}
                    numberOfLines={1}
                  >
                    {serialParts.join(' · ')}
                  </Text>
                )}

                <View style={styles.bottomLine}>
                  <View style={styles.chipsRow}>
                    {visibleMissing.map((field) => (
                      <View
                        key={field}
                        style={[
                          styles.missingChip,
                          { backgroundColor: chipBg },
                        ]}
                      >
                        <Text
                          numberOfLines={1}
                          style={[styles.missingChipText, { color: theme.colors.textSecondary }]}
                        >
                          {getMissingFieldLabel(field, t, rules)}
                        </Text>
                      </View>
                    ))}
                    {hiddenCount > 0 && (
                      <View style={[styles.missingChip, { backgroundColor: chipBg }]}>
                        <Text
                          numberOfLines={1}
                          style={[styles.overflowChipText, { color: theme.colors.text }]}
                        >
                          +{hiddenCount}
                        </Text>
                      </View>
                    )}
                  </View>

                  <View style={styles.actions}>
                    <TouchableOpacity
                      hitSlop={8}
                      activeOpacity={0.7}
                      onPress={() => onSkipVoter(voter.id)}
                      accessibilityRole="button"
                      accessibilityLabel={t('skipVoter')}
                      style={[
                        styles.skipBtn,
                        {
                          backgroundColor: skipBg,
                          borderColor: skipBorder,
                        },
                      ]}
                    >
                      <Text style={[styles.skipText, { color: skipText }]}>
                        {t('skipVoter')}
                      </Text>
                    </TouchableOpacity>
                    <ChevronRight {...({ size: listSize.icon, color: theme.colors.textSecondary } as any)} />
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          );
        })
      )}

      <PendingFieldsModal
        visible={pendingModalVisible}
        onClose={() => setPendingModalVisible(false)}
        pendingFields={pendingFields}
        rules={rules}
        theme={theme}
        t={t}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  avatar: {
    width: 48,
    height: 48,
    marginTop: 1,
    borderRadius: 30,
  },
  infoCol: {
    flex: 1,
  },
  skeletonCol: {
    flex: 1,
    gap: 6,
  },
  topLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  name: {
    ...listText.name,
    flex: 1,
  },
  ptsBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    flexShrink: 0,
  },
  ptsBadgeText: {
    ...listText.captionStrong,
    fontVariant: ['tabular-nums'],
    fontSize: rfValue(10),
  },
  nativeName: {
    ...listText.caption,
    fontSize: rfValue(11.5),
  },
  meta: {
    ...listText.caption,
    fontSize: rfValue(11),
    fontVariant: ['tabular-nums'],
  },
  bottomLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 6,
  },
  chipsRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'nowrap',
    gap: 5,
    overflow: 'hidden',
  },
  missingChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    flexShrink: 1,
  },
  missingChipText: {
    ...listText.caption,
    fontSize: rfValue(10.5),
  },
  overflowChipText: {
    ...listText.captionStrong,
    fontSize: rfValue(10.5),
    fontVariant: ['tabular-nums'],
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 0,
  },
  skipBtn: {
    borderRadius: 20,
    borderWidth: 0.5,
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
  skipText: {
    ...listText.captionStrong,
    fontSize: rfValue(10),
  },
  pendingWrap: {
    borderBottomWidth: 0.5,
    paddingTop: 12,
    paddingBottom: 10,
    gap: 8,
  },
  pendingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  pendingTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  viewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 1,
  },
  viewAllText: {
    ...listText.captionStrong,
    fontSize: rfValue(11),
  },
  pendingLabel: {
    ...listText.captionStrong,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  pendingTotalBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 0.5,
  },
  pendingTotalText: {
    ...listText.captionStrong,
    fontSize: rfValue(10),
    fontVariant: ['tabular-nums'],
  },
  stripRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 6,
  },
  stripContent: {
    paddingHorizontal: 16,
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
    ...listText.caption,
    fontSize: rfValue(11),
  },
  fieldPillCount: {
    ...listText.captionStrong,
    fontSize: rfValue(11),
    fontVariant: ['tabular-nums'],
  },
});

export default NextVotersSection;
