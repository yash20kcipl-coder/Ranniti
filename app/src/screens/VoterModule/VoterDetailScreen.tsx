import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useLanguage } from '../../languages';
import { useAppTheme } from '../../hooks/useAppTheme';
import { RootState } from '../../store/store';
import { fetchVoterByIdAction, updateVoterPartyAction } from '../../store/actions/voters';
import { fetchMasterPartiesAction } from '../../store/actions/master';
import { VoterFamilyModal } from './components/VoterFamilyModal';
import { SCREENS } from '../../navigation/constants';
import { hasVoterPermission } from '../../utils/permissionUtils';
import { MaterialDesignIcons } from '../../components/MaterialDesignIcons';
import { PartySelectModal } from '../../components';
import { detailText } from './detailTokens';
import { VoterFormSection, canEditAnyVoterField } from './voterForm';
import { useDebouncedEffect } from '../../hooks/useDebouncedEffect';
import { Voter } from '../../store/reducers/voters';

import { VoterDetailTopBar } from './components/VoterDetailTopBar';
import { VoterDetailHeader } from './components/VoterDetailHeader';
import { VoterPollingSection } from './components/VoterPollingSection';
import { VoterSupportSection } from './components/VoterSupportSection';
import { VoterFamilySection } from './components/VoterFamilySection';
import { VoterPersonalSection } from './components/VoterPersonalSection';
import { VoterAreaSection } from './components/VoterAreaSection';

export const VoterDetailScreen: React.FC<any> = ({ navigation, route }) => {
  const { t } = useLanguage();
  const dispatch = useDispatch<any>();
  const { theme } = useAppTheme();

  const initialVoter: Voter = route?.params?.voter;
  const storeVoter = useSelector((state: RootState) =>
    state.voters.voters.find((v) => v.id === initialVoter?.id)
  );

  const [voter, setVoter] = useState<Voter>(storeVoter || initialVoter);
  const [detailsLoaded, setDetailsLoaded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [partyModalVisible, setPartyModalVisible] = useState(false);
  const [familyModalVisible, setFamilyModalVisible] = useState(false);

  const access = useSelector((state: RootState) => (state.auth as any)?.access);
  const canEditContact = hasVoterPermission(access, 'canEditContact');
  const canEditDemographics = hasVoterPermission(access, 'canEditDemographics');
  const canEditInclination = hasVoterPermission(access, 'canEditInclination');
  const parties = useSelector((state: RootState) => state.master.parties);

  // Sync with store updates (e.g. toggle voted, update party)
  useEffect(() => {
    if (storeVoter) {
      setVoter((prev) => ({ ...prev, ...storeVoter }));
    }
  }, [storeVoter]);

  // Fetch complete voter record from backend API on mount
  const loadFreshVoterDetails = useCallback(async () => {
    if (initialVoter?.id) {
      const freshVoter = await dispatch(fetchVoterByIdAction(initialVoter.id));
      if (freshVoter) {
        setVoter(freshVoter);
        setDetailsLoaded(true);
      }
    }
  }, [dispatch, initialVoter?.id]);

  useDebouncedEffect(() => {
    loadFreshVoterDetails();
  }, [loadFreshVoterDetails]);

  // The list usually loads the parties; this covers opening the page from elsewhere
  useDebouncedEffect(() => {
    if (parties.length === 0) dispatch(fetchMasterPartiesAction());
  }, [dispatch, parties.length]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadFreshVoterDetails();
    setRefreshing(false);
  };

  if (!voter) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <VoterDetailTopBar title={t('voterDetails')} t={t} theme={theme} onBack={() => navigation.goBack()} />
        <View style={styles.emptyContainer}>
          <MaterialDesignIcons name="account-search-outline" size={48} color={theme.colors.textSecondary} />
          <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
            {t('noVoterInfoAvailable')}
          </Text>
        </View>
      </View>
    );
  }

  const englishName = voter.englishName || '';
  const hindiName = voter.hindiName || voter.name;
  const displayName = englishName || hindiName;
  const modalVoterName =
    englishName && hindiName && englishName !== hindiName
      ? `${englishName} (${hindiName})`
      : displayName;
  const partyLogo = parties.find((item) => item.id === String(voter.partyId))?.symbolLogo;
  const canEdit = canEditAnyVoterField((permission) => hasVoterPermission(access, permission));

  const openEdit = (section?: VoterFormSection) => {
    navigation.navigate(SCREENS.ADD_EDIT_VOTER, { voter, section });
  };

  const handleSelectParty = (partyId: string | null, partyName: string) => {
    dispatch(updateVoterPartyAction(voter.id, partyId, partyName));
    const isDeselected = !partyId || partyId === 'null' || partyId === 'undefined';
    const party = parties.find((item) => item.id === String(partyId));
    setVoter((prev) => ({
      ...prev,
      partyId: isDeselected ? '' : (partyId || ''),
      partyName: isDeselected ? '' : partyName,
      supportingParty: isDeselected ? (t('undecidedIndependent') || 'Undecided') : partyName,
      partyAbbreviation: party?.abbreviation || '',
      partySymbol: party?.symbolLogo || '',
      partyColor: party?.color || '',
    }));
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
      <VoterDetailTopBar
        title={t('voterDetails')}
        t={t}
        theme={theme}
        onBack={() => navigation.goBack()}
        onEdit={canEdit ? () => openEdit() : undefined}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[theme.colors.primary]}
            tintColor="#FFFFFF"
          />
        }
      >
        <VoterDetailHeader
          voter={voter}
          t={t}
          theme={theme}
          onAddMobile={canEditContact ? () => openEdit('contact') : undefined}
        />
        <VoterPollingSection voter={voter} t={t} theme={theme} />
        <VoterSupportSection
          voter={voter}
          partyLogo={partyLogo}
          t={t}
          theme={theme}
          onChangeParty={canEditInclination ? () => setPartyModalVisible(true) : undefined}
        />
        <VoterFamilySection
          voter={voter}
          t={t}
          theme={theme}
          onViewFamily={() => setFamilyModalVisible(true)}
        />
        <VoterPersonalSection
          voter={voter}
          t={t}
          theme={theme}
          onAddDetails={detailsLoaded && canEditDemographics ? () => openEdit('personal') : undefined}
        />
        <VoterAreaSection voter={voter} t={t} theme={theme} />
      </ScrollView>

      {/* Reusable Common Supporting Party Modal Selector */}
      <PartySelectModal
        visible={partyModalVisible}
        onClose={() => setPartyModalVisible(false)}
        currentPartyId={voter.partyId || null}
        currentPartyName={voter.partyId ? (voter.partyName || voter.supportingParty) : ''}
        voterName={modalVoterName}
        canEdit={canEditInclination}
        onSelectParty={handleSelectParty}
      />

      {/* Family Members Bottom Sheet Modal */}
      <VoterFamilyModal
        voterId={voter.id}
        voterName={modalVoterName}
        visible={familyModalVisible}
        onClose={() => setFamilyModalVisible(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 24,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 24,
  },
  emptyText: detailText.body,
});

export default VoterDetailScreen;
