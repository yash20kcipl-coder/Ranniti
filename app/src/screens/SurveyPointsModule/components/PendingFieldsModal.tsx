import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { AppModal } from '../../../components/AppModal';
import NoData from '../../../components/NoData';
import { darkColors } from '../../../constants/theme';
import { FontFamily } from '../../../utils/typography';
import { rfValue } from '../../../utils/responsive';
import { PendingFieldsSummary, SurveyFieldRule } from '../../../store/reducers/dashboard';
import { getMissingFieldLabel } from '../../../utils/surveyActivity';

interface PendingFieldsModalProps {
  visible: boolean;
  onClose: () => void;
  pendingFields?: PendingFieldsSummary | null;
  rules?: Record<string, SurveyFieldRule>;
  theme: any;
  t: (key: any) => string;
}

export const PendingFieldsModal: React.FC<PendingFieldsModalProps> = ({
  visible,
  onClose,
  pendingFields,
  rules,
  theme,
  t,
}) => {
  const isDark = theme.colors.background === darkColors.background;
  const pendingBg = isDark ? 'rgba(249, 115, 22, 0.16)' : '#FFF7ED';
  const pendingText = isDark ? '#FDBA74' : '#C2410C';
  const doneBg = isDark ? 'rgba(16, 185, 129, 0.18)' : '#E3F6EA';
  const doneText = isDark ? '#6EE7B7' : '#157A3C';
  const fields = pendingFields?.fields || [];
  const totalPending = pendingFields?.pendingVotersCount || 0;

  return (
    <AppModal
      visible={visible}
      onDismiss={onClose}
      position="bottom"
      icon="alert"
      title={t('pendingUpdatesTitle')}
      badge={totalPending > 0 ? totalPending.toLocaleString() : undefined}
    >
      {fields.length === 0 ? (
        <NoData text={t('allVotersUpdated')} icon="check-decagram" />
      ) : (
        <View style={styles.grid}>
          {fields.map((field) => {
            const isComplete = field.missingCount === 0;
            return (
              <View
                key={field.key}
                style={[
                  styles.chip,
                  {
                    backgroundColor: theme.colors.background,
                    borderColor: theme.colors.border,
                    opacity: isComplete ? 0.6 : 1,
                  },
                ]}
              >
                <Text
                  style={[styles.fieldName, { color: theme.colors.text }]}
                  numberOfLines={1}
                >
                  {getMissingFieldLabel(field.key, t, rules, field.label)}
                </Text>
                <View
                  style={[
                    styles.countPill,
                    { backgroundColor: isComplete ? doneBg : pendingBg },
                  ]}
                >
                  <Text
                    style={[
                      styles.fieldCount,
                      { color: isComplete ? doneText : pendingText },
                    ]}
                  >
                    {field.missingCount.toLocaleString()}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </AppModal>
  );
};

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
  },
  chip: {
    width: '48.5%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 0.5,
    gap: 6,
  },
  fieldName: {
    flex: 1,
    fontSize: rfValue(11.5),
    fontFamily: FontFamily.medium,
  },
  countPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
  },
  fieldCount: {
    fontSize: rfValue(11),
    fontFamily: FontFamily.bodyBold,
    fontVariant: ['tabular-nums'],
  },
});

export default PendingFieldsModal;
