import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import NoData from '../../../components/NoData';
import { darkColors } from '../../../constants/theme';
import { SafeImage } from '../../../components/SafeImage';
import { TeamSurveyScoreRow } from '../../../store/reducers/dashboard';
import { listSize, listText } from '../../VoterModule/listTokens';

interface TeamPointsTabProps {
  teamScores: TeamSurveyScoreRow[];
  onSelectMember: (memberId: string) => void;
  theme: any;
  t: (key: any) => string;
}

const ROLE_LABELS: Record<string, string> = {
  pc_leader: 'PC Leader',
  ac_leader: 'Leader',
  sub_leader: 'Sub-Leader',
  supporter: 'Volunteer',
};

export const TeamPointsTab: React.FC<TeamPointsTabProps> = ({
  teamScores,
  onSelectMember,
  theme,
  t,
}) => {
  const isDark = theme.colors.background === darkColors.background;

  if (!teamScores || teamScores.length === 0) {
    return (
      <NoData
        text={t('noTeamSurveyData')}
        icon="account-group-outline"
      />
    );
  }

  return (
    <View style={{ backgroundColor: theme.colors.surface }}>
      {teamScores.map((member, idx) => {
        const isLast = idx === teamScores.length - 1;
        const rankBg =
          member.rank === 1
            ? (isDark ? 'rgba(217, 119, 6, 0.25)' : '#FEF3C7')
            : member.rank === 2
              ? (isDark ? '#334155' : '#E2E8F0')
              : member.rank === 3
                ? (isDark ? 'rgba(194, 65, 12, 0.25)' : '#FFEDD5')
                : theme.colors.inputBackground;
        const rankText =
          member.rank === 1
            ? (isDark ? '#FCD34D' : '#B45309')
            : member.rank === 2
              ? (isDark ? '#E2E8F0' : '#334155')
              : member.rank === 3
                ? (isDark ? '#FDBA74' : '#C2410C')
                : theme.colors.textSecondary;

        return (
          <TouchableOpacity
            key={member.volunteerId}
            activeOpacity={0.7}
            onPress={() => onSelectMember(member.volunteerId)}
            style={[
              styles.row,
              !isLast && {
                borderBottomWidth: 0.5,
                borderBottomColor: theme.colors.border,
              },
            ]}
          >
            <View style={[styles.rankBadge, { backgroundColor: rankBg }]}>
              <Text style={[styles.rankText, { color: rankText }]}>#{member.rank}</Text>
            </View>

            <SafeImage
              uri={member.avatar}
              name={member.name}
              placeholderType="avatar"
              style={styles.avatar}
              containerStyles={styles.avatar}
            />

            <View style={styles.infoCol}>
              <Text style={[styles.name, { color: theme.colors.text }]} numberOfLines={1}>
                {member.name}
              </Text>
              <Text style={[styles.roleText, { color: theme.colors.primary }]} numberOfLines={1}>
                {ROLE_LABELS[member.role] || member.role}
              </Text>
              <Text style={[styles.meta, { color: theme.colors.textSecondary }]} numberOfLines={1}>
                {member.votersSurveyed} {t('votersSurveyed')} · {member.fieldsUpdated} {t('updatesCount')}
              </Text>
            </View>

            <View style={styles.rightCol}>
              <Text style={[styles.scoreText, { color: theme.colors.primary }]}>
                {member.totalScore.toLocaleString()} {t('ptsSuffix')}
              </Text>
              <ChevronRight {...({ size: listSize.icon, color: theme.colors.textSecondary } as any)} />
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  rankBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankText: {
    ...listText.captionStrong,
    fontVariant: ['tabular-nums'],
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  infoCol: {
    flex: 1,
    gap: 1,
  },
  name: {
    ...listText.name,
  },
  roleText: {
    ...listText.captionStrong,
  },
  meta: {
    ...listText.caption,
    fontVariant: ['tabular-nums'],
  },
  rightCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  scoreText: {
    ...listText.bodyStrong,
    fontVariant: ['tabular-nums'],
  },
});
