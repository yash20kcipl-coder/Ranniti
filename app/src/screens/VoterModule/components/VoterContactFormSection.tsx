import React from 'react';
import { TranslationKeys } from '../../../languages/en';
import { AppTextInput } from '../../../components/AppTextInput';

interface VoterContactFormSectionProps {
  formData: any;
  errors: Record<string, string>;
  setFormData: React.Dispatch<React.SetStateAction<any>>;
  t: (key: TranslationKeys) => string;
  canEditField: (key: string) => boolean;
}

export const VoterContactFormSection: React.FC<VoterContactFormSectionProps> = ({
  formData,
  errors,
  setFormData,
  t,
  canEditField,
}) => (
  <>
    {canEditField('mobileNo') && (
      <AppTextInput
        label={t('mobileNumberLabel')}
        value={formData.mobileNo || ''}
        onChangeText={(text) => {
          setFormData((prev: any) => ({
            ...prev,
            mobileNo: text,
          }));
        }}
        keyboardType="phone-pad"
        maxLength={10}
        error={errors.mobileNo}
      />
    )}
    {canEditField('email') && (
      <AppTextInput
        label={t('emailAddress')}
        value={formData.email || ''}
        onChangeText={(text) => {
          setFormData((prev: any) => ({ ...prev, email: text }));
        }}
        keyboardType="email-address"
        autoCapitalize="none"
        error={errors.email}
      />
    )}
  </>
);
