import {
  View,
  Text,
  StyleSheet,
  FlatList,
} from 'react-native';
import { useDispatch } from 'react-redux';
import { useLanguage } from '../../../languages';
import { Modal } from '../../../components/Modal';
import { Theme } from '../../../constants/theme';
import { SafeImage } from '../../../components/SafeImage';
import { TranslationKeys } from '../../../languages/en';
import { Skeleton } from '../../../components/Skeleton';
import { useAppTheme } from '../../../hooks/useAppTheme';
import { listSize } from '../listTokens';
import { detailText } from '../detailTokens';
import React, { memo, useEffect, useState, useCallback } from 'react';
import { fetchVoterFamilyAction } from '../../../store/actions/voters';
import { MaterialDesignIcons } from '../../../components/MaterialDesignIcons';

interface FamilyMember {
  id: string;
  name?: string;
  engName?: string;
  age?: number;
  gender?: string;
  epicNo?: string;
  mobileNo?: string;
  avatar?: string;
  relation?: string;
  guardianName?: string;
  isFamilyInfluencer?: boolean;
}

interface VoterFamilyModalProps {
  visible: boolean;
  voterId: string;
  voterName?: string;
  onClose: () => void;
}

const GENDER_LABELS: Record<string, TranslationKeys> = {
  male: 'voterMale',
  female: 'voterFemale',
  M: 'voterMale',
  F: 'voterFemale',
};

interface MemberRowProps {
  item: FamilyMember;
  isLast: boolean;
  theme: Theme;
  t: (key: TranslationKeys) => string;
}

const FamilyMemberRow = memo<MemberRowProps>(({
  item,
  isLast,
  theme,
  t,
}) => {
  const engName = item.engName || '';
  const nativeName = item.name || '';
  const displayName = engName || nativeName || '—';
  const hasNativeSub = Boolean(nativeName && engName && nativeName !== engName);
  const genderKey = GENDER_LABELS[item.gender || ''];
  const isHead = Boolean(item.isFamilyInfluencer);
  const metaParts = [
    isHead ? t('familyHead') : t('familyMember'),
    genderKey ? t(genderKey) : '',
    item.age ? `${item.age} ${t('familyYearsOld')}` : '',
  ].filter(Boolean);

  return (
    <View
      style={[
        styles.memberRow,
        {
          backgroundColor: isHead ? theme.colors.vegBackground : theme.colors.surface,
          borderBottomWidth: isLast ? 0 : 1,
          borderBottomColor: theme.colors.border,
        },
      ]}
    >
      <SafeImage
        uri={item.avatar}
        name={displayName}
        placeholderType="avatar"
        style={styles.avatar}
        containerStyles={styles.avatar}
      />

      <View style={styles.memberInfo}>
        <View style={styles.memberNameRow}>
          <Text style={[styles.memberName, { color: theme.colors.text }]} numberOfLines={1}>
            {displayName}
          </Text>
          {isHead && (
            <View style={[styles.headBadge, { backgroundColor: theme.colors.primary + '1F' }]}>
              <MaterialDesignIcons name="star" size={10} color={theme.colors.primary} />
            </View>
          )}
        </View>

        {hasNativeSub && (
          <Text style={[styles.memberMeta, { color: theme.colors.textSecondary }]} numberOfLines={1}>
            {nativeName}
          </Text>
        )}

        <Text style={[styles.memberMeta, { color: theme.colors.textSecondary }]} numberOfLines={1}>
          {metaParts.join(' · ')}
        </Text>

        {Boolean(item.epicNo) && (
          <Text style={[styles.memberMeta, { color: theme.colors.textSecondary }]} numberOfLines={1}>
            {t('familyEpic')}: {item.epicNo}
          </Text>
        )}
      </View>
    </View>
  );
});

const MemberSkeleton: React.FC<{ theme: Theme; isLast: boolean }> = ({ theme, isLast }) => (
  <View
    style={[
      styles.memberRow,
      {
        borderBottomWidth: isLast ? 0 : 1,
        borderBottomColor: theme.colors.border,
      },
    ]}
  >
    <Skeleton
      width={listSize.avatar}
      height={listSize.avatar}
      borderRadius={listSize.avatar / 2}
    />
    <View style={styles.skeletonCol}>
      <Skeleton width="58%" height={14} borderRadius={4} />
      <Skeleton width="44%" height={12} borderRadius={4} />
      <Skeleton width="34%" height={12} borderRadius={4} />
    </View>
  </View>
);

export const VoterFamilyModal: React.FC<VoterFamilyModalProps> = ({
  visible,
  voterId,
  onClose,
}) => {
  const { t } = useLanguage();
  const { theme } = useAppTheme();
  const dispatch = useDispatch<any>();

  const [loading, setLoading] = useState(false);
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [houseNo, setHouseNo] = useState<string | null>(null);
  const [votedCount, setVotedCount] = useState(0);

  const fetchFamily = useCallback(async () => {
    if (!voterId) return;
    setLoading(true);
    setMembers([]);
    const data = await dispatch(fetchVoterFamilyAction(voterId));
    if (data) {
      setMembers(data.members || []);
      setHouseNo(data.houseNo || null);
      setVotedCount(data.votedMembers ?? 0);
    }
    setLoading(false);
  }, [dispatch, voterId]);

  useEffect(() => {
    if (visible) {
      fetchFamily();
    }
  }, [visible, fetchFamily]);

  const showStats = !loading && members.length > 0;
  const showVoted = votedCount > 0;
  const keyExtractor = useCallback((item: FamilyMember) => item.id, []);

  const renderMember = useCallback(
    ({ item, index }: { item: FamilyMember; index: number }) => (
      <FamilyMemberRow
        item={item}
        isLast={index === members.length - 1}
        theme={theme}
        t={t}
      />
    ),
    [members.length, theme, t]
  );

  return (
    <Modal visible={visible} position="bottom" onDismiss={onClose}>
      <View style={styles.sheetHandleWrap}>
        <View style={[styles.sheetHandle, { backgroundColor: theme.colors.border }]} />
      </View>

      {showStats && (
        <View style={[styles.statsStrip, { borderBottomColor: theme.colors.border }]}>
          {Boolean(houseNo) && (
            <View style={[styles.statCell, { borderRightColor: theme.colors.border, borderRightWidth: 1 }]}>
              <Text style={[styles.statValue, { color: theme.colors.text }]} numberOfLines={1}>
                {houseNo}
              </Text>
              <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]} numberOfLines={1}>
                {t('familyHouseNo')}
              </Text>
            </View>
          )}
          <View
            style={[
              styles.statCell,
              showVoted && { borderRightColor: theme.colors.border, borderRightWidth: 1 },
            ]}
          >
            <Text style={[styles.statValue, { color: theme.colors.text }]}>
              {members.length}
            </Text>
            <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]} numberOfLines={1}>
              {t('familyTotalMembers')}
            </Text>
          </View>
          {showVoted && (
            <View style={styles.statCell}>
              <Text style={[styles.statValue, { color: theme.colors.primary }]}>
                {votedCount}
              </Text>
              <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]} numberOfLines={1}>
                {t('familyVotedCount')}
              </Text>
            </View>
          )}
        </View>
      )}

      {loading ? (
        <View style={styles.listContent}>
          {[0, 1, 2].map((i) => (
            <MemberSkeleton key={i} theme={theme} isLast={i === 2} />
          ))}
        </View>
      ) : members.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
            {t('familyNoData')}
          </Text>
        </View>
      ) : (
        <FlatList
          data={members}
          keyExtractor={keyExtractor}
          renderItem={renderMember}
          removeClippedSubviews={false}
          showsVerticalScrollIndicator={false}
          style={styles.flatList}
          contentContainerStyle={styles.listContent}
        />
      )}
    </Modal>
  );
};

const styles = StyleSheet.create({
  sheetHandleWrap: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 6,
  },
  sheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  statsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 8,
    gap: 2,
  },
  statValue: {
    ...detailText.name,
    fontVariant: ['tabular-nums'],
  },
  statLabel: {
    ...detailText.caption,
  },
  flatList: {
    flexGrow: 0,
  },
  listContent: {
    paddingBottom: 12,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  avatar: {
    width: listSize.avatar,
    height: listSize.avatar,
    borderRadius: listSize.avatar / 2,
  },
  memberInfo: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  memberNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  memberName: {
    ...detailText.name,
    flexShrink: 1,
  },
  headBadge: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberMeta: {
    ...detailText.caption,
  },
  skeletonCol: {
    flex: 1,
    gap: 5,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 36,
    paddingHorizontal: 24,
  },
  emptyText: {
    ...detailText.body,
    textAlign: 'center',
  },
});
