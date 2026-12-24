import React from 'react';
import { View, StyleSheet } from 'react-native';
import { AppDropdown } from '../../../components/AppDropdown';
import { AppTextInput } from '../../../components/AppTextInput';
import { getRelationOptions } from '../../../constants/dropdownOptions';
import { TranslationKeys } from '../../../languages/en';

interface VoterFamilyFormSectionProps {
  formData: any;
  setFormData: React.Dispatch<React.SetStateAction<any>>;
  t: (key: TranslationKeys) => string;
  canEditField: (key: string) => boolean;
}

export const VoterFamilyFormSection: React.FC<VoterFamilyFormSectionProps> = ({
  formData,
  setFormData,
  t,
  canEditField,
}) => (
  <View style={styles.row}>
    {canEditField('guardianName') && (
      <View style={styles.flex1}>
        <AppTextInput
          label={t('relativeName')}
          value={formData.guardianName || formData.relativeName || ''}
          onChangeText={(text) => {
            setFormData((prev: any) => ({
              ...prev,
              guardianName: text,
              relativeName: text,
            }));
          }}
        />
      </View>
    )}
    {canEditField('relation') && (
      <View style={styles.flex1}>
        <AppDropdown
          placeholder=""
          searchable={false}
          label={t('relationType')}
          value={formData.relation || ''}
          options={getRelationOptions(t)}
          onSelect={(val) => {
            setFormData((prev: any) => ({ ...prev, relation: val }));
          }}
        />
      </View>
    )}
  </View>
);

const styles = StyleSheet.create({
  row: {
    gap: 12,
    flexDirection: 'row',
  },
  flex1: {
    flex: 1,
  },
});
