import React, { useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { listSize } from '../listTokens';
import { detailText } from '../detailTokens';
import { Theme } from '../../../constants/theme';
import { TranslationKeys } from '../../../languages/en';
import { SafeImage } from '../../../components/SafeImage';
import { MaterialDesignIcons } from '../../../components/MaterialDesignIcons';
import { InfluencerOption, VoterInfluencerPickerModal, influencerName, influencerDetails } from './VoterInfluencerPickerModal';

export type InfluencerType = 'family' | 'social';
type Role = 'follows' | 'is' | 'none';

interface VoterInfluencerChoiceProps {
  type: InfluencerType;
  formData: any;
  setFormData: React.Dispatch<React.SetStateAction<any>>;
  people: InfluencerOption[];
  loading: boolean;
  searching: boolean;
  /** The saved voter; leave out when adding a new one */
  voter?: any;
  t: (key: TranslationKeys) => string;
  theme: Theme;
  onAddMembers: (type: InfluencerType) => void;
  onSearch: (type: InfluencerType, text: string) => void;
  onInfluencerCreated: (person: InfluencerOption) => void;
}

const LABELS: Record<InfluencerType, Record<Role | 'choose' | 'add' | 'count', TranslationKeys>> = {
  social: {
    follows: 'followsInfluencer',
    is: 'isInfluencer',
    none: 'neither',
    choose: 'chooseInfluencer',
    add: 'manageSocialFollowers',
    count: 'votersFollowingNow',
  },
  family: {
    follows: 'hasFamilyHead',
    is: 'isFamilyHead',
    none: 'neither',
    choose: 'chooseFamilyHead',
    add: 'manageFamilyMembers',
    count: 'familyMembersLinked',
  },
};

/** One choice: the voter follows an influencer (or family head), is one, or neither. */
export const VoterInfluencerChoice: React.FC<VoterInfluencerChoiceProps> = ({
  type,
  formData,
  setFormData,
  people,
  loading,
  searching,
  voter,
  t,
  theme,
  onAddMembers,
  onSearch,
  onInfluencerCreated,
}) => {
  const isFamily = type === 'family';
  const labels = LABELS[type];
  const field = isFamily ? 'familyInfluencerId' : 'socialInfluencerId';
  const linkedId = formData[field] ? String(formData[field]) : '';
  const isInfluencer = isFamily ? Boolean(formData.isFamilyInfluencer) : Boolean(formData.socialInfluencerScope);

  const [pickerVisible, setPickerVisible] = useState(false);
  // "Follows" is chosen, but no person has been picked yet
  const [wantsLink, setWantsLink] = useState(false);
  // Brings the person back when the user returns to "follows" after trying another answer
  const lastLinkedId = useRef('');

  const role: Role = isInfluencer ? 'is' : linkedId || wantsLink ? 'follows' : 'none';

  const applyRole = (next: Role, personId = '') => {
    if (linkedId) lastLinkedId.current = linkedId;
    setFormData((prev: any) => ({
      ...prev,
      [field]: next === 'follows' ? personId : '',
      ...(isFamily
        ? { isFamilyInfluencer: next === 'is' }
        : { socialInfluencerScope: next === 'is' ? prev.socialInfluencerScope || 'booth' : null }),
    }));
    setWantsLink(next === 'follows');
  };

  const handleChooseRole = (next: Role) => {
    if (next === role) return;
    applyRole(next, lastLinkedId.current);
    if (next === 'follows' && !lastLinkedId.current && formData.boothId) setPickerVisible(true);
  };

  const savedName = isFamily ? voter?.familyInfluencerName : voter?.socialInfluencerName;
  const person = people.find((item) => String(item.id) === linkedId);
  const linkedName = person ? influencerName(person) : String(voter?.[field] ?? '') === linkedId ? savedName : '';
  const memberCount = (isFamily ? voter?.familyInfluencedCount : voter?.socialInfluencedCount) || 0;

  const renderFollows = () => {
    if (!formData.boothId) {
      return <Text style={[styles.note, { color: theme.colors.textSecondary }]}>{t('selectBoothFirst')}</Text>;
    }
    if (!linkedId) {
      return (
        <TouchableOpacity
          activeOpacity={0.8}
          accessibilityRole="button"
          onPress={() => setPickerVisible(true)}
          style={[styles.button, { backgroundColor: theme.colors.primary }]}
        >
          <Text style={styles.buttonText}>{t(labels.choose)}</Text>
        </TouchableOpacity>
      );
    }
    const details = person ? influencerDetails(person, t) : '';
    return (
      <View style={styles.personRow}>
        <SafeImage
          uri={person?.avatar}
          name={linkedName}
          style={styles.avatar}
          placeholderType="avatar"
          containerStyles={styles.avatar}
        />
        <View style={styles.flex1}>
          <Text style={[styles.personName, { color: theme.colors.text }]}>{linkedName}</Text>
          {Boolean(details) && (
            <Text style={[styles.personDetails, { color: theme.colors.textSecondary }]}>{details}</Text>
          )}
        </View>
        <TouchableOpacity
          style={styles.changeButton}
          accessibilityRole="button"
          onPress={() => setPickerVisible(true)}
        >
          <Text style={[styles.changeText, { color: theme.colors.primary }]}>{t('changeParty')}</Text>
        </TouchableOpacity>
      </View>
    );
  };

  const renderArea = (scope: 'booth' | 'ac', label: string) => {
    const isSelected = formData.socialInfluencerScope === scope;
    return (
      <TouchableOpacity
        activeOpacity={0.8}
        accessibilityRole="radio"
        accessibilityState={{ checked: isSelected }}
        onPress={() => setFormData((prev: any) => ({ ...prev, socialInfluencerScope: scope }))}
        style={[
          styles.area,
          {
            borderColor: isSelected ? theme.colors.primary : theme.colors.border,
            backgroundColor: isSelected ? theme.colors.primary + '15' : theme.colors.surface,
          },
        ]}
      >
        <Text style={[styles.areaText, { color: isSelected ? theme.colors.primary : theme.colors.text }]}>
          {label}
        </Text>
      </TouchableOpacity>
    );
  };

  const renderIs = () => (
    <View style={styles.isBody}>
      {!isFamily && (
        <>
          <Text style={[styles.personDetails, { color: theme.colors.textSecondary }]}>{t('influenceArea')}</Text>
          <View style={styles.areaRow}>
            {renderArea('booth', t('thisBooth'))}
            {renderArea('ac', t('influenceWholeArea'))}
          </View>
        </>
      )}
      {voter ? (
        <>
          <TouchableOpacity
            activeOpacity={0.8}
            accessibilityRole="button"
            onPress={() => onAddMembers(type)}
            style={[styles.button, { backgroundColor: theme.colors.primary }]}
          >
            <MaterialDesignIcons name="account-plus-outline" size={20} color="#FFFFFF" />
            <Text style={styles.buttonText}>{t(labels.add)}</Text>
          </TouchableOpacity>
          <Text style={[styles.personDetails, { color: theme.colors.textSecondary }]}>
            {t(labels.count)}: {memberCount}
          </Text>
        </>
      ) : (
        <Text style={[styles.personDetails, { color: theme.colors.textSecondary }]}>{t('saveVoterFirstToLink')}</Text>
      )}
    </View>
  );

  return (
    <View style={styles.options}>
      {(['follows', 'is', 'none'] as Role[]).map((option) => {
        const isSelected = option === role;
        return (
          <View
            key={option}
            style={[styles.option, { borderColor: isSelected ? theme.colors.primary : theme.colors.border }]}
          >
            <TouchableOpacity
              activeOpacity={0.7}
              style={styles.optionRow}
              accessibilityRole="radio"
              accessibilityState={{ checked: isSelected }}
              onPress={() => handleChooseRole(option)}
            >
              <View
                style={[
                  styles.radio,
                  { borderColor: isSelected ? theme.colors.primary : theme.colors.textSecondary },
                  isSelected && styles.radioSelected,
                ]}
              />
              <Text style={[styles.optionText, { color: theme.colors.text }]}>{t(labels[option])}</Text>
            </TouchableOpacity>
            {isSelected && option === 'follows' && renderFollows()}
            {isSelected && option === 'is' && renderIs()}
          </View>
        );
      })}

      <VoterInfluencerPickerModal
        t={t}
        theme={theme}
        people={people}
        loading={loading}
        searching={searching}
        boothId={formData.boothId}
        selectedId={linkedId}
        title={t(labels.choose)}
        visible={pickerVisible}
        emptyText={t(isFamily ? 'noFamilyHeadInBooth' : 'noInfluencerInBooth')}
        onSearch={(text) => onSearch(type, text)}
        onClose={() => setPickerVisible(false)}
        onSelect={(id) => {
          applyRole('follows', id);
          setPickerVisible(false);
        }}
        onCreated={
          isFamily
            ? undefined
            : (created) => {
                onInfluencerCreated(created);
                applyRole('follows', String(created.id));
                setPickerVisible(false);
              }
        }
        onRemove={() => {
          applyRole('none');
          lastLinkedId.current = '';
          setPickerVisible(false);
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  flex1: {
    flex: 1,
  },
  options: {
    gap: 8,
    marginBottom: 8,
  },
  option: {
    borderWidth: 1,
    paddingHorizontal: 12,
    borderRadius: listSize.radius,
  },
  optionRow: {
    gap: 12,
    minHeight: 48,
    alignItems: 'center',
    flexDirection: 'row',
  },
  radio: {
    width: 20,
    height: 20,
    borderWidth: 2,
    borderRadius: 10,
  },
  radioSelected: {
    borderWidth: 6,
  },
  optionText: {
    ...detailText.name,
    flex: 1,
  },
  note: {
    ...detailText.body,
    marginBottom: 12,
  },
  personRow: {
    gap: 12,
    marginBottom: 8,
    alignItems: 'center',
    flexDirection: 'row',
  },
  avatar: {
    width: listSize.control,
    height: listSize.control,
    borderRadius: listSize.control / 2,
  },
  personName: detailText.name,
  personDetails: detailText.caption,
  changeButton: {
    minHeight: 44,
    paddingHorizontal: 4,
    justifyContent: 'center',
  },
  changeText: detailText.bodyStrong,
  isBody: {
    gap: 8,
    marginBottom: 12,
  },
  areaRow: {
    gap: 8,
    flexDirection: 'row',
  },
  area: {
    flex: 1,
    padding: 8,
    minHeight: 44,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: listSize.radius,
  },
  areaText: {
    ...detailText.bodyStrong,
    textAlign: 'center',
  },
  button: {
    gap: 8,
    minHeight: 44,
    marginBottom: 4,
    paddingHorizontal: 12,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    borderRadius: listSize.radius,
  },
  buttonText: {
    ...detailText.bodyStrong,
    flexShrink: 1,
    color: '#FFFFFF',
  },
});
