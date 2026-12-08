import React from 'react';
import { View, Text, StyleSheet, Switch, TouchableOpacity } from 'react-native';
import { AppDropdown, DropdownOption } from '../../../components/AppDropdown';
import { MaterialDesignIcons } from '../../../components/MaterialDesignIcons';
import { FontFamily } from '../../../utils/typography';
import { rfValue } from '../../../utils/responsive';
import { Theme } from '../../../constants/theme';
import { getVoterTagOptions } from '../../../constants/dropdownOptions';

export interface VoterInfluencerFormSectionProps {
  formData: any;
  setFormData: React.Dispatch<React.SetStateAction<any>>;
  partyOptions: DropdownOption[];
  familyInfluencerOptions: DropdownOption[];
  socialInfluencerOptions: DropdownOption[];
  loadingInfluencers?: boolean;
  t: (key: any) => string;
  theme: Theme;
  canManageFamily: boolean;
  canEditInclination: boolean;
  isEditMode: boolean;
  voterMeta?: any;
  onOpenAssignModal?: (type: 'family' | 'social') => void;
}

export const VoterInfluencerFormSection: React.FC<VoterInfluencerFormSectionProps> = ({
  formData,
  setFormData,
  partyOptions,
  familyInfluencerOptions,
  socialInfluencerOptions,
  loadingInfluencers = false,
  t,
  theme,
  canManageFamily,
  canEditInclination,
  isEditMode,
  voterMeta,
  onOpenAssignModal,
}) => {
  const handleFamilyInfluencerToggle = (value: boolean) => {
    setFormData((prev: any) => ({
      ...prev,
      isFamilyInfluencer: value,
      // If designated as family head, cannot be linked under another head
      familyInfluencerId: value ? '' : prev.familyInfluencerId,
    }));
  };

  const handleSocialInfluencerToggle = (value: boolean) => {
    setFormData((prev: any) => ({
      ...prev,
      socialInfluencerScope: value ? (prev.socialInfluencerScope || 'booth') : null,
    }));
  };

  const handleUnlinkFamily = () => {
    setFormData((prev: any) => ({
      ...prev,
      familyInfluencerId: '',
    }));
  };

  const handleUnlinkSocial = () => {
    setFormData((prev: any) => ({
      ...prev,
      socialInfluencerId: '',
    }));
  };

  return (
    <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
      {/* Title */}
      <View style={styles.titleRow}>
        <View style={[styles.titleIconBox, { backgroundColor: theme.colors.primary + '15' }]}>
          <MaterialDesignIcons name="account-group-outline" size={18} color={theme.colors.primary} />
        </View>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          {t('influencerStatus') || 'Party Affiliation & Influencer Networks'}
        </Text>
      </View>
      <View>

        {/* Political Party Selection */}
        <View style={styles.inputContainer}>
          <AppDropdown
            label={t('selectParty') || 'Political Party Affiliation'}
            placeholder={t('selectParty') || 'Select Supporting Party'}
            icon="flag-outline"
            value={formData.partyId}
            options={partyOptions}
            disabled={!canEditInclination}
            searchable={true}
            clearable={true}
            onClear={() => setFormData((prev: any) => ({ ...prev, partyId: '' }))}
            onSelect={(val) => {
              setFormData((prev: any) => ({ ...prev, partyId: val }));
            }}
          />
          {!canEditInclination && (
            <Text style={[styles.permissionHint, { color: theme.colors.textSecondary }]}>
              {t('permissionPartyRequired') || 'Permission required to edit party affiliation'}
            </Text>
          )}
        </View>

        {/* Family Network & Household Influencer Card */}
        <View
          style={[
            styles.subCard,
            {
              backgroundColor: formData.isFamilyInfluencer
                ? theme.colors.primary + '0A'
                : theme.colors.background,
              borderColor: formData.isFamilyInfluencer
                ? theme.colors.primary + '30'
                : theme.colors.border,
            },
          ]}
        >
          <View style={styles.subCardHeader}>
            <View style={styles.subCardTitleRow}>
              <MaterialDesignIcons
                name="crown-outline"
                size={18}
                color={formData.isFamilyInfluencer ? theme.colors.primary : theme.colors.textSecondary}
              />
              <View style={styles.subCardTitleTexts}>
                <Text style={[styles.subCardTitle, { color: theme.colors.text }]}>
                  {t('familyInfluencer') || 'Family Network'}
                </Text>
                <Text style={[styles.subCardSubtitle, { color: theme.colors.textSecondary }]}>
                  {t('influencesHousehold') || 'Household mapping & leadership'}
                </Text>
              </View>
            </View>

            {/* Toggle Switch */}
            <Switch
              value={Boolean(formData.isFamilyInfluencer)}
              onValueChange={handleFamilyInfluencerToggle}
              disabled={!canManageFamily}
              trackColor={{ false: theme.colors.border, true: theme.colors.primary + '80' }}
              thumbColor={formData.isFamilyInfluencer ? theme.colors.primary : '#f4f3f4'}
            />
          </View>

          {/* State 1: Marked as Family Influencer */}
          {formData.isFamilyInfluencer ? (
            <View style={styles.stateContainer}>
              <View
                style={[
                  styles.infoBadgeBox,
                  { backgroundColor: theme.colors.primary + '15', borderColor: theme.colors.primary + '30' },
                ]}
              >
                <View style={styles.infoBadgeTop}>
                  <Text style={[styles.badgeLabel, { color: theme.colors.primary }]}>
                    {t('designatedFamilyHead') || 'Designated Head of Household'}
                  </Text>
                  {isEditMode && voterMeta?.familyInfluencedCount !== undefined && (
                    <View style={[styles.countBadge, { backgroundColor: theme.colors.primary }]}>
                      <Text style={styles.countBadgeText}>
                        {voterMeta.familyInfluencedCount} {t('votersCount') || 'voters'}
                      </Text>
                    </View>
                  )}
                </View>
                <Text style={[styles.badgeDescription, { color: theme.colors.text }]}>
                  {isEditMode && Number(voterMeta?.familyInfluencedCount) > 0
                    ? `${t('influencesVoters') || 'Influences'} ${voterMeta.familyInfluencedCount} ${t('votersCount') || 'voters'} in this household.`
                    : t('familyHeadDescription') || 'Head of household. Family members can be linked under this voter.'}
                </Text>
              </View>

              {/* Action to Manage Members */}
              {isEditMode ? (
                <TouchableOpacity
                  style={[styles.manageMembersBtn, { backgroundColor: theme.colors.primary }]}
                  onPress={() => onOpenAssignModal?.('family')}
                  disabled={!canManageFamily}
                  activeOpacity={0.8}
                >
                  <MaterialDesignIcons name="account-plus-outline" size={18} color="#FFFFFF" />
                  <Text style={styles.manageMembersBtnText}>
                    {t('manageFamilyMembers') || 'Manage Family Members'} ({voterMeta?.familyInfluencedCount || 0})
                  </Text>
                </TouchableOpacity>
              ) : (
                <Text style={[styles.saveFirstNotice, { color: theme.colors.primary }]}>
                  {t('saveVoterFirstToLink') ||
                    'Save this voter first to start linking family members via the candidate assignment modal.'}
                </Text>
              )}
            </View>
          ) : (
            /* State 2: Can link under existing Family Head */
            <View style={styles.linkContainer}>
              <View style={styles.dropdownWithAction}>
                <View style={styles.flex1}>
                  <AppDropdown
                    label={t('linkFamilyHead') || 'Link Under Family Head'}
                    placeholder={
                      loadingInfluencers
                        ? t('loadingInfluencers') || 'Loading influencers...'
                        : familyInfluencerOptions.length > 0
                          ? t('linkFamilyHead')
                          : t('noInfluencersAvailable')
                    }
                    icon="account-tie-outline"
                    value={formData.familyInfluencerId}
                    options={familyInfluencerOptions}
                    disabled={!canManageFamily || familyInfluencerOptions.length === 0}
                    searchable={true}
                    onSelect={(val) => {
                      setFormData((prev: any) => ({ ...prev, familyInfluencerId: val }));
                    }}
                  />
                </View>
                {Boolean(formData.familyInfluencerId) && canManageFamily && (
                  <TouchableOpacity
                    style={[styles.unlinkButton, { borderColor: theme.colors.error || '#EF4444' }]}
                    onPress={handleUnlinkFamily}
                  >
                    <MaterialDesignIcons name="link-off" size={16} color={theme.colors.error || '#EF4444'} />
                    <Text style={[styles.unlinkText, { color: theme.colors.error || '#EF4444' }]}>
                      {t('unlink') || 'Unlink'}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )}
        </View>

        {/* Community & Social Leader Card */}
        <View
          style={[
            styles.subCard,
            {
              backgroundColor: formData.socialInfluencerScope
                ? theme.colors.primary + '0A'
                : theme.colors.background,
              borderColor: formData.socialInfluencerScope
                ? theme.colors.primary + '30'
                : theme.colors.border,
            },
          ]}
        >
          <View style={styles.subCardHeader}>
            <View style={styles.subCardTitleRow}>
              <MaterialDesignIcons
                name="star-circle-outline"
                size={18}
                color={formData.socialInfluencerScope ? theme.colors.primary : theme.colors.textSecondary}
              />
              <View style={styles.subCardTitleTexts}>
                <Text style={[styles.subCardTitle, { color: theme.colors.text }]}>
                  {t('designatedSocialLeader') || 'Community Leader'}
                </Text>
                <Text style={[styles.subCardSubtitle, { color: theme.colors.textSecondary }]}>
                  {t('isSocialLeaderToggle') || 'Mark community leaders and influencers'}
                </Text>
              </View>
            </View>

            {/* Toggle Switch */}
            <Switch
              value={Boolean(formData.socialInfluencerScope)}
              onValueChange={handleSocialInfluencerToggle}
              disabled={!canManageFamily}
              trackColor={{ false: theme.colors.border, true: theme.colors.primary + '80' }}
              thumbColor={formData.socialInfluencerScope ? theme.colors.primary : '#f4f3f4'}
            />
          </View>

          {formData.socialInfluencerScope ? (
            <View style={styles.stateContainer}>
              <View
                style={[
                  styles.infoBadgeBox,
                  { backgroundColor: theme.colors.primary + '15', borderColor: theme.colors.primary + '30' },
                ]}
              >
                <View style={styles.infoBadgeTop}>
                  <Text style={[styles.badgeLabel, { color: theme.colors.primary }]}>
                    {t('designatedSocialLeader') || 'Community Leader'}
                  </Text>
                  {isEditMode && voterMeta?.socialInfluencedCount !== undefined && (
                    <View style={[styles.countBadge, { backgroundColor: theme.colors.primary }]}>
                      <Text style={styles.countBadgeText}>
                        {voterMeta.socialInfluencedCount} {t('votersCount') || 'voters'}
                      </Text>
                    </View>
                  )}
                </View>
                <Text style={[styles.badgeDescription, { color: theme.colors.text }]}>
                  {isEditMode && Number(voterMeta?.socialInfluencedCount) > 0
                    ? `${t('influencesVoters') || 'Influences'} ${voterMeta.socialInfluencedCount} ${t('votersCount') || 'voters'} across this community.`
                    : t('socialLeaderDescription') || 'Community leader. Other voters can be mapped under this influencer.'}
                </Text>
              </View>

              {/* AC-Wise Scope Toggle */}
              <View
                  style={[
                    styles.subCardHeader,
                    {
                      paddingVertical: 8,
                      paddingHorizontal: 10,
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: formData.socialInfluencerScope === 'ac' ? '#6366F150' : theme.colors.border,
                      backgroundColor: formData.socialInfluencerScope === 'ac' ? '#6366F112' : theme.colors.surface,
                    },
                  ]}
                >
                  <View style={styles.subCardTitleRow}>
                    <MaterialDesignIcons
                      name="earth"
                      size={16}
                      color={formData.socialInfluencerScope === 'ac' ? '#4F46E5' : theme.colors.textSecondary}
                    />
                    <View style={styles.subCardTitleTexts}>
                      <Text style={[styles.subCardTitle, { color: theme.colors.text, fontSize: 12 }]}>
                        {t('acWiseSocialInfluencer')}
                      </Text>
                      <Text style={[styles.subCardSubtitle, { color: theme.colors.textSecondary, fontSize: 11 }]}>
                        {t('acWiseSocialDesc')}
                      </Text>
                    </View>
                  </View>
                  <Switch
                    value={formData.socialInfluencerScope === 'ac'}
                    onValueChange={(val) =>
                      setFormData((prev: any) => ({ ...prev, socialInfluencerScope: val ? 'ac' : 'booth' }))
                    }
                    disabled={!canManageFamily}
                    trackColor={{ false: theme.colors.border, true: '#6366F180' }}
                    thumbColor={formData.socialInfluencerScope === 'ac' ? '#4F46E5' : '#f4f3f4'}
                  />
                </View>

              {/* Action to Manage Followers */}
              {isEditMode ? (
                <TouchableOpacity
                  style={[styles.manageMembersBtn, { backgroundColor: theme.colors.primary }]}
                  onPress={() => onOpenAssignModal?.('social')}
                  disabled={!canManageFamily}
                  activeOpacity={0.8}
                >
                  <MaterialDesignIcons name="account-multiple-plus-outline" size={18} color="#FFFFFF" />
                  <Text style={styles.manageMembersBtnText}>
                    {t('manageSocialFollowers') || 'Manage Community Network'} ({voterMeta?.socialInfluencedCount || 0})
                  </Text>
                </TouchableOpacity>
              ) : (
                <Text style={[styles.saveFirstNotice, { color: theme.colors.primary }]}>
                  {t('saveVoterFirstToLinkSocial') ||
                    'Save this voter first to start linking followers via the candidate assignment modal.'}
                </Text>
              )}
            </View>
          ) : (
            <View style={styles.linkContainer}>
              <View style={styles.dropdownWithAction}>
                <View style={styles.flex1}>
                  <AppDropdown
                    label={t('linkSocialLeader') || 'Link Under Social Leader'}
                    placeholder={
                      loadingInfluencers
                        ? t('loadingLeaders') || 'Loading leaders...'
                        : socialInfluencerOptions.length > 0
                          ? t('linkSocialLeader')
                          : t('noInfluencersAvailable')
                    }
                    icon="account-star-outline"
                    value={formData.socialInfluencerId}
                    options={socialInfluencerOptions}
                    disabled={!canManageFamily || socialInfluencerOptions.length === 0}
                    searchable={true}
                    onSelect={(val) => {
                      setFormData((prev: any) => ({ ...prev, socialInfluencerId: val }));
                    }}
                  />
                </View>
                {Boolean(formData.socialInfluencerId) && canManageFamily && (
                  <TouchableOpacity
                    style={[styles.unlinkButton, { borderColor: theme.colors.error || '#EF4444' }]}
                    onPress={handleUnlinkSocial}
                  >
                    <MaterialDesignIcons name="link-off" size={16} color={theme.colors.error || '#EF4444'} />
                    <Text style={[styles.unlinkText, { color: theme.colors.error || '#EF4444' }]}>
                      {t('unlink') || 'Unlink'}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )}
        </View>

        {!canManageFamily && (
          <Text style={[styles.permissionHint, { color: theme.colors.textSecondary }]}>
            {t('permissionInfluencersRequired') || 'Permission required to manage family and social influencer links'}
          </Text>
        )}
      </View>

      {/* Voter Tags (Booth Team, Village Leader) */}
      <View style={[styles.tagsSection, { borderTopColor: theme.colors.border }]}>
        <Text style={[styles.tagsSectionTitle, { color: theme.colors.text }]}>
          {t('voterTags')}
        </Text>
        <View style={styles.tagsChipsRow}>
          {getVoterTagOptions(t).map((opt) => {
            const selectedTags: string[] = Array.isArray(formData.tags) ? formData.tags : [];
            const isSelected = selectedTags.includes(opt.id);
            return (
              <TouchableOpacity
                key={opt.id}
                activeOpacity={0.75}
                onPress={() => {
                  setFormData((prev: any) => {
                    const current: string[] = Array.isArray(prev.tags) ? prev.tags : [];
                    const next = current.includes(opt.id)
                      ? current.filter((tagId) => tagId !== opt.id)
                      : [...current, opt.id];
                    return { ...prev, tags: next };
                  });
                }}
                style={[
                  styles.tagChip,
                  {
                    backgroundColor: isSelected ? theme.colors.primary + '15' : theme.colors.background,
                    borderColor: isSelected ? theme.colors.primary : theme.colors.border,
                  },
                ]}
              >
                <MaterialDesignIcons
                  name={isSelected ? 'check-circle' : (opt.icon as any) || 'tag-outline'}
                  size={16}
                  color={isSelected ? theme.colors.primary : theme.colors.textSecondary}
                />
                <Text
                  style={[
                    styles.tagChipText,
                    { color: isSelected ? theme.colors.primary : theme.colors.text },
                  ]}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  titleIconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  sectionTitle: {
    fontSize: rfValue(15),
    fontFamily: FontFamily.bodyBold,
  },
  inputContainer: {
  },
  permissionHint: {
    fontSize: rfValue(11),
    fontFamily: FontFamily.body,
    marginTop: 4,
    fontStyle: 'italic',
  },
  subCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    marginBottom: 12,
  },
  subCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  subCardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  subCardTitleTexts: {
    marginLeft: 8,
    flex: 1,
  },
  subCardTitle: {
    fontSize: rfValue(13),
    fontFamily: FontFamily.bodyBold,
  },
  subCardSubtitle: {
    fontSize: rfValue(11),
    fontFamily: FontFamily.body,
    marginTop: 1,
  },
  infoBadgeBox: {
    marginTop: 12,
    borderRadius: 10,
    borderWidth: 1,
    padding: 10,
  },
  infoBadgeTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  badgeLabel: {
    fontSize: rfValue(11),
    fontFamily: FontFamily.bold,
    textTransform: 'uppercase',
  },
  countBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  countBadgeText: {
    color: '#FFFFFF',
    fontSize: rfValue(10),
    fontFamily: FontFamily.bold,
  },
  badgeDescription: {
    fontSize: rfValue(11),
    fontFamily: FontFamily.body,
    lineHeight: 16,
  },
  linkContainer: {
    marginTop: 12,
  },
  dropdownWithAction: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  flex1: {
    flex: 1,
  },
  unlinkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 12,
    gap: 4,
  },
  unlinkText: {
    fontSize: rfValue(12),
    fontFamily: FontFamily.medium,
  },
  stateContainer: {
    marginTop: 4,
  },
  manageMembersBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    marginTop: 10,
    gap: 8,
  },
  manageMembersBtnText: {
    color: '#FFFFFF',
    fontSize: rfValue(12),
    fontFamily: FontFamily.bodyBold,
  },
  saveFirstNotice: {
    fontSize: rfValue(11),
    fontFamily: FontFamily.body,
    fontStyle: 'italic',
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 8,
  },
  tagsSection: {
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
  },
  tagsSectionTitle: {
    fontSize: rfValue(13),
    fontFamily: FontFamily.bodyBold,
    marginBottom: 10,
  },
  tagsChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  tagChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    gap: 6,
  },
  tagChipText: {
    fontSize: rfValue(12),
    fontFamily: FontFamily.medium,
  },
});
