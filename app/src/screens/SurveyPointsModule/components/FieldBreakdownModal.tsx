import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { AppModal } from '../../../components/AppModal';
import NoData from '../../../components/NoData';
import { FontFamily } from '../../../utils/typography';
import { rfValue } from '../../../utils/responsive';

const FIELD_LABELS: Record<string, string> = {
  mobile_no: 'Mobile Number',
  email: 'Email Address',
  party_id: 'Party Leaning',
  is_family_influencer: 'Family Influencer',
  is_social_influencer: 'Social Influencer',
  caste_id: 'Caste',
  subcaste_name: 'Sub-Caste',
  religion_id: 'Religion',
  profession: 'Profession',
  dob: 'Date of Birth',
  status: 'Voter Status',
  is_dead: 'Deceased Flag',
  full_address: 'Full Address',
  blood_group: 'Blood Group',
  aadhaar_no: 'Aadhaar No',
  pan_no: 'PAN No',
};

interface FieldBreakdownModalProps {
  visible: boolean;
  onClose: () => void;
  fieldEntries: Array<[string, number]>;
  totalUpdates: number;
  theme: any;
  t: (key: any) => string;
}

export const FieldBreakdownModal: React.FC<FieldBreakdownModalProps> = ({
  visible,
  onClose,
  fieldEntries,
  totalUpdates,
  theme,
  t,
}) => {
  return (
    <AppModal
      visible={visible}
      onDismiss={onClose}
      position="bottom"
      icon="award"
      title={t('fieldBreakdown')}
      badge={totalUpdates > 0 ? totalUpdates.toLocaleString() : undefined}
    >
      {fieldEntries.length === 0 ? (
        <NoData text={t('noSurveyUpdatesYet')} icon="format-list-bulleted" />
      ) : (
        <View style={styles.fieldChipGrid}>
          {fieldEntries.map(([fieldKey, count]) => {
            const label = FIELD_LABELS[fieldKey] || fieldKey.replace(/_/g, ' ');
            return (
              <View
                key={fieldKey}
                style={[
                  styles.fieldChip,
                  {
                    backgroundColor: theme.colors.background,
                    borderColor: theme.colors.border,
                  },
                ]}
              >
                <Text
                  style={[styles.fieldName, { color: theme.colors.text }]}
                  numberOfLines={1}
                >
                  {label}
                </Text>
                <View
                  style={[
                    styles.countPill,
                    { backgroundColor: `${theme.colors.primary}14` },
                  ]}
                >
                  <Text style={[styles.fieldCount, { color: theme.colors.primary }]}>
                    {Number(count || 0).toLocaleString()}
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
  fieldChipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
  },
  fieldChip: {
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
    textTransform: 'capitalize',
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

export default FieldBreakdownModal;
