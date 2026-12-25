import { View, StyleSheet } from 'react-native';
import {
  fetchMasterStatesAction,
  fetchMasterDistrictsAction,
  fetchMasterPcsAction,
  fetchMasterAcsAction,
  fetchMasterBoothsAction,
  fetchMasterPartiesAction,
  fetchMasterReligionsAction,
  fetchMasterCastesAction,
  fetchMasterTalukasAction,
  fetchMasterVillagesAction,
  fetchMasterProfessionCategoriesAction,
  fetchMasterProfessionsAction,
  fetchMasterInfluencerOptionsAction,
  searchMasterVillagesAction,
  searchMasterTalukasAction,
  searchMasterProfessionsAction,
} from '../../store/actions/master';
import toast from '../../utils/toast';
import { RootState } from '../../store/store';
import { ScrollView } from '../../components';
import { useLanguage } from '../../languages';
import { TranslationKeys } from '../../languages/en';
import { Button } from '../../components/Button';
import { ConfirmModal } from '../../components/ConfirmModal';
import { useAppTheme } from '../../hooks/useAppTheme';
import { useSelector, useDispatch } from 'react-redux';
import { usePreventRemove } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppDropdown, DropdownOption } from '../../components/AppDropdown';
import { hasVoterPermission } from '../../utils/permissionUtils';
import React, { useState, useEffect, useMemo, useRef } from 'react';

import { VoterTagsField } from './components/VoterTagsField';
import { VoterEditHeader } from './components/VoterEditHeader';
import { VoterDetailTopBar } from './components/VoterDetailTopBar';
import { VoterFormAccordion } from './components/VoterFormAccordion';
import { InfluencerType, VoterInfluencerChoice } from './components/VoterInfluencerChoice';
import { VoterFamilyFormSection } from './components/VoterFamilyFormSection';
import { VoterAddressFormSection } from './components/VoterAddressFormSection';
import { VoterContactFormSection } from './components/VoterContactFormSection';
import { VoterGeographyFormSection } from './components/VoterGeographyFormSection';
import { InfluencerMemberAssignModal } from './components/InfluencerMemberAssignModal';
import { VoterDemographicsFormSection } from './components/VoterDemographicsFormSection';
import { VoterIdentificationFormSection } from './components/VoterIdentificationFormSection';
import {
  addVoterAction,
  updateVoterAction,
  fetchVoterByIdAction,
  bulkAssignInfluencerAction,
} from '../../store/actions/voters';
import {
  SECTION_FIELDS,
  VoterFormSection,
  buildVoterChanges,
  buildVoterPayload,
  isVoterFieldEditable,
  mergeLoadedForm,
} from './voterForm';

const SECTIONS: Record<VoterFormSection, { label: TranslationKeys; icon: string }> = {
  party: { label: 'supportsWhichParty', icon: 'flag-variant-outline' },
  influencer: { label: 'localInfluencer', icon: 'account-star-outline' },
  contact: { label: 'contactPoints', icon: 'phone-outline' },
  family: { label: 'familyAndHome', icon: 'home-outline' },
  personal: { label: 'voterPersonalDetails', icon: 'account-details-outline' },
  status: { label: 'voterStatus', icon: 'format-list-bulleted' },
  voting: { label: 'votingDetails', icon: 'card-account-details-outline' },
};

// Editing starts with what volunteers update most, adding starts with the required details
const EDIT_ORDER: VoterFormSection[] = [
  'party', 'influencer', 'contact', 'family', 'personal', 'status', 'voting',
];
const ADD_ORDER: VoterFormSection[] = [
  'voting', 'personal', 'contact', 'family', 'party', 'influencer', 'status',
];

const EXTERNAL_EPIC = 'EXTERNAL';

const calculateAge = (dobString?: string | null): number | null => {
  if (!dobString) return null;
  const parts = dobString.split('-');
  if (parts.length < 3) return null;
  const birthDate = new Date(dobString);
  if (isNaN(birthDate.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return Math.max(0, age);
};

export const AddEditVoterScreen: React.FC<any> = ({ navigation, route }) => {
  const { t } = useLanguage();
  const { theme } = useAppTheme();
  const dispatch = useDispatch<any>();
  const { bottom } = useSafeAreaInsets();
  const scrollViewRef = useRef<any>(null);
  const existingVoter = route?.params?.voter;
  const isEditing = Boolean(existingVoter);
  const user = useSelector((state: RootState) => (state.auth as any)?.user);
  const access = useSelector((state: RootState) => (state.auth as any)?.access);

  const canCreateVoter = !isEditing && hasVoterPermission(access, 'canCreateVoter');

  // Master data from Redux store
  const { states, districts, pcs, acs, booths, parties, religions, castes, talukas, villages, professionCategories, professions } = useSelector((state: RootState) => state.master);

  const initialAc = existingVoter?.acId && acs?.length ? acs.find((a: any) => String(a.id) === String(existingVoter.acId)) : undefined;

  // Form State with all 44 canonical fields matching Web
  const [formData, setFormData] = useState<any>({
    epicNo: existingVoter?.epicNo || '',
    boothId: existingVoter?.boothId ? String(existingVoter.boothId) : '',
    stateId: existingVoter?.stateId ? String(existingVoter.stateId) : (initialAc?.stateId ? String(initialAc.stateId) : ''),
    districtId: existingVoter?.districtId ? String(existingVoter.districtId) : (initialAc?.districtId ? String(initialAc.districtId) : ''),
    pcId: existingVoter?.pcId ? String(existingVoter.pcId) : (initialAc?.pcId ? String(initialAc.pcId) : ''),
    acId: existingVoter?.acId ? String(existingVoter.acId) : '',
    serialNo: existingVoter?.serialNo ? String(existingVoter.serialNo) : '',
    sectionNo: existingVoter?.sectionNo ? String(existingVoter.sectionNo) : '',
    houseNo: existingVoter?.houseNo || '',
    engFirstName: existingVoter?.engFirstName || existingVoter?.name || '',
    engMiddleName: existingVoter?.engMiddleName || '',
    engSurname: existingVoter?.engSurname || '',
    firstName: existingVoter?.firstName || existingVoter?.hindiName || '',
    middleName: existingVoter?.middleName || '',
    surname: existingVoter?.surname || '',
    guardianName: existingVoter?.guardianName || existingVoter?.relativeName || '',
    relativeName: existingVoter?.relativeName || existingVoter?.guardianName || '',
    relation: existingVoter?.relation || '',
    gender: existingVoter?.gender || 'Male',
    dob: typeof existingVoter?.dob === 'string' ? existingVoter.dob.split('T')[0] : '',
    age: existingVoter?.age
      ? String(existingVoter.age)
      : (typeof existingVoter?.dob === 'string'
        ? calculateAge(existingVoter.dob.split('T')[0])?.toString() || ''
        : ''),
    mobileNo: existingVoter?.mobileNo || existingVoter?.mobile || '',
    email: existingVoter?.email || '',
    aadhaarNo: existingVoter?.aadhaarNo || '',
    panNo: existingVoter?.panNo || '',
    professionType: existingVoter?.professionType || '',
    profession: existingVoter?.profession || '',
    religionId: existingVoter?.religionId ? String(existingVoter.religionId) : '',
    religionName: existingVoter?.religionName || '',
    casteId: existingVoter?.casteId ? String(existingVoter.casteId) : '',
    casteName: existingVoter?.casteName || '',
    subcasteName: existingVoter?.subcasteName || '',
    status: String(existingVoter?.status || 'ACTIVE').toUpperCase(),
    isDead: Boolean(existingVoter?.isDead),
    bloodGroup: existingVoter?.bloodGroup || '',
    avatar: existingVoter?.avatar || existingVoter?.image || '',
    taluka: existingVoter?.taluka || '',
    village: existingVoter?.village || '',
    fullAddress: existingVoter?.fullAddress || '',
    voterAddress: existingVoter?.voterAddress || '',
    partyId: existingVoter?.partyId ? String(existingVoter.partyId) : '',
    familyInfluencerId: existingVoter?.familyInfluencerId ? String(existingVoter.familyInfluencerId) : '',
    socialInfluencerId: existingVoter?.socialInfluencerId ? String(existingVoter.socialInfluencerId) : '',
    isFamilyInfluencer: Boolean(existingVoter?.isFamilyInfluencer || existingVoter?.isFamilyHead),
    socialInfluencerScope: (existingVoter?.socialInfluencerScope || null) as 'booth' | 'ac' | null,
    tags: Array.isArray(existingVoter?.tags) ? existingVoter.tags : ([] as string[]),
    migratedTo: existingVoter?.migratedTo || '',
  });

  // Form values as saved on the server, used to send only what changed
  const savedFormRef = useRef<any>(formData);
  // Values the screen filled in by itself, which do not count as the user's changes
  const autoFilledRef = useRef<Record<string, string>>({});

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sameAddress, setSameAddress] = useState<boolean>(
    Boolean(
      existingVoter?.fullAddress &&
      existingVoter?.fullAddress === existingVoter?.voterAddress
    )
  );
  const [submitting, setSubmitting] = useState(false);
  // Above 0 while the user is asked to confirm the unlinking
  const [unlinkCount, setUnlinkCount] = useState(0);
  const [loadingInfluencers, setLoadingInfluencers] = useState(false);
  const [searchingInfluencers, setSearchingInfluencers] = useState(false);
  const [familyInfluencers, setFamilyInfluencers] = useState<any[]>([]);
  const [socialInfluencers, setSocialInfluencers] = useState<any[]>([]);
  const [voterMeta, setVoterMeta] = useState<any>(existingVoter || null);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [assignModalType, setAssignModalType] = useState<InfluencerType>('family');

  const fieldAccess = {
    isEditing,
    savedVoter: voterMeta,
    hasPermission: (permission: Parameters<typeof hasVoterPermission>[1]) => hasVoterPermission(access, permission),
  };
  const canEditField = (key: string) => isVoterFieldEditable(key, fieldAccess);
  const canEditState = canEditField('stateId');
  const canEditDistrict = canEditField('districtId');

  const hasUnsavedChanges =
    Object.keys(buildVoterChanges(formData, { ...savedFormRef.current, ...autoFilledRef.current }, fieldAccess)).length > 0;
  const [canLeave, setCanLeave] = useState(false);
  // The back action that was stopped, repeated once the user agrees to lose the changes
  const [stoppedAction, setStoppedAction] = useState<any>(null);
  const stoppedActionRef = useRef<any>(null);
  const hasLeftRef = useRef(false);
  usePreventRemove(hasUnsavedChanges && !canLeave, ({ data }) => {
    stoppedActionRef.current = data.action;
    setStoppedAction(data.action);
  });

  // Leaving waits for the render that lifts usePreventRemove and closes any open modal
  useEffect(() => {
    if (!canLeave || hasLeftRef.current) return;
    const frame = requestAnimationFrame(() => {
      if (hasLeftRef.current) return;
      hasLeftRef.current = true;
      const action = stoppedActionRef.current;
      if (action) {
        navigation.dispatch(action);
      } else if (navigation.canGoBack()) {
        navigation.goBack();
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [canLeave, navigation]);

  // A section with nothing to edit is left out
  const sections = (isEditing ? EDIT_ORDER : ADD_ORDER).filter((key) => SECTION_FIELDS[key].some(canEditField));
  const [openSection, setOpenSection] = useState<VoterFormSection | null>(() =>
    sections.includes(route?.params?.section) ? route.params.section : sections[0] ?? null
  );
  const sectionTops = useRef<Partial<Record<VoterFormSection, number>>>({});
  const sectionToReveal = useRef<VoterFormSection | null>(null);

  const scrollToSection = (key: VoterFormSection) =>
    scrollViewRef.current?.scrollTo?.({ y: sectionTops.current[key] ?? 0, animated: true });

  // Opening a section closes the one above it, so its place is only known after the new layout
  const showSection = (key: VoterFormSection) => {
    if (openSection === key) {
      scrollToSection(key);
      return;
    }
    sectionToReveal.current = key;
    setOpenSection(key);
  };

  const handleSectionLayout = (key: VoterFormSection, top: number) => {
    sectionTops.current[key] = top;
    if (sectionToReveal.current !== key) return;
    sectionToReveal.current = null;
    scrollToSection(key);
  };

  // 1. Initial Master Data Hydration on Screen Mount
  useEffect(() => {
    dispatch(fetchMasterStatesAction());
    dispatch(fetchMasterDistrictsAction());
    dispatch(fetchMasterPcsAction());
    dispatch(fetchMasterAcsAction());
    dispatch(fetchMasterPartiesAction());
    dispatch(fetchMasterReligionsAction());
    dispatch(fetchMasterCastesAction());
    dispatch(fetchMasterTalukasAction());
    dispatch(fetchMasterVillagesAction());
    dispatch(fetchMasterProfessionCategoriesAction());
    dispatch(fetchMasterProfessionsAction());

    // If editing, fetch complete profile from backend
    let isActive = true;
    if (isEditing && existingVoter?.id) {
      dispatch(fetchVoterByIdAction(existingVoter.id))
        .then((freshVoter: any) => {
          if (!isActive) return;
          if (freshVoter) {
            setVoterMeta(freshVoter);
            const loadedBoothId = freshVoter.boothId ? String(freshVoter.boothId) : '';
            let resolvedAcId = freshVoter.acId ? String(freshVoter.acId) : '';
            let resolvedPcId = freshVoter.pcId ? String(freshVoter.pcId) : '';
            let resolvedDistrictId = freshVoter.districtId ? String(freshVoter.districtId) : '';
            let resolvedStateId = freshVoter.stateId ? String(freshVoter.stateId) : '';

            if (resolvedAcId && acs?.length) {
              const a = acs.find((ac: any) => String(ac.id) === resolvedAcId);
              if (a) {
                if (!resolvedPcId && a.pcId) resolvedPcId = String(a.pcId);
                if (!resolvedDistrictId && a.districtId) resolvedDistrictId = String(a.districtId);
                if (!resolvedStateId && a.stateId) resolvedStateId = String(a.stateId);
              }
            }

            const saved = savedFormRef.current;
            const loaded = {
              ...saved,
              ...freshVoter,
              status: String(freshVoter.status || saved.status).toUpperCase(),
              boothId: loadedBoothId || saved.boothId,
              stateId: resolvedStateId || saved.stateId,
              districtId: resolvedDistrictId || saved.districtId,
              pcId: resolvedPcId || saved.pcId,
              acId: resolvedAcId || saved.acId,
              partyId: freshVoter.partyId ? String(freshVoter.partyId) : '',
              religionId: freshVoter.religionId ? String(freshVoter.religionId) : '',
              casteId: freshVoter.casteId ? String(freshVoter.casteId) : '',
              familyInfluencerId: freshVoter.familyInfluencerId ? String(freshVoter.familyInfluencerId) : '',
              socialInfluencerId: freshVoter.socialInfluencerId ? String(freshVoter.socialInfluencerId) : '',
              socialInfluencerScope: freshVoter.socialInfluencerScope || null,
              fullAddress: freshVoter.currentAddress,
              tags: Array.isArray(freshVoter.tags) ? freshVoter.tags : saved.tags,
              migratedTo: freshVoter.migratedTo || '',
              guardianName: freshVoter.guardianName || freshVoter.relativeName || '',
              relativeName: freshVoter.relativeName || freshVoter.guardianName || '',
              relation: freshVoter.relation || '',
              dob: typeof freshVoter.dob === 'string' ? freshVoter.dob.split('T')[0] : saved.dob,
              age: freshVoter.age
                ? String(freshVoter.age)
                : (typeof freshVoter.dob === 'string'
                  ? calculateAge(freshVoter.dob.split('T')[0])?.toString() || saved.age
                  : saved.age),
            };
            savedFormRef.current = loaded;
            setFormData((prev: any) => mergeLoadedForm(prev, saved, loaded));
            setSameAddress(Boolean(loaded.fullAddress) && loaded.fullAddress === loaded.voterAddress);
          }
        })
        .catch(() => { });
    } else {
      // If adding new voter, pre-scope to volunteer's assigned jurisdiction if restricted
      const scope = {
        ...(user?.assignedBoothIds?.length > 0 && { boothId: String(user.assignedBoothIds[0]) }),
        ...(user?.assignedAcId && { acId: String(user.assignedAcId) }),
        ...(user?.assignedPcId && { pcId: String(user.assignedPcId) }),
      };
      Object.assign(autoFilledRef.current, scope);
      setFormData((prev: any) => ({ ...prev, ...scope }));
    }
    return () => {
      isActive = false;
    };
  }, [dispatch, isEditing, existingVoter?.id]);

  // 2. Auto-resolve missing State, District, and PC from AC when AC master data is loaded or acId changes
  useEffect(() => {
    const matchedAc: any = formData.acId && acs?.find((a: any) => String(a.id) === String(formData.acId));
    if (!matchedAc) return;
    const filled = Object.fromEntries(
      ['stateId', 'districtId', 'pcId']
        .filter((key) => !formData[key] && matchedAc[key])
        .map((key) => [key, String(matchedAc[key])])
    );
    if (Object.keys(filled).length === 0) return;
    Object.assign(autoFilledRef.current, filled);
    setFormData((prev: any) => ({ ...prev, ...filled }));
  }, [acs, formData.acId]);

  // 3. Fetch Booth Options when acId changes
  useEffect(() => {
    if (formData.acId) {
      dispatch(fetchMasterBoothsAction(formData.acId));
    }
  }, [dispatch, formData.acId]);

  const boothIdRef = useRef(formData.boothId);
  boothIdRef.current = formData.boothId;
  const influencerSearchTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(influencerSearchTimer.current), []);

  // The first load returns at most 50 influencers, so typing also searches the server
  const handleSearchInfluencers = (type: InfluencerType, text: string) => {
    clearTimeout(influencerSearchTimer.current);
    const search = text.trim();
    const boothId = formData.boothId;
    const isSearch = search.length >= 2;
    setSearchingInfluencers(isSearch);
    if (!isSearch) return;
    const timer = setTimeout(async () => {
      const found: any[] = await dispatch(
        fetchMasterInfluencerOptionsAction({ boothId, excludeId: existingVoter?.id, type, search })
      );
      // A newer search is still running
      if (influencerSearchTimer.current === timer) setSearchingInfluencers(false);
      if (boothIdRef.current !== boothId || !Array.isArray(found)) return;
      const setList = type === 'family' ? setFamilyInfluencers : setSocialInfluencers;
      setList((prev) => {
        const known = new Set(prev.map((item) => String(item.id)));
        const added = found.filter((item) => !known.has(String(item.id)));
        return added.length > 0 ? [...prev, ...added] : prev;
      });
    }, 450);
    influencerSearchTimer.current = timer;
  };

  // 4. Fetch Influencer Options when boothId changes
  useEffect(() => {
    if (!formData.boothId) {
      setFamilyInfluencers([]);
      setSocialInfluencers([]);
      return;
    }

    setLoadingInfluencers(true);
    Promise.allSettled([
      dispatch(
        fetchMasterInfluencerOptionsAction({
          boothId: formData.boothId,
          excludeId: existingVoter?.id,
          type: 'family',
        })
      ),
      dispatch(
        fetchMasterInfluencerOptionsAction({
          boothId: formData.boothId,
          excludeId: existingVoter?.id,
          type: 'social',
        })
      ),
    ])
      .then(([famRes, socRes]: [any, any]) => {
        if (famRes.status === 'fulfilled') {
          setFamilyInfluencers(famRes.value || []);
        }
        if (socRes.status === 'fulfilled') {
          setSocialInfluencers(socRes.value || []);
        }
      })
      .finally(() => {
        setLoadingInfluencers(false);
      });
  }, [dispatch, formData.boothId, existingVoter?.id]);

  // Cascading Dropdown Options
  const stateOptions: DropdownOption[] = useMemo(() => {
    const list = (states || []).map((s) => ({
      id: String(s.id),
      label: s.name,
    }));
    if (formData.stateId && !list.some((o) => String(o.id) === String(formData.stateId))) {
      const name = existingVoter?.stateName || voterMeta?.stateName;
      if (name) {
        list.unshift({ id: String(formData.stateId), label: name });
      }
    }
    return list;
  }, [states, formData.stateId, existingVoter, voterMeta]);

  const districtOptions: DropdownOption[] = useMemo(() => {
    const list = (districts || [])
      .filter((d) => {
        if (formData.districtId && String(d.id) === String(formData.districtId)) return true;
        return !formData.stateId || String(d.stateId) === String(formData.stateId);
      })
      .map((d) => ({
        id: String(d.id),
        label: d.name,
      }));

    if (formData.districtId && !list.some((o) => String(o.id) === String(formData.districtId))) {
      const name = existingVoter?.districtName || voterMeta?.districtName;
      if (name) {
        list.unshift({ id: String(formData.districtId), label: name });
      }
    }
    return list;
  }, [districts, formData.stateId, formData.districtId, existingVoter, voterMeta]);

  const pcOptions: DropdownOption[] = useMemo(() => {
    const list = (pcs || [])
      .filter((p) => {
        if (formData.pcId && String(p.id) === String(formData.pcId)) return true;
        return !formData.stateId || String(p.stateId) === String(formData.stateId);
      })
      .map((p) => ({
        id: String(p.id),
        label: `${p.pcNumber ? `[PC-${p.pcNumber}] ` : ''}${p.name}`,
      }));

    if (formData.pcId && !list.some((o) => String(o.id) === String(formData.pcId))) {
      const name = existingVoter?.pcName || voterMeta?.pcName;
      if (name) {
        list.unshift({ id: String(formData.pcId), label: name });
      }
    }
    return list;
  }, [pcs, formData.stateId, formData.pcId, existingVoter, voterMeta]);

  const acOptions: DropdownOption[] = useMemo(() => {
    const list = (acs || [])
      .filter((a) => {
        if (formData.acId && String(a.id) === String(formData.acId)) return true;
        if (formData.pcId && a.pcId && String(a.pcId) !== String(formData.pcId)) return false;
        if (formData.districtId && a.districtId && String(a.districtId) !== String(formData.districtId)) return false;
        if (formData.stateId && a.stateId && String(a.stateId) !== String(formData.stateId)) return false;
        return true;
      })
      .map((a) => ({
        id: String(a.id),
        label: `${a.acNumber ? `[AC-${a.acNumber}] ` : ''}${a.name}`,
      }));

    if (formData.acId && !list.some((o) => String(o.id) === String(formData.acId))) {
      const name = existingVoter?.acName || voterMeta?.acName;
      if (name) {
        list.unshift({ id: String(formData.acId), label: name });
      }
    }
    return list;
  }, [acs, formData.acId, formData.pcId, formData.districtId, formData.stateId, existingVoter, voterMeta]);

  const boothOptions: DropdownOption[] = useMemo(() => {
    const list: DropdownOption[] = (booths || [])
      .filter((b) => !formData.acId || !b.acId || String(b.acId) === String(formData.acId))
      .map((b) => ({
        id: String(b.id),
        label: `${t('booth')} ${b.boothNumber ?? b.id} - ${b.name}`,
      }));

    if (formData.boothId && !list.some((o) => String(o.id) === String(formData.boothId))) {
      const bName = existingVoter?.boothName || voterMeta?.boothName;
      const bNum = existingVoter?.boothNumber ?? voterMeta?.boothNumber;
      const fallbackLabel = bName
        ? (bNum !== undefined && bNum !== null ? `${t('booth')} ${bNum} - ${bName}` : bName)
        : (bNum !== undefined && bNum !== null ? `${t('booth')} ${bNum}` : `${t('booth')} ${formData.boothId}`);
      list.unshift({
        id: String(formData.boothId),
        label: fallbackLabel,
      });
    }

    return list;
  }, [booths, formData.acId, formData.boothId, existingVoter, voterMeta, t]);

  const partyOptions: DropdownOption[] = useMemo(() => {
    const list: DropdownOption[] = [
      { id: '', label: t('partyNotDecided') },
    ];
    (parties || []).forEach((p) => {
      list.push({
        id: String(p.id),
        label: p.abbreviation && p.abbreviation !== p.name ? `${p.abbreviation} - ${p.name}` : p.name,
        image: p.symbolLogo,
      });
    });
    if (formData.partyId && !list.some((o) => String(o.id) === String(formData.partyId))) {
      const name = existingVoter?.partyName || voterMeta?.partyName;
      if (name) {
        list.push({ id: String(formData.partyId), label: name });
      }
    }
    return list;
  }, [parties, formData.partyId, t, existingVoter, voterMeta]);

  const religionOptions: DropdownOption[] = useMemo(() => {
    const list = (religions || []).map((r) => ({
      id: String(r.id),
      label: r.name,
    }));
    if (formData.religionId && !list.some((o) => String(o.id) === String(formData.religionId))) {
      const name = existingVoter?.religionName || voterMeta?.religionName;
      if (name) {
        list.push({ id: String(formData.religionId), label: name });
      }
    }
    return list;
  }, [religions, formData.religionId, existingVoter, voterMeta]);

  const casteOptions: (DropdownOption & { religionId?: string })[] = useMemo(() => {
    const list: (DropdownOption & { religionId?: string })[] = (castes || []).map((c) => ({
      id: String(c.id),
      label: c.name,
      religionId: c.religionId ? String(c.religionId) : undefined,
    }));
    if (formData.casteId && !list.some((o) => String(o.id) === String(formData.casteId))) {
      const name = existingVoter?.casteName || voterMeta?.casteName;
      if (name) {
        list.push({
          id: String(formData.casteId),
          label: name,
          religionId: formData.religionId ? String(formData.religionId) : undefined,
        });
      }
    }
    return list;
  }, [castes, formData.casteId, formData.religionId, existingVoter, voterMeta]);

  // Autocomplete suggestion lists matching web pattern
  const talukaSuggestions = useMemo(() => {
    return (talukas || []).map((t: any) => {
      const sublabelParts = [t.districtName, t.stateName].filter(Boolean);
      return {
        id: String(t.id),
        name: t.name,
        sublabel: sublabelParts.length > 0 ? sublabelParts.join(', ') : undefined,
        category: t.districtName,
        raw: t,
      };
    });
  }, [talukas]);

  const villageSuggestions = useMemo(() => {
    return (villages || []).map((v: any) => {
      const matchedTaluka = v.talukaId
        ? (talukas || []).find((t: any) => String(t.id) === String(v.talukaId))
        : null;
      const talukaName = v.talukaName || matchedTaluka?.name;
      const districtName = v.districtName || matchedTaluka?.districtName;
      const stateName = v.stateName || matchedTaluka?.stateName;
      const sublabelParts = [talukaName, districtName, stateName].filter(Boolean);

      return {
        id: String(v.id),
        name: v.name,
        sublabel: sublabelParts.length > 0 ? sublabelParts.join(', ') : undefined,
        category: talukaName,
        raw: {
          ...v,
          talukaName,
          districtId: v.districtId || matchedTaluka?.districtId,
          districtName,
          stateId: v.stateId || matchedTaluka?.stateId,
          stateName,
        },
      };
    });
  }, [villages, talukas]);

  const subcasteSuggestions = useMemo(() => {
    const subcastes = (castes || []).filter((c: any) => Boolean(c.parentCasteId));
    return subcastes.map((c: any) => {
      const parentCaste = (castes || []).find((p: any) => String(p.id) === String(c.parentCasteId));
      return {
        id: String(c.id),
        name: c.name,
        sublabel: parentCaste ? `${t('caste')}: ${parentCaste.name}` : undefined,
        category: parentCaste?.name,
        raw: {
          ...c,
          parentCasteName: parentCaste?.name,
          religionId: c.religionId || parentCaste?.religionId,
        },
      };
    });
  }, [castes, t]);

  const handleSearchVillages = React.useCallback(async (query: string) => {
    return (dispatch as any)(searchMasterVillagesAction(query, 20));
  }, [dispatch]);

  const handleSearchTalukas = React.useCallback(async (query: string) => {
    return (dispatch as any)(searchMasterTalukasAction(query, 20));
  }, [dispatch]);

  const handleSearchProfessions = React.useCallback(async (query: string) => {
    return (dispatch as any)(searchMasterProfessionsAction(query, 20));
  }, [dispatch]);

  const handleSelectVillage = React.useCallback((village: any) => {
    const vName = typeof village === 'string' ? village : (village?.name || village?.villageName || '');
    let vObj: any = null;

    if (typeof village === 'object' && village !== null && (village.talukaName || village.talukaId || village.districtId)) {
      vObj = village;
    } else if (vName && vName.trim()) {
      vObj = (villages || []).find(
        (v: any) => (v.name || '').toLowerCase().trim() === vName.toLowerCase().trim()
      );
    }

    const matchedTaluka = (vObj?.talukaId ? (talukas || []).find((t: any) => String(t.id) === String(vObj.talukaId)) : null)
      || (vObj?.talukaName ? (talukas || []).find((t: any) => (t.name || '').toLowerCase().trim() === String(vObj.talukaName).toLowerCase().trim()) : null);

    const talukaName = vObj?.talukaName || matchedTaluka?.name;
    const districtId = vObj?.districtId || matchedTaluka?.districtId;
    const matchedDist = districtId
      ? (districts || []).find((d: any) => String(d.id) === String(districtId))
      : null;
    const stateId = vObj?.stateId || matchedTaluka?.stateId || matchedDist?.stateId;

    setFormData((prev: any) => ({
      ...prev,
      village: vObj?.name || vName || prev.village,
      taluka: talukaName || prev.taluka,
      // The voter roll's own state and district must not follow the address
      districtId: districtId && canEditDistrict ? String(districtId) : prev.districtId,
      stateId: stateId && canEditState ? String(stateId) : prev.stateId,
    }));
  }, [villages, talukas, districts, canEditState, canEditDistrict]);

  const handleSelectTaluka = React.useCallback((taluka: any) => {
    const tName = typeof taluka === 'string' ? taluka : (taluka?.name || taluka?.talukaName || '');
    let tObj: any = null;

    if (typeof taluka === 'object' && taluka !== null && (taluka.districtId || taluka.stateId)) {
      tObj = taluka;
    } else if (tName && tName.trim()) {
      tObj = (talukas || []).find(
        (t: any) => (t.name || '').toLowerCase().trim() === tName.toLowerCase().trim()
      );
    }

    const matchedDist = tObj?.districtId
      ? (districts || []).find((d: any) => String(d.id) === String(tObj.districtId))
      : null;
    const stateId = tObj?.stateId || matchedDist?.stateId;

    setFormData((prev: any) => ({
      ...prev,
      taluka: tObj?.name || tName || prev.taluka,
      districtId: tObj?.districtId && canEditDistrict ? String(tObj.districtId) : prev.districtId,
      stateId: stateId && canEditState ? String(stateId) : prev.stateId,
    }));
  }, [talukas, districts, canEditState, canEditDistrict]);

  // Only editable fields are checked, because the user cannot correct the others here
  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    const isChanged = (key: string) => formData[key] !== savedFormRef.current[key];

    // A saved voter may lack these or have an old wrong number, which must not stop the user from saving other changes
    if (!isEditing) {
      if (!formData.epicNo?.trim()) newErrors.epicNo = t('epicRequired');
      if (!formData.engFirstName?.trim()) newErrors.engFirstName = t('firstNameRequired');
      if (!formData.boothId) newErrors.boothId = t('boothRequired');
    }
    const rawMobile = String(formData.mobileNo ?? '').trim();
    const compactMobile = rawMobile.replace(/[\s\-()]/g, '');
    const mobileDigits = compactMobile.replace(/^\+/, '');
    const isValidMobile =
      /^\+?\d+$/.test(compactMobile) &&
      (mobileDigits.length === 10 ||
        (mobileDigits.length === 11 && mobileDigits.startsWith('0')) ||
        (mobileDigits.length === 12 && mobileDigits.startsWith('91')) ||
        (mobileDigits.length === 13 && (mobileDigits.startsWith('091') || mobileDigits.startsWith('910'))) ||
        (mobileDigits.length === 14 && mobileDigits.startsWith('0091')));
    if (
      canEditField('mobileNo') &&
      isChanged('mobileNo') &&
      rawMobile &&
      !isValidMobile
    ) {
      newErrors.mobileNo = t('invalidMobile');
    }
    const emailValue = String(formData.email ?? '').trim();
    if (
      canEditField('email') &&
      isChanged('email') &&
      emailValue &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue)
    ) {
      newErrors.email = t('invalidEmail');
    }

    setErrors(newErrors);
    if (Object.keys(newErrors).length === 0) return true;

    // Open the section with the first error, so the marked field is on screen
    const firstError = sections.find((key) => SECTION_FIELDS[key].some((field) => newErrors[field]));
    if (firstError) showSection(firstError);
    return false;
  };

  // Voters the server unlinks when this voter stops being their family head or influencer
  const getVotersToUnlink = (): number => {
    if (!isEditing) return 0;
    const changes = buildVoterChanges(formData, savedFormRef.current, fieldAccess);
    const members = changes.isFamilyInfluencer === false ? Number(voterMeta?.familyInfluencedCount) || 0 : 0;
    const followers = changes.socialInfluencerScope === null ? Number(voterMeta?.socialInfluencedCount) || 0 : 0;
    return members + followers;
  };

  const handleSavePress = () => {
    if (!isEditing && !canCreateVoter && access?.role === 'volunteer') {
      toast.error(t('volunteerRegisterNotAllowed'));
      return;
    }

    if (!validateForm()) {
      toast.error(t('fixValidationErrors'));
      return;
    }

    const count = getVotersToUnlink();
    if (count > 0) {
      setUnlinkCount(count);
      return;
    }
    saveVoter();
  };

  const saveVoter = async () => {
    setUnlinkCount(0);
    setSubmitting(true);
    try {
      const { socialInfluencerId, ...voterFields } = isEditing
        ? buildVoterChanges(formData, savedFormRef.current, fieldAccess)
        : buildVoterPayload(formData);

      // The voter save only accepts leaders who are voters. A leader from outside the
      // voter list is linked through the influencer endpoint.
      const usesExternalLeader =
        socialInfluencerId !== undefined &&
        (voterMeta?.socialInfluencerEpic === EXTERNAL_EPIC ||
          socialInfluencers.some((item) => item.isExternal && String(item.id) === String(socialInfluencerId)));
      const linkLeader = (voterId: string) =>
        dispatch(
          bulkAssignInfluencerAction({
            influencerId: socialInfluencerId,
            influencerType: 'social',
            voterIds: [voterId],
          })
        ).catch((error: any) => {
          toast.error(error?.response?.data?.message || t('influencerLinkFailed'));
          throw error;
        });

      if (!usesExternalLeader && socialInfluencerId !== undefined) {
        voterFields.socialInfluencerId = socialInfluencerId;
      }

      if (isEditing) {
        if (usesExternalLeader) await linkLeader(existingVoter.id);
        if (Object.keys(voterFields).length > 0) {
          await dispatch(updateVoterAction({ id: existingVoter.id, ...voterFields }, t));
        } else if (usesExternalLeader) {
          await dispatch(fetchVoterByIdAction(existingVoter.id));
          toast.success(t('voterSaved'));
        }
      } else {
        const created = await dispatch(addVoterAction(voterFields, t));
        // The voter exists by now, so a failed link must not leave the form open to add it twice
        if (usesExternalLeader && created?.id) await linkLeader(created.id).catch(() => { });
      }
      setCanLeave(true);
    } catch (error) {
      console.error('Error saving voter:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const updateForm = (values: Record<string, any>) => setFormData((prev: any) => ({ ...prev, ...values }));

  const renderInfluencerChoice = (type: InfluencerType) => (
    <VoterInfluencerChoice
      t={t}
      type={type}
      theme={theme}
      formData={formData}
      setFormData={setFormData}
      loading={loadingInfluencers}
      searching={searchingInfluencers}
      onInfluencerCreated={(person) => setSocialInfluencers((prev) => [{ ...person, isExternal: true }, ...prev])}
      onSearch={handleSearchInfluencers}
      voter={isEditing ? voterMeta : undefined}
      people={type === 'family' ? familyInfluencers : socialInfluencers}
      onAddMembers={(memberType) => {
        setAssignModalType(memberType);
        setAssignModalOpen(true);
      }}
    />
  );

  const renderSection = (section: VoterFormSection) => {
    // The same field group can be split over two sections, each shows only its own fields
    const showsField = (key: string) => SECTION_FIELDS[section].includes(key) && canEditField(key);
    const fieldProps = { t, theme, errors, formData, setFormData, canEditField: showsField };

    const addressFields = (
      <VoterAddressFormSection
        {...fieldProps}
        rawVillages={villages}
        rawTalukas={talukas}
        sameAddress={sameAddress}
        setSameAddress={setSameAddress}
        talukaSuggestions={talukaSuggestions}
        villageSuggestions={villageSuggestions}
        onSearchVillages={handleSearchVillages}
        onSearchTalukas={handleSearchTalukas}
        onSelectVillage={handleSelectVillage}
        onSelectTaluka={handleSelectTaluka}
      />
    );
    const demographicFields = (
      <VoterDemographicsFormSection
        {...fieldProps}
        rawCastes={castes}
        rawReligions={religions}
        casteOptions={casteOptions}
        religionOptions={religionOptions}
        subcasteSuggestions={subcasteSuggestions}
        professionCategories={professionCategories}
        professions={professions}
        onSearchProfessions={handleSearchProfessions}
      />
    );

    switch (section) {
      case 'party':
        return (
          <AppDropdown
            value={formData.partyId}
            options={partyOptions}
            placeholder={t('partyNotDecided')}
            onSelect={(value) => updateForm({ partyId: value })}
          />
        );
      case 'influencer':
        return (
          <>
            {showsField('socialInfluencerId') && renderInfluencerChoice('social')}
            {showsField('tags') && (
              <VoterTagsField t={t} theme={theme} tags={formData.tags} onChange={(tags) => updateForm({ tags })} />
            )}
          </>
        );
      case 'contact':
        return <VoterContactFormSection {...fieldProps} />;
      case 'family':
        return (
          <>
            <VoterFamilyFormSection {...fieldProps} />
            {showsField('familyInfluencerId') && renderInfluencerChoice('family')}
            {addressFields}
          </>
        );
      case 'personal':
        return (
          <>
            <VoterIdentificationFormSection {...fieldProps} calculateAge={calculateAge} />
            {demographicFields}
          </>
        );
      case 'status':
      case 'voting':
        return (
          <VoterGeographyFormSection
            {...fieldProps}
            rawAcs={acs}
            rawPcs={pcs}
            rawDistricts={districts}
            rawBooths={booths}
            pcOptions={pcOptions}
            acOptions={acOptions}
            stateOptions={stateOptions}
            boothOptions={boothOptions}
            districtOptions={districtOptions}
          />
        );
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
      <VoterDetailTopBar
        t={t}
        theme={theme}
        onBack={() => navigation.goBack()}
        title={isEditing ? t('editVoterDetails') : t('registerNewVoter')}
      />

      <ScrollView
        isKeyboardAware
        ref={scrollViewRef}
        useThemeBackground={false}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <VoterEditHeader
          t={t}
          theme={theme}
          photo={formData.avatar}
          voter={isEditing ? voterMeta : undefined}
          onChangePhoto={canEditField('avatar') ? (avatar) => updateForm({ avatar }) : undefined}
        />

        {sections.map((key) => (
          <VoterFormAccordion
            key={key}
            theme={theme}
            icon={SECTIONS[key].icon}
            title={t(SECTIONS[key].label)}
            isOpen={openSection === key}
            hasError={SECTION_FIELDS[key].some((field) => errors[field])}
            onToggle={() => (openSection === key ? setOpenSection(null) : showSection(key))}
            onLayout={({ nativeEvent }) => handleSectionLayout(key, nativeEvent.layout.y)}
          >
            {renderSection(key)}
          </VoterFormAccordion>
        ))}
      </ScrollView>

      <View style={[styles.saveBar, { borderTopColor: theme.colors.border, paddingBottom: bottom + 12 }]}>
        <Button
          variant="primary"
          onPress={handleSavePress}
          loading={submitting}
          disabled={sections.length === 0}
          title={isEditing ? t('save') : t('saveVoter')}
        />
      </View>

      <ConfirmModal
        variant="warning"
        onConfirm={saveVoter}
        confirmText={t('save')}
        visible={unlinkCount > 0}
        title={t('unlinkVotersTitle')}
        onDismiss={() => setUnlinkCount(0)}
        message={`${t('votersToUnlink')}: ${unlinkCount}. ${t('unlinkVotersMessage')}`}
      />

      <ConfirmModal
        variant="warning"
        cancelText={t('keepEditing')}
        confirmText={t('leavePage')}
        title={t('unsavedChangesTitle')}
        message={t('unsavedChangesMessage')}
        onConfirm={() => {
          setStoppedAction(null);
          setCanLeave(true);
        }}
        onDismiss={() => {
          stoppedActionRef.current = null;
          setStoppedAction(null);
        }}
        visible={Boolean(stoppedAction) && !canLeave}
      />

      {/* Dedicated Influencer Member Assignment Modal */}
      {isEditing && voterMeta && assignModalOpen && (
        <InfluencerMemberAssignModal
          visible={assignModalOpen}
          onClose={() => setAssignModalOpen(false)}
          type={assignModalType}
          influencer={{
            id: voterMeta.id,
            name:
              [voterMeta.engFirstName, voterMeta.engMiddleName, voterMeta.engSurname].filter(Boolean).join(' ') ||
              voterMeta.engName ||
              voterMeta.name ||
              voterMeta.epicNo,
            epicNo: voterMeta.epicNo,
            boothId: voterMeta.boothId || formData.boothId,
            boothName: voterMeta.boothName,
            houseNo: voterMeta.houseNo || formData.houseNo,
            avatar: voterMeta.avatar,
            memberCount:
              assignModalType === 'family'
                ? voterMeta.familyInfluencedCount
                : voterMeta.socialInfluencedCount,
          }}
          onSuccess={() => {
            if (existingVoter?.id) {
              dispatch(fetchVoterByIdAction(existingVoter.id)).then((data: any) => {
                if (data) {
                  setVoterMeta(data);
                  // Linking members also marks this voter as head or influencer on the server
                  savedFormRef.current = {
                    ...savedFormRef.current,
                    isFamilyInfluencer: data.isFamilyInfluencer,
                    familyInfluencerId: data.familyInfluencerId || '',
                    socialInfluencerScope: data.socialInfluencerScope,
                  };
                }
              });
            }
          }}
        />
      )}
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
  saveBar: {
    paddingTop: 12,
    borderTopWidth: 1,
    paddingHorizontal: 16,
  },
});

export default AddEditVoterScreen;


