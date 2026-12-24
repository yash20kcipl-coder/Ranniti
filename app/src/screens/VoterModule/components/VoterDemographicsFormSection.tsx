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
    formData.religion ||
    formData.religionName ||
    religionOptions.find((r) => String(r.id) === String(formData.religionId))?.label ||
    '';

  const casteDisplayValue =
    formData.caste ||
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
              onChangeText={(text) => {
                const matched = religionOptions.find(
                  (r) => r.label.toLowerCase() === text.toLowerCase().trim(),
                );
                setFormData((prev: any) => ({
                  ...prev,
                  religionId: matched ? matched.id : '',
                  religionName: text,
                  casteId: prev.casteId ? '' : prev.casteId,
                  casteName: prev.casteId ? '' : prev.casteName,
                }));
              }}
              onSelectSuggestion={(item) => {
                const name = typeof item === 'string' ? item : item.name;
                const matched = religionOptions.find(
                  (r) => r.label.toLowerCase() === name.toLowerCase().trim(),
                );
                setFormData((prev: any) => ({
                  ...prev,
                  religionId: matched ? matched.id : '',
                  religionName: name,
                  casteId: prev.casteId ? '' : prev.casteId,
                  casteName: prev.casteId ? '' : prev.casteName,
                }));
              }}
            />
          </View>
        )}
        {canEditField('casteId') && (
          <View style={styles.flex1}>
            <AppAutocompleteInput
              label={t('caste')}
              value={casteDisplayValue}
              suggestions={resolvedCasteSuggestions}
              onChangeText={(text) => {
                const matchedCaste = (rawCastes || []).find(
                  (c: any) =>
                    (c.name || '').toLowerCase().trim() === text.toLowerCase().trim() ||
                    (c.casteName || '').toLowerCase().trim() === text.toLowerCase().trim(),
                );
                setFormData((prev: any) => {
                  const updated = {
                    ...prev,
                    casteId: matchedCaste ? String(matchedCaste.id) : '',
                    casteName: text,
                  };
                  if (matchedCaste?.religionId) {
                    const rel = (rawReligions || []).find(
                      (r: any) => String(r.id) === String(matchedCaste.religionId),
                    );
                    if (rel) {
                      updated.religionId = String(rel.id);
                      updated.religionName = rel.name || rel.religionName;
                    }
                  }
                  return updated;
                });
              }}
              onSelectSuggestion={(item) => {
                const name = typeof item === 'string' ? item : item.name;
                const matchedCaste = (rawCastes || []).find(
                  (c: any) =>
                    String(c.id) === String((item as any)?.id) ||
                    (c.name || '').toLowerCase().trim() === name.toLowerCase().trim() ||
                    (c.casteName || '').toLowerCase().trim() === name.toLowerCase().trim(),
                );
                setFormData((prev: any) => {
                  const updated = {
                    ...prev,
                    casteId: matchedCaste ? String(matchedCaste.id) : '',
                    casteName: matchedCaste?.name || name,
                  };
                  if (matchedCaste?.religionId) {
                    const rel = (rawReligions || []).find(
                      (r: any) => String(r.id) === String(matchedCaste.religionId),
                    );
                    if (rel) {
                      updated.religionId = String(rel.id);
                      updated.religionName = rel.name || rel.religionName;
                    }
                  }
                  return updated;
                });
              }}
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
          onChangeText={(text) => {
            const matchingSub = (rawCastes || []).find(
              (c: any) =>
                c.parentCasteId &&
                ((c.name || '').toLowerCase().trim() === text.toLowerCase().trim() ||
                  (c.casteName || '').toLowerCase().trim() === text.toLowerCase().trim()),
            );
            setFormData((prev: any) => {
              const updated = { ...prev, subcasteName: text };
              if (matchingSub?.parentCasteId) {
                const parentC = (rawCastes || []).find(
                  (c: any) => String(c.id) === String(matchingSub.parentCasteId),
                );
                if (parentC) {
                  updated.casteId = String(parentC.id);
                  updated.casteName = parentC.name || parentC.casteName;
                  if (parentC.religionId) {
                    const rel = (rawReligions || []).find(
                      (r: any) => String(r.id) === String(parentC.religionId),
                    );
                    if (rel) {
                      updated.religionId = String(rel.id);
                      updated.religionName = rel.name || rel.religionName;
                    }
                  }
                }
              }
              return updated;
            });
          }}
          onSelectSuggestion={(item) => {
            const text = typeof item === 'string' ? item : item.name;
            const matchingSub = (rawCastes || []).find(
              (c: any) =>
                c.parentCasteId &&
                ((c.name || '').toLowerCase().trim() === text.toLowerCase().trim() ||
                  (c.casteName || '').toLowerCase().trim() === text.toLowerCase().trim() ||
                  String(c.id) === String((item as any)?.id)),
            );
            setFormData((prev: any) => {
              const updated = { ...prev, subcasteName: text };
              if (matchingSub?.parentCasteId) {
                const parentC = (rawCastes || []).find(
                  (c: any) => String(c.id) === String(matchingSub.parentCasteId),
                );
                if (parentC) {
                  updated.casteId = String(parentC.id);
                  updated.casteName = parentC.name || parentC.casteName;
                  if (parentC.religionId) {
                    const rel = (rawReligions || []).find(
                      (r: any) => String(r.id) === String(parentC.religionId),
                    );
                    if (rel) {
                      updated.religionId = String(rel.id);
                      updated.religionName = rel.name || rel.religionName;
                    }
                  }
                }
              }
              return updated;
            });
          }}
        />
      )}

      {canEditField('professionType') && (
        <AppAutocompleteInput
          label={t('professionType')}
          value={formData.professionType || ''}
          suggestions={professionCategorySuggestions}
          onChangeText={(text) => {
            setFormData((prev: any) => ({ ...prev, professionType: text }));
          }}
          onSelectSuggestion={(item) => {
            const name = typeof item === 'string' ? item : item.name;
            setFormData((prev: any) => ({ ...prev, professionType: name }));
          }}
        />
      )}
      {canEditField('profession') && (
        <AppAutocompleteInput
          value={formData.profession || ''}
          suggestions={specificProfessionSuggestions}
          label={t('profession')}
          onRemoteSearch={onSearchProfessions}
          onChangeText={(text) => {
            const matchedProf = (professions || []).find(
              (p: any) => (p.name || '').trim().toLowerCase() === text.trim().toLowerCase(),
            );
            setFormData((prev: any) => {
              const updated = { ...prev, profession: text };
              if (matchedProf && matchedProf.categoryId && !prev.professionType) {
                const matchedCat = (professionCategories || []).find(
                  (c: any) => String(c.id) === String(matchedProf.categoryId),
                );
                if (matchedCat) {
                  updated.professionType = matchedCat.name;
                }
              }
              return updated;
            });
          }}
          onSelectSuggestion={(item) => {
            const text = typeof item === 'string' ? item : item.name || '';
            const catName =
              typeof item === 'object' && item !== null ? item.sublabel || item.category : undefined;
            const matchedProf = (professions || []).find(
              (p: any) => (p.name || '').trim().toLowerCase() === text.trim().toLowerCase(),
            );
            setFormData((prev: any) => {
              const updated = { ...prev, profession: text };
              if (catName && !prev.professionType) {
                updated.professionType = catName;
              } else if (matchedProf && matchedProf.categoryId && !prev.professionType) {
                const matchedCat = (professionCategories || []).find(
                  (c: any) => String(c.id) === String(matchedProf.categoryId),
                );
                if (matchedCat) {
                  updated.professionType = matchedCat.name;
                }
              }
              return updated;
            });
          }}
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
