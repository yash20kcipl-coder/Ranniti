import React from 'react';
import { View, StyleSheet } from 'react-native';
import { AppTextInput } from '../../../components/AppTextInput';
import { DropdownOption } from '../../../components/AppDropdown';
import { AppAutocompleteInput, AutocompleteSuggestion } from '../../../components/AppAutocompleteInput';
import { TranslationKeys } from '../../../languages/en';

export interface VoterDemographicsFormSectionProps {
  formData: any;
  setFormData: React.Dispatch<React.SetStateAction<any>>;
  t: (key: TranslationKeys) => string;
  religionOptions: DropdownOption[];
  casteOptions: DropdownOption[];
  subcasteSuggestions?: (string | AutocompleteSuggestion)[];
  religionSuggestions?: string[];
  casteSuggestions?: string[];
  rawCastes?: any[];
  rawReligions?: any[];
  professionCategories?: any[];
  professions?: any[];
  onSearchProfessions?: (query: string) => Promise<any[]>;
  onSearchSubcastes?: (query: string) => Promise<any[]>;
  canEditField: (key: string) => boolean;
}

// An empty text never matches, or clearing a field would pick the first record without a name
const isSameName = (name: string | undefined, text: string): boolean => {
  const typed = text.trim().toLowerCase();
  return typed !== '' && (name || '').trim().toLowerCase() === typed;
};

export const VoterDemographicsFormSection: React.FC<VoterDemographicsFormSectionProps> = ({
  formData,
  setFormData,
  t,
  religionOptions,
  casteOptions,
  subcasteSuggestions = [],
  religionSuggestions = [],
  casteSuggestions = [],
  rawCastes = [],
  rawReligions = [],
  professionCategories = [],
  professions = [],
  onSearchProfessions,
  onSearchSubcastes,
  canEditField,
}) => {
  // Cascading caste options filtered by selected religionId if religion is set
  const filteredCasteOptions = React.useMemo(() => {
    if (!formData.religionId) return casteOptions;
    return casteOptions.filter(
      (c: any) => !c.religionId || String(c.religionId) === String(formData.religionId),
    );
  }, [casteOptions, formData.religionId]);

  // Resolve unique autocomplete suggestion lists matching web pattern
  const resolvedReligionSuggestions = React.useMemo(() => {
    if (religionSuggestions.length > 0) return religionSuggestions;
    return religionOptions.map((o) => o.label).filter(Boolean);
  }, [religionSuggestions, religionOptions]);

  const resolvedCasteSuggestions = React.useMemo(() => {
    if (casteSuggestions.length > 0) return casteSuggestions;
    return filteredCasteOptions.map((o) => o.label).filter(Boolean);
  }, [casteSuggestions, filteredCasteOptions]);

  const religionDisplayValue =
    formData.religionName ||
    religionOptions.find((r) => String(r.id) === String(formData.religionId))?.label ||
    '';

  const casteDisplayValue =
    formData.casteName ||
    casteOptions.find((c) => String(c.id) === String(formData.casteId))?.label ||
    '';

  const professionCategorySuggestions = React.useMemo(() => {
    return (professionCategories || []).map((c: any) => c.name).filter(Boolean);
  }, [professionCategories]);

  const specificProfessionSuggestions = React.useMemo(() => {
    if (formData.professionType) {
      const selectedCat = (professionCategories || []).find(
        (c: any) =>
          (c.name || '').trim().toLowerCase() === String(formData.professionType).trim().toLowerCase(),
      );
      if (selectedCat) {
        return (professions || [])
          .filter((p: any) => String(p.categoryId) === String(selectedCat.id))
          .map((p: any) => p.name)
          .filter(Boolean);
      }
    }
    return (professions || []).map((p: any) => p.name).filter(Boolean);
  }, [professions, professionCategories, formData.professionType]);

  const religionOf = (caste: any) =>
    caste?.religionId && rawReligions.find((r: any) => String(r.id) === String(caste.religionId));

  // A religion brings its own castes, so a caste of another religion is removed with its sub-caste
  const handleReligionChange = (text: string) => {
    const religionId = religionOptions.find((r) => isSameName(r.label, text))?.id ?? '';
    setFormData((prev: any) => {
      const caste = rawCastes.find((c: any) => String(c.id) === String(prev.casteId));
      const castesFit = !caste?.religionId || String(caste.religionId) === String(religionId);
      return {
        ...prev,
        religionId,
        religionName: text,
        ...(!castesFit && { casteId: '', casteName: '', subcasteName: '' }),
      };
    });
  };

  const handleCasteChange = (text: string) => {
    const matches = rawCastes.filter((c: any) => isSameName(c.name, text));
    const caste = matches.find((c: any) => !c.parentCasteId) || matches[0];
    const religion = religionOf(caste);
    setFormData((prev: any) => {
      const hadCaste = Boolean(prev.casteId || prev.casteName);
      const isSameCaste = caste ? String(caste.id) === String(prev.casteId) : isSameName(prev.casteName, text);
      const subcasteFits = rawCastes.some(
        (c: any) => caste && String(c.parentCasteId) === String(caste.id) && isSameName(c.name, prev.subcasteName || ''),
      );
      return {
        ...prev,
        casteId: caste ? String(caste.id) : '',
        casteName: caste?.name || text,
        ...(religion && { religionId: String(religion.id), religionName: religion.name }),
        ...(hadCaste && !isSameCaste && !subcasteFits && { subcasteName: '' }),
      };
    });
  };

  // Different castes can have a sub-caste with the same name, so a picked one is found by its id
  const handleSubcasteChange = (text: string, id?: string) => {
    const matches = rawCastes.filter((c: any) => c.parentCasteId && isSameName(c.name, text));
    setFormData((prev: any) => {
      const subcaste =
        matches.find((c: any) => id && String(c.id) === String(id)) ||
        matches.find((c: any) => String(c.parentCasteId) === String(prev.casteId)) ||
        matches[0];
      const caste = subcaste && rawCastes.find((c: any) => String(c.id) === String(subcaste.parentCasteId));
      const religion = religionOf(caste);
      return {
        ...prev,
        subcasteName: text,
        ...(caste && { casteId: String(caste.id), casteName: caste.name }),
        ...(religion && { religionId: String(religion.id), religionName: religion.name }),
      };
    });
  };

  const categoriesOf = (profession: string): string[] =>
    professions
      .filter((p: any) => isSameName(p.name, profession))
      .map((p: any) => professionCategories.find((c: any) => String(c.id) === String(p.categoryId))?.name)
      .filter(Boolean);

  // A profession of another type is removed
  const handleProfessionTypeChange = (text: string) => {
    setFormData((prev: any) => {
      const categories = categoriesOf(prev.profession || '');
      const professionFits =
        !text.trim() || categories.length === 0 || categories.some((name) => isSameName(name, text));
      return { ...prev, professionType: text, ...(!professionFits && { profession: '' }) };
    });
  };

  const handleProfessionChange = (text: string, category?: string) => {
    const categories = category ? [category] : categoriesOf(text);
    setFormData((prev: any) => {
      const typeFits =
        categories.length === 0 || categories.some((name) => isSameName(name, prev.professionType || ''));
      return { ...prev, profession: text, ...(!typeFits && { professionType: categories[0] }) };
    });
  };

  return (
    <>
      {canEditField('aadhaarNo') && (
        <AppTextInput
          label={t('aadhaarNo')}
          value={formData.aadhaarNo || ''}
          onChangeText={(text) => {
            setFormData((prev: any) => ({ ...prev, aadhaarNo: text }));
          }}
          keyboardType="numeric"
          maxLength={12}
        />
      )}

      {canEditField('panNo') && (
        <AppTextInput
          label={t('panNo')}
          value={formData.panNo || ''}
          onChangeText={(text) => {
            setFormData((prev: any) => ({ ...prev, panNo: text.toUpperCase() }));
          }}
          autoCapitalize="characters"
          maxLength={10}
        />
      )}

      {/* Socio-Cultural: Religion, Caste, Subcaste */}
      <View style={styles.row}>
        {canEditField('religionId') && (
          <View style={styles.flex1}>
            <AppAutocompleteInput
              label={t('religion')}
              value={religionDisplayValue}
              suggestions={resolvedReligionSuggestions}
              onChangeText={handleReligionChange}
            />
          </View>
        )}
        {canEditField('casteId') && (
          <View style={styles.flex1}>
            <AppAutocompleteInput
              label={t('caste')}
              value={casteDisplayValue}
              suggestions={resolvedCasteSuggestions}
              onChangeText={handleCasteChange}
            />
          </View>
        )}
      </View>

      {canEditField('subcasteName') && (
        <AppAutocompleteInput
          suggestions={subcasteSuggestions}
          value={formData.subcasteName || ''}
          label={t('subCaste')}
          onRemoteSearch={onSearchSubcastes}
          onChangeText={(text) => handleSubcasteChange(text)}
          onSelectSuggestion={(item) => typeof item !== 'string' && handleSubcasteChange(item.name, item.id)}
        />
      )}

      {canEditField('professionType') && (
        <AppAutocompleteInput
          label={t('professionType')}
          value={formData.professionType || ''}
          suggestions={professionCategorySuggestions}
          onChangeText={handleProfessionTypeChange}
        />
      )}
      {canEditField('profession') && (
        <AppAutocompleteInput
          value={formData.profession || ''}
          suggestions={specificProfessionSuggestions}
          label={t('profession')}
          onRemoteSearch={onSearchProfessions}
          onChangeText={(text) => handleProfessionChange(text)}
          onSelectSuggestion={(item) =>
            typeof item !== 'string' && handleProfessionChange(item.name, item.categoryName || item.category)
          }
        />
      )}
    </>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  flex1: {
    flex: 1,
  },
});
