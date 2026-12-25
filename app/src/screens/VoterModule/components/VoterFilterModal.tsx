import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import React, { useMemo, useState } from 'react';
import { Theme, darkColors } from '../../../constants/theme';
import { RootState } from '../../../store/store';
import { rfValue } from '../../../utils/responsive';
import { FontFamily } from '../../../utils/typography';
import { useSelector, useDispatch } from 'react-redux';
import { AppModal } from '../../../components/AppModal';
import { useAppTheme } from '../../../hooks/useAppTheme';
import { SafeImage } from '../../../components/SafeImage';
import { BoothSelectModal } from '../../../components/BoothSelectModal';
import { PartySelectModal } from '../../../components/PartySelectModal';
import { fetchMasterBoothsAction } from '../../../store/actions/master';
import { AppDropdown, DropdownOption } from '../../../components/AppDropdown';
import { MaterialDesignIcons } from '../../../components/MaterialDesignIcons';
import {
  getAgeGroupOptions,
  getVoterTypeOptions,
  getVoterTagOptions,
} from '../../../constants/dropdownOptions';

export interface VoterFilterParams {
  acId?: string;
  search?: string;
  gender?: string;
  isDead?: string;
  boothNo?: string;
  ageGroup?: string;
  voterType?: string;
  politicalView?: string;
  influencerRole?: string;
  tags?: string;
  supportingParty?: string;
}

interface VoterFilterModalProps {
  visible: boolean;
  onDismiss: () => void;
  t: (key: any) => string;
  onResetFilters: () => void;
  filters: VoterFilterParams;
  onApplyFilters: (newFilters: VoterFilterParams) => void;
}

export const VoterFilterModal: React.FC<VoterFilterModalProps> = ({
  visible,
  onDismiss,
  filters,
  onApplyFilters,
  onResetFilters,
  t,
}) => {
  const dispatch = useDispatch<any>();
  const { theme, styles } = useAppTheme(getStyles);

  const genderOptions = useMemo(
    () => [
      { id: 'all', label: t('all') || 'All' },
      { id: 'Male', label: t('male') || 'Male' },
      { id: 'Female', label: t('female') || 'Female' },
      { id: 'Other', label: t('other') || 'Other' },
    ],
    [t]
  );

  const ageGroupOptions = useMemo(() => getAgeGroupOptions(t), [t]);
  const voterTypeOptions = useMemo(() => getVoterTypeOptions(t, true), [t]);
  const tagOptions = useMemo(() => getVoterTagOptions(t, true), [t]);

  const influencerOptions = useMemo(
    () => [
      { id: '', label: t('allVoters') || 'All' },
      { id: 'family', label: t('familyHeads') || 'Family Heads' },
      { id: 'social', label: t('socialLeaders') || 'Social Leaders' },
      { id: 'any', label: t('anyInfluencer') || 'Any Influencer' },
    ],
    [t]
  );

  const livingOptions = useMemo(
    () => [
      { id: '', label: t('all') || 'All' },
      { id: 'false', label: t('livingOnly') || 'Living' },
      { id: 'true', label: t('deceasedOnly') || 'Deceased' },
    ],
    [t]
  );

  const auth = useSelector((state: RootState) => state.auth);
  const master = useSelector((state: RootState) => state.master);
  const userRole = auth.role || auth.user?.role || 'pc_leader';
  const user = auth.user;
  const { acs, booths, parties, boothsLoading } = master;

  const [selectedGender, setSelectedGender] = useState(filters.gender || 'all');
  const [selectedParty, setSelectedParty] = useState(filters.supportingParty || 'All');
  const [selectedAgeGroup, setSelectedAgeGroup] = useState(filters.ageGroup || '');
  const [selectedVoterType, setSelectedVoterType] = useState(filters.voterType || '');
  const [selectedIsDead, setSelectedIsDead] = useState(filters.isDead || '');
  const [selectedInfluencerRole, setSelectedInfluencerRole] = useState(filters.influencerRole || '');
  const [selectedTags, setSelectedTags] = useState(filters.tags || '');
  const [selectedBooth, setSelectedBooth] = useState(filters.boothNo || 'All');
  const [selectedAc, setSelectedAc] = useState(filters.acId || '');

  const [acDropdownOpen, setAcDropdownOpen] = useState(false);
  const [boothPickerOpen, setBoothPickerOpen] = useState(false);
  const [partyPickerOpen, setPartyPickerOpen] = useState(false);

  React.useEffect(() => {
    if (visible) {
      setSelectedGender(filters.gender || 'all');
      setSelectedParty(filters.supportingParty || 'All');
      setSelectedAgeGroup(filters.ageGroup || '');
      setSelectedVoterType(filters.voterType || '');
      setSelectedIsDead(filters.isDead || '');
      setSelectedInfluencerRole(filters.influencerRole || '');
      setSelectedTags(filters.tags || '');
      setSelectedBooth(filters.boothNo || 'All');
      setSelectedAc(filters.acId || '');
      setAcDropdownOpen(false);
    }
  }, [visible, filters]);

  const handleSelectAc = (acId: string) => {
    setSelectedAc(acId);
    setSelectedBooth('All');
    setAcDropdownOpen(false);
    dispatch(fetchMasterBoothsAction(acId || undefined));
  };

  const activeCount = [
    selectedGender !== 'all',
    selectedParty !== 'All',
    Boolean(selectedAgeGroup),
    Boolean(selectedVoterType),
    Boolean(selectedIsDead),
    Boolean(selectedInfluencerRole),
    Boolean(selectedTags),
    selectedBooth !== 'All',
    Boolean(selectedAc),
  ].filter(Boolean).length;

  const handleApply = () => {
    onApplyFilters({
      gender: selectedGender,
      supportingParty: selectedParty,
      ageGroup: selectedAgeGroup,
      voterType: selectedVoterType,
      isDead: selectedIsDead,
      influencerRole: selectedInfluencerRole,
      tags: selectedTags,
      boothNo: selectedBooth,
      acId: selectedAc,
    });
    onDismiss();
  };

  const handleReset = () => {
    onResetFilters();
    onDismiss();
  };

  const showAcPicker = userRole === 'pc_leader' && acs.length > 1;
  const showBoothPicker = userRole === 'pc_leader' || userRole === 'ac_leader';

  const acOptions: DropdownOption[] = useMemo(
    () => [
      { id: '', label: t('allAcsInPc') },
      ...acs.map((a) => ({
        id: a.id,
        label: `${a.name}${a.acNumber ? ` (#${a.acNumber})` : ''}`,
      })),
    ],
    [acs, t]
  );

  const selectedBoothObj = useMemo(
    () => (selectedBooth !== 'All' ? booths.find((b) => b.id === selectedBooth) || null : null),
    [booths, selectedBooth]
  );

  const selectedPartyObj = useMemo(
    () =>
      selectedParty !== 'All'
        ? parties.find((p) => p.id === selectedParty || p.name === selectedParty) || null
        : null,
    [parties, selectedParty]
  );

  const lockedScopeLabel =
    userRole === 'ac_leader'
      ? t('assignedAc') || 'Assigned AC'
      : userRole === 'sub_leader'
        ? t('assignedWard') || 'Assigned Ward'
        : userRole === 'supporter'
          ? t('assignedBooth') || 'Assigned Booth'
          : '';

  const lockedScopeValue =
    userRole === 'ac_leader'
      ? user?.assignedAc
      : userRole === 'sub_leader'
        ? user?.assignedArea
        : userRole === 'supporter'
          ? user?.assignedBooth
          : '';

  const visibleInfluencerOptions =
    userRole === 'supporter'
      ? influencerOptions.filter((c) => c.id === '' || c.id === 'family')
      : influencerOptions;

  const renderSectionHeader = (label: string, hasValue: boolean, onClear: () => void) => (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionLabel}>{label}</Text>
      {hasValue && (
        <TouchableOpacity onPress={onClear} hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
          <Text style={styles.clearText}>{t('clear') || 'Clear'}</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <>
      <AppModal
        visible={visible}
        onDismiss={onDismiss}
        position="right"
        title={`${t('filters') || 'Filter Voters'}${activeCount > 0 ? ` (${activeCount})` : ''}`}
        icon="filter-variant"
        primaryAction={{
          label: t('apply') || 'Apply',
          onPress: handleApply,
        }}
        secondaryAction={{
          label: t('reset') || 'Reset',
          onPress: handleReset,
        }}
      >
        <View style={styles.body}>
          {/* Scope & Pickers */}
          <View style={styles.section}>
            {Boolean(lockedScopeValue) && (
                <View style={styles.scopePill}>
                  <MaterialDesignIcons
                    name="lock-outline"
                    size={14}
                    color={theme.colors.textSecondary}
                  />
                  <Text style={styles.scopeText} numberOfLines={1}>
                    {lockedScopeLabel}:{' '}
                    <Text style={styles.scopeValue}>{lockedScopeValue}</Text>
                  </Text>
                </View>
              )}

              {showAcPicker && (
                <AppDropdown
                  label={t('selectAc') || 'AC'}
                  icon="map-marker-outline"
                  value={selectedAc}
                  options={acOptions}
                  onSelect={handleSelectAc}
                  isOpen={acDropdownOpen}
                  onToggle={setAcDropdownOpen}
                  searchable
                  searchPlaceholder={t('search')}
                  clearable
                  onClear={() => handleSelectAc('')}
                />
              )}

              {showBoothPicker && (
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => {
                    setAcDropdownOpen(false);
                    setBoothPickerOpen(true);
                  }}
                  style={[
                    styles.selectRow,
                    Boolean(selectedBoothObj) && styles.selectRowActive,
                  ]}
                >
                  <MaterialDesignIcons
                    name="building"
                    size={16}
                    color={selectedBoothObj ? theme.colors.primary : theme.colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.selectValue,
                      !selectedBoothObj && styles.selectPlaceholder,
                      Boolean(selectedBoothObj) && styles.selectValueActive,
                    ]}
                    numberOfLines={1}
                  >
                    {selectedBoothObj
                      ? `#${selectedBoothObj.boothNumber} · ${selectedBoothObj.name}`
                      : t('allPollingBooths') || 'All Booths'}
                  </Text>
                  {selectedBoothObj ? (
                    <TouchableOpacity
                      onPress={() => setSelectedBooth('All')}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <MaterialDesignIcons
                        name="close-circle"
                        size={16}
                        color={theme.colors.primary}
                      />
                    </TouchableOpacity>
                  ) : (
                    <MaterialDesignIcons
                      name="chevron-right"
                      size={16}
                      color={theme.colors.textSecondary}
                    />
                  )}
                </TouchableOpacity>
              )}

              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => {
                  setAcDropdownOpen(false);
                  setPartyPickerOpen(true);
                }}
                style={[
                  styles.selectRow,
                  Boolean(selectedPartyObj) && styles.selectRowActive,
                ]}
              >
                {selectedPartyObj?.symbolLogo ? (
                  <SafeImage
                    uri={selectedPartyObj.symbolLogo}
                    name={selectedPartyObj.name}
                    resizeMode="contain"
                    style={styles.partyLogo}
                    containerStyles={styles.partyLogo}
                  />
                ) : (
                  <MaterialDesignIcons
                    name="flag"
                    size={16}
                    color={selectedPartyObj ? theme.colors.primary : theme.colors.textSecondary}
                  />
                )}
                <Text
                  style={[
                    styles.selectValue,
                    !selectedPartyObj && styles.selectPlaceholder,
                    Boolean(selectedPartyObj) && styles.selectValueActive,
                  ]}
                  numberOfLines={1}
                >
                  {selectedPartyObj
                    ? selectedPartyObj.abbreviation || selectedPartyObj.name
                    : t('allPoliticalParties') || 'All Parties'}
                </Text>
                {selectedPartyObj ? (
                  <TouchableOpacity
                    onPress={() => setSelectedParty('All')}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <MaterialDesignIcons
                      name="close-circle"
                      size={16}
                      color={theme.colors.primary}
                    />
                  </TouchableOpacity>
                ) : (
                  <MaterialDesignIcons
                    name="chevron-right"
                    size={16}
                    color={theme.colors.textSecondary}
                  />
                )}
              </TouchableOpacity>
          </View>

          {/* Gender */}
          <View style={styles.section}>
            {renderSectionHeader(
              t('gender') || 'Gender',
              selectedGender !== 'all',
              () => setSelectedGender('all')
            )}
            <View style={styles.chipWrap}>
              {genderOptions.map((opt) => {
                const active = selectedGender === opt.id;
                return (
                  <TouchableOpacity
                    key={opt.id}
                    activeOpacity={0.75}
                    onPress={() => setSelectedGender(opt.id)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Age Group */}
          <View style={styles.section}>
            {renderSectionHeader(
              t('ageGroupYears') || 'Age Group',
              Boolean(selectedAgeGroup),
              () => setSelectedAgeGroup('')
            )}
            <View style={styles.chipWrap}>
              {ageGroupOptions.map((opt) => {
                const active = selectedAgeGroup === opt.id;
                return (
                  <TouchableOpacity
                    key={opt.id || 'all-age'}
                    activeOpacity={0.75}
                    onPress={() => setSelectedAgeGroup(opt.id)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Voter Category */}
          <View style={styles.section}>
            {renderSectionHeader(
              t('voterCategoryInclination') || 'Voter Category',
              Boolean(selectedVoterType),
              () => setSelectedVoterType('')
            )}
            <View style={styles.chipWrap}>
              {voterTypeOptions.map((opt) => {
                const active = selectedVoterType === opt.id;
                return (
                  <TouchableOpacity
                    key={opt.id || 'all-type'}
                    activeOpacity={0.75}
                    onPress={() => setSelectedVoterType(active ? '' : opt.id)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Living / Deceased */}
          {userRole !== 'supporter' && (
            <View style={styles.section}>
              {renderSectionHeader(
                t('livingDeceasedStatus') || 'Status',
                Boolean(selectedIsDead),
                () => setSelectedIsDead('')
              )}
              <View style={styles.chipWrap}>
                {livingOptions.map((opt) => {
                  const active = selectedIsDead === opt.id;
                  return (
                    <TouchableOpacity
                      key={opt.id || 'all-status'}
                      activeOpacity={0.75}
                      onPress={() => setSelectedIsDead(opt.id)}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}

          {/* Voter Tags */}
          <View style={styles.section}>
            {renderSectionHeader(
              t('voterTags'),
              Boolean(selectedTags),
              () => setSelectedTags('')
            )}
            <View style={styles.chipWrap}>
              {tagOptions.map((opt) => {
                const active = (selectedTags || 'all') === opt.id;
                return (
                  <TouchableOpacity
                    key={opt.id}
                    activeOpacity={0.75}
                    onPress={() => setSelectedTags(opt.id === 'all' ? '' : opt.id)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Influencer Role */}
          <View style={styles.section}>
            {renderSectionHeader(
              t('influencerLeadershipTags') || 'Influencer Role',
              Boolean(selectedInfluencerRole),
              () => setSelectedInfluencerRole('')
            )}
            <View style={styles.chipWrap}>
              {visibleInfluencerOptions.map((opt) => {
                const active = selectedInfluencerRole === opt.id;
                return (
                  <TouchableOpacity
                    key={opt.id || 'all-inf'}
                    activeOpacity={0.75}
                    onPress={() => setSelectedInfluencerRole(opt.id)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>
      </AppModal>

      <BoothSelectModal
        visible={boothPickerOpen}
        onDismiss={() => setBoothPickerOpen(false)}
        booths={booths}
        singleSelect
        showAllOption
        allOptionLabel={t('allPollingBooths') || 'All Booths'}
        selectedBoothId={selectedBooth === 'All' ? '' : selectedBooth}
        loading={boothsLoading}
        onSelectBooth={(booth) => setSelectedBooth(booth ? booth.id : 'All')}
      />

      <PartySelectModal
        visible={partyPickerOpen}
        onClose={() => setPartyPickerOpen(false)}
        canEdit
        currentPartyId={selectedParty === 'All' ? null : selectedParty}
        currentPartyName={selectedPartyObj?.abbreviation || selectedPartyObj?.name}
        onSelectParty={(partyId) => setSelectedParty(partyId || 'All')}
      />
    </>
  );
};

const getStyles = (theme: Theme) => {
  const isDark = theme.colors.background === darkColors.background;
  const mutedBg = isDark ? 'rgba(148, 163, 184, 0.12)' : '#F1F5F9';
  const activeTint = isDark ? 'rgba(59, 130, 246, 0.18)' : '#EFF6FF';

  return StyleSheet.create({
    body: {
      width: '100%',
      gap: 16,
      paddingTop: 4,
    },
    section: {
      gap: 8,
    },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    sectionLabel: {
      fontFamily: FontFamily.bold,
      fontSize: rfValue(11),
      letterSpacing: 0.5,
      textTransform: 'uppercase',
      color: theme.colors.textSecondary,
    },
    clearText: {
      fontFamily: FontFamily.bold,
      fontSize: rfValue(11),
      color: theme.colors.primary,
    },
    scopePill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: mutedBg,
      borderRadius: 9,
      paddingHorizontal: 10,
      paddingVertical: 8,
    },
    scopeText: {
      flex: 1,
      fontFamily: FontFamily.body,
      fontSize: rfValue(12),
      color: theme.colors.textSecondary,
    },
    scopeValue: {
      fontFamily: FontFamily.bold,
      color: theme.colors.text,
    },
    selectRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: mutedBg,
      borderRadius: 10,
      paddingHorizontal: 12,
      height: 42,
    },
    selectRowActive: {
      backgroundColor: activeTint,
    },
    selectValue: {
      flex: 1,
      fontFamily: FontFamily.medium,
      fontSize: rfValue(13),
      color: theme.colors.text,
    },
    selectValueActive: {
      fontFamily: FontFamily.bold,
      color: theme.colors.primary,
    },
    selectPlaceholder: {
      color: theme.colors.textSecondary,
    },
    partyLogo: {
      width: 20,
      height: 20,
      borderRadius: 0,
      backgroundColor: 'transparent',
    },
    chipWrap: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 7,
    },
    chip: {
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 8,
      backgroundColor: mutedBg,
    },
    chipActive: {
      backgroundColor: theme.colors.primary,
    },
    chipText: {
      fontFamily: FontFamily.medium,
      fontSize: rfValue(12),
      color: theme.colors.text,
    },
    chipTextActive: {
      fontFamily: FontFamily.bold,
      color: '#FFFFFF',
    },
  });
};

export default VoterFilterModal;
