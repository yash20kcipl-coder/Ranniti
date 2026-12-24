import React from 'react';
import { Theme } from '../../../constants/theme';
import { rfValue } from '../../../utils/responsive';
import { FontFamily } from '../../../utils/typography';
import { View, Text, StyleSheet, Switch } from 'react-native';
import { TranslationKeys } from '../../../languages/en';
import { AppTextInput } from '../../../components/AppTextInput';
import { AppAutocompleteInput, AutocompleteSuggestion } from '../../../components/AppAutocompleteInput';

interface VoterAddressFormSectionProps {
  formData: any;
  setFormData: React.Dispatch<React.SetStateAction<any>>;
  t: (key: TranslationKeys) => string;
  theme: Theme;
  sameAddress: boolean;
  setSameAddress: (same: boolean) => void;
  talukaSuggestions: (string | AutocompleteSuggestion)[];
  villageSuggestions: (string | AutocompleteSuggestion)[];
  onSearchVillages: (query: string) => Promise<any[]>;
  onSearchTalukas: (query: string) => Promise<any[]>;
  onSelectVillage: (village: any) => void;
  onSelectTaluka: (taluka: any) => void;
  rawVillages: any[];
  rawTalukas: any[];
  canEditField: (key: string) => boolean;
}

export const VoterAddressFormSection: React.FC<VoterAddressFormSectionProps> = ({
  formData,
  setFormData,
  t,
  theme,
  sameAddress,
  setSameAddress,
  talukaSuggestions,
  villageSuggestions,
  onSearchVillages,
  onSearchTalukas,
  onSelectVillage,
  onSelectTaluka,
  rawVillages,
  rawTalukas,
  canEditField,
}) => {
  const handleSameAddressChange = (enabled: boolean) => {
    setSameAddress(enabled);
    if (enabled) {
      setFormData((prev: any) => ({ ...prev, voterAddress: prev.fullAddress }));
    }
  };

  const handleFullAddressChange = (text: string) => {
    setFormData((prev: any) => {
      const updated = { ...prev, fullAddress: text };
      if (sameAddress) {
        updated.voterAddress = text;
      }
      return updated;
    });
  };

  return (
    <>
      <View style={styles.row}>
        {canEditField('houseNo') && (
          <View style={styles.flex1}>
            <AppTextInput
              label={t('houseNo')}
              value={formData.houseNo}
              onChangeText={(val) => setFormData((prev: any) => ({ ...prev, houseNo: val }))}
            />
          </View>
        )}
        {canEditField('taluka') && (
          <View style={styles.flex1}>
            <AppAutocompleteInput
              label={t('taluka')}
              value={formData.taluka || ''}
              suggestions={talukaSuggestions}
              onChangeText={(val) => {
                setFormData((prev: any) => ({ ...prev, taluka: val }));
                const matchingT = (rawTalukas || []).find(
                  (t: any) => (t.name || '').toLowerCase().trim() === val.toLowerCase().trim(),
                );
                if (matchingT && onSelectTaluka) {
                  onSelectTaluka(matchingT);
                }
              }}
              onRemoteSearch={onSearchTalukas}
              onSelectSuggestion={(item) => {
                if (onSelectTaluka) {
                  onSelectTaluka(item);
                }
              }}
            />
          </View>
        )}
      </View>

      {canEditField('village') && (
        <AppAutocompleteInput
          label={t('village')}
          value={formData.village || ''}
          suggestions={villageSuggestions}
          onChangeText={(val) => {
            setFormData((prev: any) => ({ ...prev, village: val }));
            const matchingV = (rawVillages || []).find(
              (v: any) => (v.name || '').toLowerCase().trim() === val.toLowerCase().trim(),
            );
            if (matchingV && onSelectVillage) {
              onSelectVillage(matchingV);
            }
          }}
          onRemoteSearch={onSearchVillages}
          onSelectSuggestion={(item) => {
            if (onSelectVillage) {
              onSelectVillage(item);
            }
          }}
        />
      )}

      {canEditField('fullAddress') && (
        <AppTextInput
          multiline={true}
          numberOfLines={3}
          label={t('currentAddress')}
          value={formData.fullAddress}
          onChangeText={handleFullAddressChange}
        />
      )}

      {canEditField('voterAddress') && (
        <>
          <View style={styles.sameAddressRow}>
            <Text style={[styles.sameAddressLabel, { color: theme.colors.text }]}>
              {t('sameAsCurrentAddress')}
            </Text>
            <Switch
              value={sameAddress}
              onValueChange={handleSameAddressChange}
              thumbColor={sameAddress ? theme.colors.primary : '#F1F5F9'}
              trackColor={{ false: '#E2E8F0', true: theme.colors.primary + '55' }}
            />
          </View>

          {!sameAddress && (
            <AppTextInput
              label={t('permanentAddress')}
              value={formData.voterAddress}
              multiline={true}
              numberOfLines={2}
              onChangeText={(val) => setFormData((prev: any) => ({ ...prev, voterAddress: val }))}
            />
          )}
        </>
      )}
    </>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  flex1: {
    flex: 1,
  },
  sameAddressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    paddingHorizontal: 2,
  },
  sameAddressLabel: {
    fontFamily: FontFamily.bold,
    fontSize: rfValue(13.5),
  },
});
