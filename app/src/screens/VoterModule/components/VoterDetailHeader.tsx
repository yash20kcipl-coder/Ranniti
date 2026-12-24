import React, { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Theme } from '../../../constants/theme';
import { listSize } from '../listTokens';
import { detailText } from '../detailTokens';
import { TranslationKeys } from '../../../languages/en';
import { Voter } from '../../../store/reducers/voters';
import { SafeImage } from '../../../components/SafeImage';
import { openPhoneDialer } from '../../../utils/linkingUtils';
import { formatPhoneNumber } from '../../../utils/phoneUtils';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { WhatsAppTemplatePickerModal } from './WhatsAppTemplatePickerModal';
import { Phone, MessageSquare } from 'lucide-react-native';
import { MaterialDesignIcons } from '../../../components/MaterialDesignIcons';
import { logVolunteerInteractionAction } from '../../../store/actions/voters';

interface VoterDetailHeaderProps {
  voter: Voter;
  t: (key: TranslationKeys) => string;
  theme: Theme;
  onAddMobile?: () => void;
}

export const RELATION_LABELS: Record<string, TranslationKeys> = {
  Father: 'relationFather',
  Husband: 'relationHusband',
  Mother: 'relationMother',
};

export const GENDER_LABELS: Record<string, TranslationKeys> = {
  Male: 'voterMale',
  Female: 'voterFemale',
  Other: 'other',
};

export const VoterDetailHeader: React.FC<VoterDetailHeaderProps> = ({ voter, t, theme, onAddMobile }) => {
  const dispatch = useDispatch<any>();
  const [templateChannel, setTemplateChannel] = useState<'whatsapp' | 'sms'>('whatsapp');
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);

  const nativeName = voter.hindiName || voter.name;
  const displayName = voter.englishName || nativeName;
  const mobile = voter.mobile;
  const genderKey = GENDER_LABELS[voter.gender];
  const isShifted =
    Boolean(voter.isShifted) ||
    String(voter.status || '').toUpperCase() === 'SHIFTED' ||
    Boolean(voter.migratedTo);

  const genderAndAge = [
    genderKey ? t(genderKey) : voter.gender,
    voter.age ? `${voter.age} ${t('ageYears')}` : '',
  ]
    .filter(Boolean)
    .join(', ');

  const flags = [
    voter.isDead && { icon: 'alert-circle', color: '#DC2626', text: t('deceased') },
    isShifted && {
      icon: 'signpost',
      color: '#B45309',
      text: voter.migratedTo ? `${t('shifted')}: ${voter.migratedTo}` : t('shifted'),
    },
    voter.tags?.includes('booth_team') && { icon: 'account-group', color: '#047857', text: t('boothTeam') },
    voter.tags?.includes('village_leader') && { icon: 'home-account', color: '#0369A1', text: t('villageLeader') },
  ].filter(Boolean) as { icon: string; color: string; text: string }[];

  const handleCall = () => {
    dispatch(logVolunteerInteractionAction({ voterId: voter.id, boothId: voter.boothId, activityType: 'call' }));
    openPhoneDialer(mobile);
  };

  const openTemplates = (channel: 'whatsapp' | 'sms') => {
    setTemplateChannel(channel);
    setIsTemplateModalOpen(true);
  };

  const contactButtons = [
    {
      key: 'call',
      label: t('call'),
      background: '#E8EEFD',
      onPress: handleCall,
      icon: <Phone {...({ size: listSize.icon, color: '#1E40AF' } as any)} />,
    },
    {
      key: 'whatsapp',
      label: t('whatsApp'),
      background: '#E3F6EA',
      onPress: () => openTemplates('whatsapp'),
      icon: <MaterialDesignIcons name="whatsapp" size={20} color="#157A3C" />,
    },
    {
      key: 'sms',
      label: t('sms'),
      background: '#F1EBFD',
      onPress: () => openTemplates('sms'),
      icon: <MessageSquare {...({ size: listSize.icon, color: '#6D28D9' } as any)} />,
    },
  ];

  return (
    <View>
      <View style={[styles.identityRow, { backgroundColor: theme.colors.header }]}>
        {/* Keeps the area above blue while pulling down to refresh */}
        <View style={[styles.pullArea, { backgroundColor: theme.colors.header }]} />
        <SafeImage
          name={displayName}
          style={styles.avatar}
          placeholderType="avatar"
          uri={voter.image}
          containerStyles={styles.avatar}
        />
        <View style={styles.identity}>
          <Text style={styles.name}>{displayName}</Text>
          {nativeName !== displayName && <Text style={styles.meta}>{nativeName}</Text>}
          <Text style={styles.meta}>{genderAndAge}</Text>
        </View>
      </View>

      <View style={[styles.contact, { borderBottomColor: theme.colors.border }]}>
        {flags.length > 0 && (
          <View style={styles.flags}>
            {flags.map((flag) => (
              <View key={flag.icon} style={styles.flag}>
                <MaterialDesignIcons name={flag.icon} size={listSize.icon} color={flag.color} />
                <Text style={[styles.flagText, { color: flag.color }]}>{flag.text}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={styles.contactRow}>
          {mobile ? (
            <>
              <Text style={[styles.mobile, { color: theme.colors.text }]} selectable>
                {formatPhoneNumber(mobile)}
              </Text>
              {contactButtons.map((button) => (
                <TouchableOpacity
                  key={button.key}
                  activeOpacity={0.7}
                  onPress={button.onPress}
                  accessibilityRole="button"
                  accessibilityLabel={button.label}
                  style={[styles.contactBtn, { backgroundColor: button.background }]}
                >
                  {button.icon}
                </TouchableOpacity>
              ))}
            </>
          ) : (
            <>
              <Text style={[styles.noMobile, { color: theme.colors.textSecondary }]}>{t('mobileNotAdded')}</Text>
              {onAddMobile && (
                <TouchableOpacity onPress={onAddMobile} style={styles.linkBtn} accessibilityRole="button">
                  <Text style={[styles.linkText, { color: theme.colors.primary }]}>{t('addMobileNumber')}</Text>
                </TouchableOpacity>
              )}
            </>
          )}
        </View>
      </View>

      <WhatsAppTemplatePickerModal
        voter={voter}
        visible={isTemplateModalOpen}
        initialChannel={templateChannel}
        onClose={() => setIsTemplateModalOpen(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  identityRow: {
    gap: 12,
    paddingTop: 8,
    paddingBottom: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  pullArea: {
    left: 0,
    right: 0,
    top: -600,
    height: 600,
    position: 'absolute',
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  identity: {
    flex: 1,
  },
  name: {
    ...detailText.name,
    color: '#FFFFFF',
  },
  meta: {
    ...detailText.body,
    color: '#D3DDFA',
  },
  contact: {
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  flags: {
    rowGap: 4,
    columnGap: 16,
    flexWrap: 'wrap',
    flexDirection: 'row',
  },
  flag: {
    gap: 6,
    alignItems: 'center',
    flexDirection: 'row',
  },
  flagText: {
    ...detailText.bodyStrong,
    flexShrink: 1,
  },
  contactRow: {
    gap: 8,
    alignItems: 'center',
    flexDirection: 'row',
    minHeight: listSize.control,
  },
  mobile: {
    ...detailText.name,
    flex: 1,
  },
  contactBtn: {
    width: listSize.control,
    height: listSize.control,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: listSize.radius,
  },
  noMobile: {
    ...detailText.body,
    flex: 1,
  },
  linkBtn: {
    justifyContent: 'center',
    minHeight: listSize.control,
  },
  linkText: detailText.bodyStrong,
});
