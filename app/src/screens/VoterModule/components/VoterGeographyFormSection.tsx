import React from 'react';
import { Theme } from '../../../constants/theme';
import { rfValue } from '../../../utils/responsive';
import { View, Text, StyleSheet, Switch } from 'react-native';
import { AppTextInput } from '../../../components/AppTextInput';
import { AppDropdown, DropdownOption } from '../../../components/AppDropdown';
import { FontFamily } from '../../../utils/typography';
import { getStatusOptions } from '../../../constants/dropdownOptions';
import { TranslationKeys } from '../../../languages/en';

interface VoterGeographyFormSectionProps {
  formData: any;
  errors: Record<string, string>;
  setFormData: React.Dispatch<React.SetStateAction<any>>;
  t: (key: TranslationKeys) => string;
  theme: Theme;
  stateOptions: DropdownOption[];
  districtOptions: DropdownOption[];
  pcOptions: DropdownOption[];
  acOptions: DropdownOption[];
  boothOptions: DropdownOption[];
  rawAcs?: any[];
  rawPcs?: any[];
  rawDistricts?: any[];
  rawBooths?: any[];
  canEditField: (key: string) => boolean;
}

export const VoterGeographyFormSection: React.FC<VoterGeographyFormSectionProps> = ({
  formData,
  errors,
  setFormData,
  t,
  theme,
  stateOptions,
  districtOptions,
  pcOptions,
  acOptions,
  boothOptions,
  rawAcs = [],
  rawPcs = [],
  rawDistricts = [],
  rawBooths = [],
  canEditField,
}) => {
  const update = (values: Record<string, any>) => setFormData((prev: any) => ({ ...prev, ...values }));

  return (
    <>
      {canEditField('epicNo') && (
        <AppTextInput
          error={errors.epicNo}
          value={formData.epicNo}
          autoCapitalize="characters"
          label={`${t('voterIdNo')} *`}
          onChangeText={(value) => update({ epicNo: value.toUpperCase() })}
        />
      )}

      {/* Cascading Electoral Dropdowns */}
      <View style={styles.row}>
        {canEditField('stateId') && (
          <View style={styles.flex1}>
            <AppDropdown
              placeholder=""
              label={t('state')}
              value={formData.stateId}
              options={stateOptions}
              searchable={true}
              onSelect={(val) => {
                setFormData((prev: any) => ({
                  ...prev,
                  stateId: val,
                  districtId: '',
                  pcId: '',
                  acId: '',
                  boothId: '',
                }));
              }}
            />
          </View>
        )}
        {canEditField('districtId') && (
          <View style={styles.flex1}>
            <AppDropdown
              placeholder=""
              label={t('district')}
              value={formData.districtId}
              options={districtOptions}
              searchable={true}
              onSelect={(val) => {
                const matchedDistrict = (rawDistricts || []).find((d: any) => String(d.id) === String(val));
                setFormData((prev: any) => ({
                  ...prev,
                  districtId: val,
                  stateId: matchedDistrict?.stateId ? String(matchedDistrict.stateId) : prev.stateId,
                  boothId: '',
                }));
              }}
            />
          </View>
        )}
      </View>

      <View style={styles.row}>
        {canEditField('pcId') && (
          <View style={styles.flex1}>
            <AppDropdown
              placeholder=""
              label={t('lokSabha')}
              value={formData.pcId}
              options={pcOptions}
              searchable={true}
              onSelect={(val) => {
                const matchedPc = (rawPcs || []).find((p: any) => String(p.id) === String(val));
                setFormData((prev: any) => ({
                  ...prev,
                  pcId: val,
                  stateId: matchedPc?.stateId ? String(matchedPc.stateId) : prev.stateId,
                  acId: '',
                  boothId: '',
                }));
              }}
            />
          </View>
        )}
        {canEditField('acId') && (
          <View style={styles.flex1}>
            <AppDropdown
              placeholder=""
              label={t('vidhanSabha')}
              value={formData.acId}
              options={acOptions}
              searchable={true}
              onSelect={(val) => {
                const matchedAc = (rawAcs || []).find((a: any) => String(a.id) === String(val));
                setFormData((prev: any) => ({
                  ...prev,
                  acId: val,
                  boothId: '',
                  stateId: matchedAc?.stateId ? String(matchedAc.stateId) : prev.stateId,
                  pcId: matchedAc?.pcId ? String(matchedAc.pcId) : prev.pcId,
                  districtId: matchedAc?.districtId ? String(matchedAc.districtId) : prev.districtId,
                }));
              }}
            />
          </View>
        )}
      </View>

      {canEditField('boothId') && (
        <>
          <AppDropdown
            placeholder=""
            label={`${t('booth')} *`}
            value={formData.boothId}
            options={boothOptions}
            searchable={true}
            onSelect={(val) => {
              const matchedBooth = (rawBooths || []).find((b: any) => String(b.id) === String(val));
              const matchedAc = matchedBooth?.acId
                ? (rawAcs || []).find((a: any) => String(a.id) === String(matchedBooth.acId))
                : null;
              setFormData((prev: any) => ({
                ...prev,
                boothId: val,
                acId: matchedBooth?.acId ? String(matchedBooth.acId) : prev.acId,
                pcId: matchedAc?.pcId ? String(matchedAc.pcId) : prev.pcId,
                districtId: matchedAc?.districtId ? String(matchedAc.districtId) : prev.districtId,
                stateId: matchedAc?.stateId ? String(matchedAc.stateId) : prev.stateId,
                familyInfluencerId: '',
                socialInfluencerId: '',
              }));
            }}
          />
          {Boolean(errors.boothId) && (
            <Text style={[styles.errorText, { color: theme.colors.error || '#EF4444' }]}>
              {errors.boothId}
            </Text>
          )}
        </>
      )}

      {/* Serial and section numbers */}
      <View style={styles.row}>
        {canEditField('serialNo') && (
          <View style={styles.flex1}>
            <AppTextInput
              label={t('voterSerialNo')}
              keyboardType="numeric"
              value={formData.serialNo ? String(formData.serialNo) : ''}
              onChangeText={(val) => setFormData((prev: any) => ({ ...prev, serialNo: val }))}
            />
          </View>
        )}
        {canEditField('sectionNo') && (
          <View style={styles.flex1}>
            <AppTextInput
              label={t('rollSectionNo')}
              keyboardType="numeric"
              value={formData.sectionNo ? String(formData.sectionNo) : ''}
              onChangeText={(val) => setFormData((prev: any) => ({ ...prev, sectionNo: val }))}
            />
          </View>
        )}
      </View>

      {canEditField('status') && (
        <AppDropdown
          placeholder=""
          searchable={false}
          label={t('status')}
          value={formData.status}
          options={getStatusOptions(t)}
          onSelect={(value) => update({ status: value })}
        />
      )}
      {formData.status === 'SHIFTED' && canEditField('migratedTo') && (
        <AppTextInput
          label={t('migratedTo')}
          value={formData.migratedTo}
          onChangeText={(value) => update({ migratedTo: value })}
        />
      )}

      {canEditField('isDead') && (
        <View style={styles.switchRow}>
          <Text style={[styles.switchLabel, { color: formData.isDead ? '#DC2626' : '#15803D' }]}>
            {formData.isDead ? t('deceased') : t('living')}
          </Text>
          <Switch
            value={!formData.isDead}
            accessibilityLabel={t('living')}
            onValueChange={(alive) => update({ isDead: !alive })}
            thumbColor={formData.isDead ? '#EF4444' : '#16A34A'}
            trackColor={{ false: '#FECACA', true: '#BBF7D0' }}
          />
        </View>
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
  switchRow: {
    gap: 12,
    minHeight: 48,
    marginBottom: 6,
    alignItems: 'center',
    flexDirection: 'row',
  },
  switchLabel: {
    flex: 1,
    fontSize: rfValue(14.5),
    fontFamily: FontFamily.bold,
  },
  errorText: {
    fontSize: rfValue(11),
    fontFamily: FontFamily.body,
    marginTop: -8,
    marginBottom: 6,
    paddingLeft: 4,
  },
});
