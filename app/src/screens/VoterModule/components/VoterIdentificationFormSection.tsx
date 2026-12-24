import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Theme } from '../../../constants/theme';
import { rfValue } from '../../../utils/responsive';
import { FontFamily } from '../../../utils/typography';
import { TranslationKeys } from '../../../languages/en';
import { AppDropdown } from '../../../components/AppDropdown';
import { AppTextInput } from '../../../components/AppTextInput';
import { DateSelectionModal } from '../../../components/DateSelectionModal';
import {
  FORM_BLOOD_GROUP_OPTIONS,
  getGenderOptions,
} from '../../../constants/dropdownOptions';

interface VoterIdentificationFormSectionProps {
  formData: any;
  errors: Record<string, string>;
  setFormData: React.Dispatch<React.SetStateAction<any>>;
  t: (key: TranslationKeys) => string;
  theme: Theme;
  canEditField: (key: string) => boolean;
  calculateAge: (dob?: string | null) => number | null;
}

export const VoterIdentificationFormSection: React.FC<VoterIdentificationFormSectionProps> = ({
  formData,
  errors,
  setFormData,
  t,
  theme,
  canEditField,
  calculateAge,
}) => {
  const [showDatePicker, setShowDatePicker] = useState(false);

  const update = (values: Record<string, any>) => setFormData((prev: any) => ({ ...prev, ...values }));

  const renderInput = (key: string, label: string) =>
    canEditField(key) && (
      <View style={styles.flex1}>
        <AppTextInput
          label={label}
          value={formData[key]}
          error={errors[key]}
          onChangeText={(value) => update({ [key]: value })}
        />
      </View>
    );

  return (
    <>
      <View style={styles.row}>
        {renderInput('engFirstName', `${t('firstNameEng')} *`)}
        {renderInput('engMiddleName', t('middleNameEng'))}
      </View>
      {renderInput('engSurname', t('surnameEng'))}

      <View style={styles.row}>
        {renderInput('firstName', t('firstNameReg'))}
        {renderInput('middleName', t('middleNameReg'))}
      </View>
      {renderInput('surname', t('surnameReg'))}

      {canEditField('gender') && (
        <View style={styles.genderBlock}>
          <Text style={[styles.label, styles.genderLabel, { color: theme.colors.text }]}>{t('gender')}</Text>
          <View style={styles.row}>
            {getGenderOptions(t).map((option) => {
              const isSelected = formData.gender === option.id;
              return (
                <TouchableOpacity
                  key={option.id}
                  activeOpacity={0.8}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: isSelected }}
                  style={[
                    styles.genderPill,
                    {
                      backgroundColor: isSelected ? theme.colors.primary : theme.colors.surface,
                      borderColor: isSelected ? theme.colors.primary : theme.colors.border,
                    },
                  ]}
                  onPress={() => update({ gender: option.id })}
                >
                  <Text style={[styles.genderText, { color: isSelected ? '#FFFFFF' : theme.colors.text }]}>
                    {option.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}

      {canEditField('dob') && (
        <TouchableOpacity activeOpacity={0.8} onPress={() => setShowDatePicker(true)}>
          <View pointerEvents="none">
            <AppTextInput
              icon="calendar"
              value={formData.dob}
              label={formData.age ? `${t('dob')} (${formData.age} ${t('years')})` : t('dob')}
            />
          </View>
        </TouchableOpacity>
      )}

      {canEditField('bloodGroup') && (
        <AppDropdown
          placeholder=""
          searchable={false}
          label={t('bloodGroup')}
          value={formData.bloodGroup}
          options={FORM_BLOOD_GROUP_OPTIONS}
          onSelect={(value) => update({ bloodGroup: value })}
        />
      )}

      <DateSelectionModal
        dayType="full"
        endDate={formData.dob}
        startDate={formData.dob}
        visible={showDatePicker}
        onSelectDates={(dob) => update({ dob, age: String(calculateAge(dob) ?? '') })}
        onClose={() => setShowDatePicker(false)}
      />
    </>
  );
};

const styles = StyleSheet.create({
  flex1: {
    flex: 1,
  },
  row: {
    gap: 10,
    flexDirection: 'row',
  },
  label: {
    fontSize: rfValue(14.5),
    fontFamily: FontFamily.bold,
  },
  genderBlock: {
    marginBottom: 14,
  },
  genderLabel: {
    marginBottom: 6,
  },
  genderPill: {
    flex: 1,
    minHeight: 46,
    borderWidth: 1,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  genderText: {
    fontSize: rfValue(14),
    fontFamily: FontFamily.bodyBold,
  },
});
