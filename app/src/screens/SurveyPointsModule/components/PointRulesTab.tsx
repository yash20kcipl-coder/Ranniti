import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Phone, Vote, Users, MapPin, ShieldCheck, Sparkles, Lock } from 'lucide-react-native';
import { SurveyFieldRule } from '../../../store/reducers/dashboard';
import { listText } from '../../VoterModule/listTokens';

interface PointRulesTabProps {
  rules: Record<string, SurveyFieldRule>;
  theme: any;
  t: (key: any) => string;
}

const CATEGORY_ORDER = ['contact', 'political', 'demographic', 'status', 'address', 'identification', 'profile'];

const CATEGORY_CONFIG: Record<string, { label: string; color: string; bg: string; Icon: any }> = {
  contact: { label: 'Contact Information', color: '#059669', bg: 'rgba(5, 150, 105, 0.14)', Icon: Phone },
  political: { label: 'Political & Leaning', color: '#D97706', bg: 'rgba(217, 119, 6, 0.14)', Icon: Vote },
  demographic: { label: 'Demographics', color: '#4F46E5', bg: 'rgba(79, 70, 229, 0.14)', Icon: Users },
  status: { label: 'Voter Status', color: '#E11D48', bg: 'rgba(225, 29, 72, 0.14)', Icon: MapPin },
  address: { label: 'Address', color: '#0284C7', bg: 'rgba(2, 132, 199, 0.14)', Icon: MapPin },
  identification: { label: 'Identification', color: '#7C3AED', bg: 'rgba(124, 58, 237, 0.14)', Icon: ShieldCheck },
  profile: { label: 'Profile', color: '#0D9488', bg: 'rgba(13, 148, 136, 0.14)', Icon: Sparkles },
};

export const PointRulesTab: React.FC<PointRulesTabProps> = ({ rules, theme, t }) => {
  const grouped = Object.entries(rules || {}).reduce(
    (acc, [fieldKey, rule]) => {
      const cat = rule.category || 'profile';
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push({ fieldKey, rule });
      return acc;
    },
    {} as Record<string, Array<{ fieldKey: string; rule: SurveyFieldRule }>>
  );

  const orderedCategories = Object.entries(grouped).sort(([a], [b]) => {
    const idxA = CATEGORY_ORDER.indexOf(a);
    const idxB = CATEGORY_ORDER.indexOf(b);
    return (idxA === -1 ? 999 : idxA) - (idxB === -1 ? 999 : idxB);
  });

  return (
    <View>
      {orderedCategories.map(([category, items], catIdx) => {
        const cfg = CATEGORY_CONFIG[category] || CATEGORY_CONFIG.profile;
        const IconComp = cfg.Icon;
        return (
          <View
            key={category}
            style={[
              styles.group,
              catIdx > 0 && { borderTopWidth: 1, borderTopColor: theme.colors.border },
            ]}
          >
            <View style={styles.catHeader}>
              <View style={[styles.catIcon, { backgroundColor: cfg.bg }]}>
                <IconComp size={14} color={cfg.color} />
              </View>
              <Text style={[styles.catTitle, { color: theme.colors.textSecondary }]}>
                {cfg.label}
              </Text>
            </View>

            {items.map(({ fieldKey, rule }, idx) => (
              <View
                key={fieldKey}
                style={[
                  styles.ruleRow,
                  idx < items.length - 1 && {
                    borderBottomWidth: 0.5,
                    borderBottomColor: theme.colors.border,
                  },
                  !rule.enabled && styles.disabled,
                ]}
              >
                <View style={styles.ruleLeft}>
                  <Text style={[styles.ruleLabel, { color: theme.colors.text }]}>
                    {rule.label}
                  </Text>
                  {rule.requirePreviouslyEmpty && (
                    <View style={styles.blankBadge}>
                      <Lock size={10} color={theme.colors.textSecondary} />
                      <Text style={[styles.blankBadgeText, { color: theme.colors.textSecondary }]}>
                        {t('blankFieldsOnly')}
                      </Text>
                    </View>
                  )}
                </View>

                <View
                  style={[
                    styles.ptsPill,
                    {
                      backgroundColor: rule.enabled
                        ? `${theme.colors.primary}14`
                        : theme.colors.inputBackground,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.ptsText,
                      { color: rule.enabled ? theme.colors.primary : theme.colors.textSecondary },
                    ]}
                  >
                    {rule.enabled ? `+${rule.points} ${t('pointsPerUpdate')}` : t('disabledRule')}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  group: {
    paddingTop: 12,
  },
  catHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 6,
  },
  catIcon: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catTitle: {
    ...listText.captionStrong,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  ruleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    paddingHorizontal: 16,
    gap: 10,
  },
  disabled: {
    opacity: 0.45,
  },
  ruleLeft: {
    flex: 1,
    gap: 3,
  },
  ruleLabel: {
    ...listText.body,
  },
  blankBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  blankBadgeText: {
    ...listText.caption,
  },
  ptsPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  ptsText: {
    ...listText.captionStrong,
    fontVariant: ['tabular-nums'],
  },
});
