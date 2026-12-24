import React, { memo } from 'react';
import { useDispatch } from 'react-redux';
import { listSize } from '../listTokens';
import { voterListStyles } from '../styles';
import { Voter } from '../../../store/reducers/voters';
import { SCREENS } from '../../../navigation/constants';
import { TranslationKeys } from '../../../languages/en';
import { useNavigation } from '@react-navigation/native';
import { useAppTheme } from '../../../hooks/useAppTheme';
import { SafeImage } from '../../../components/SafeImage';
import { MaterialDesignIcons } from '../../../components/MaterialDesignIcons';
import { View, Text, TouchableOpacity } from 'react-native';
import { logVolunteerInteractionAction } from '../../../store/actions/voters';
import { openPhoneDialer, openWhatsAppChat, openSmsComposer } from '../../../utils/linkingUtils';
import { Phone, MessageSquare, CheckCircle2, Circle, CheckSquare, Square, ArrowLeftRight, Pencil } from 'lucide-react-native';

export interface VoterCardProps {
  voter: Voter | any;
  canEdit?: boolean;
  canEditParty?: boolean;
  partyLogo?: string;
  t: (key: TranslationKeys) => string;
  onSelectParty?: (voterId: string) => void;
  onWhatsAppPress?: (voter: any) => void;
  onSmsPress?: (voter: any) => void;
  // Election Poll Day mode props
  onToggleVote?: (voter: any) => void;
  // Multi-select mode props
  selectionMode?: boolean;
  isSelected?: boolean;
  onToggleSelect?: (voterId: string) => void;
}

export const VoterCard: React.FC<VoterCardProps> = memo(({
  voter,
  canEdit = false,
  canEditParty = true,
  partyLogo,
  onSelectParty,
  onWhatsAppPress,
  onSmsPress,
  onToggleVote,
  selectionMode = false,
  isSelected = false,
  onToggleSelect,
  t,
}) => {
  const dispatch = useDispatch();
  const navigation = useNavigation<any>();
  const { styles } = useAppTheme<ReturnType<typeof voterListStyles>>(voterListStyles);

  const hindiName = voter.hindiName || voter.name || '';
  const englishName = voter.englishName || voter.engName || '';
  const voterMobile = voter.mobile || voter.mobileNo || '';
  const hasVoted = Boolean(voter.hasVoted ?? voter.isVoted);

  const partyShortName = voter.partyAbbreviation || voter.supportingParty;
  const isUndecided =
    !partyShortName ||
    String(partyShortName).trim().toLowerCase() === 'undecided';

  const partyContent = (
    <>
      {!isUndecided && partyLogo ? (
        <SafeImage
          uri={partyLogo}
          name={partyShortName}
          resizeMode="contain"
          style={styles.partyLogo}
          containerStyles={styles.partyLogo}
        />
      ) : (
        <MaterialDesignIcons name="flag-variant-outline" size={listSize.icon} color="#64748B" />
      )}
      {!isUndecided && (
        <Text style={styles.partyText} numberOfLines={1}>{partyShortName}</Text>
      )}
    </>
  );

  const handleCall = () => {
    if (voter?.id) {
      dispatch(logVolunteerInteractionAction({ voterId: voter.id, boothId: voter.boothId, activityType: 'call' }) as any);
    }
    openPhoneDialer(voterMobile);
  };

  const handleWhatsApp = () => {
    if (onWhatsAppPress) {
      onWhatsAppPress(voter);
      return;
    }
    if (voter?.id) {
      dispatch(logVolunteerInteractionAction({ voterId: voter.id, boothId: voter.boothId, activityType: 'whatsapp' }) as any);
    }
    openWhatsAppChat(voterMobile, `Namaste ${englishName || hindiName}, greetings from Ranniti team.`);
  };

  const handleSms = () => {
    if (onSmsPress) {
      onSmsPress(voter);
      return;
    }
    if (voter?.id) {
      dispatch(logVolunteerInteractionAction({ voterId: voter.id, boothId: voter.boothId, activityType: 'sms' }) as any);
    }
    openSmsComposer(voterMobile, `Namaste ${englishName || hindiName}, greetings from Ranniti team.`);
  };

  const handleCardPress = () => {
    navigation.navigate(SCREENS.VOTER_DETAIL, { voter });
  };

  const handleEditPress = () => {
    navigation.navigate(SCREENS.ADD_EDIT_VOTER, { voter });
  };

  return (
    <View style={[styles.voterRow, Boolean(onToggleVote) && styles.voterCard, hasVoted && styles.voterCardVoted]}>
      {/* Top Header Row */}
      <View style={styles.cardHeader}>
        {selectionMode && (
          <TouchableOpacity
            hitSlop={10}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: isSelected }}
            accessibilityLabel={englishName || hindiName}
            onPress={() => onToggleSelect?.(voter.id)}
          >
            {isSelected ? (
              <CheckSquare {...({ size: listSize.icon, color: '#1E40AF' } as any)} />
            ) : (
              <Square {...({ size: listSize.icon, color: '#94A3B8' } as any)} />
            )}
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={styles.voterPressable}
          activeOpacity={0.7}
          onPress={() => {
            if (selectionMode && onToggleSelect) {
              onToggleSelect(voter.id);
            } else {
              handleCardPress();
            }
          }}
          onLongPress={() => {
            if (onToggleSelect) {
              onToggleSelect(voter.id);
            }
          }}
        >
          <SafeImage
            placeholderType="avatar"
            style={styles.avatar}
            textStyle={styles.avatarText}
            name={englishName || hindiName}
            uri={voter.image || voter.avatar}
            containerStyles={styles.avatar}
          />

          <View style={styles.voterInfo}>
            {/* Main Title: English Name + Shifted Icon */}
            <View style={styles.nameRow}>
              <Text style={styles.voterName} numberOfLines={1}>
                {englishName || hindiName}
              </Text>
              {(Boolean(voter.isShifted) || String(voter.status || '').toUpperCase() === 'SHIFTED' || Boolean(voter.migratedTo)) && (
                <ArrowLeftRight {...({ size: listSize.smallIcon, color: '#B45309' } as any)} />
              )}
            </View>

            {/* Subtitle: Hindi / Native Name */}
            {Boolean(hindiName && englishName && hindiName !== englishName) && (
              <Text style={styles.nativeName} numberOfLines={1}>
                {hindiName}
              </Text>
            )}

            {/* Matching contact saved in the phone book */}
            {Boolean(voter.phoneContactName) && (
              <Text style={styles.tagText} numberOfLines={1}>
                {t('savedInPhone')}: {voter.phoneContactName}
              </Text>
            )}

            {Array.isArray(voter.tags) && voter.tags.length > 0 && (
              <Text style={styles.tagText} numberOfLines={1}>
                {voter.tags
                  .map((tag: string) => (tag === 'booth_team' ? t('boothTeam') : t('villageLeader')))
                  .join(', ')}
              </Text>
            )}
          </View>
        </TouchableOpacity>

        {/* Supporting Party Button */}
        {voter.supportingParty ? (
          canEditParty && onSelectParty ? (
            <TouchableOpacity
              style={styles.partyTag}
              onPress={() => onSelectParty(voter.id)}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={partyShortName}
            >
              {partyContent}
            </TouchableOpacity>
          ) : (
            <View style={styles.partyTag} accessibilityLabel={partyShortName}>
              {partyContent}
            </View>
          )
        ) : null}
      </View>

      {/* Bottom Row: Quick Actions, Booth & Serial Number */}
      <View style={styles.bottomRow}>
        <View style={styles.actionsBar}>
          {Boolean(voterMobile) && (
            <>
              <TouchableOpacity
                hitSlop={4}
                style={[styles.contactBtn, { backgroundColor: '#E8EEFD' }]}
                onPress={handleCall}
                accessibilityRole="button"
                accessibilityLabel={t('call')}
                activeOpacity={0.7}
              >
                <Phone {...({ size: listSize.icon, color: "#1E40AF" } as any)} />
              </TouchableOpacity>

              <TouchableOpacity
                hitSlop={4}
                style={[styles.contactBtn, { backgroundColor: '#E3F6EA' }]}
                onPress={handleWhatsApp}
                accessibilityRole="button"
                accessibilityLabel={t('whatsApp')}
                activeOpacity={0.7}
              >
                <MaterialDesignIcons name="whatsapp" size={20} color="#157A3C" />
              </TouchableOpacity>

              {!onToggleVote && (
                <TouchableOpacity
                  hitSlop={4}
                  style={[styles.contactBtn, { backgroundColor: '#F1EBFD' }]}
                  onPress={handleSms}
                  accessibilityRole="button"
                  accessibilityLabel={t('sms')}
                  activeOpacity={0.7}
                >
                  <MessageSquare {...({ size: listSize.icon, color: "#6D28D9" } as any)} />
                </TouchableOpacity>
              )}
            </>
          )}

          {canEdit && (
            <TouchableOpacity
              hitSlop={4}
              style={[styles.contactBtn, { backgroundColor: '#EEF1F6' }]}
              onPress={handleEditPress}
              accessibilityRole="button"
              accessibilityLabel={t('edit')}
              activeOpacity={0.7}
            >
              <Pencil {...({ size: listSize.icon, color: '#475569' } as any)} />
            </TouchableOpacity>
          )}

          {onToggleVote && (
            <TouchableOpacity
              style={[
                styles.actionBtn,
                hasVoted && styles.actionBtnVoted,
              ]}
              onPress={() => onToggleVote(voter)}
              activeOpacity={0.7}
            >
              {hasVoted ? (
                <CheckCircle2 {...({ size: listSize.icon, color: '#16A34A' } as any)} />
              ) : (
                <Circle {...({ size: listSize.icon, color: '#64748B' } as any)} />
              )}
              <Text
                style={[
                  styles.actionBtnText,
                  { color: hasVoted ? '#16A34A' : '#475569' },
                ]}
              >
                {hasVoted ? t('voted') : t('markVoted')}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.boothInfo}>
          {Boolean(voter.boothNo) && (
            <Text style={styles.locationText} numberOfLines={2}>
              {voter.boothNo}
            </Text>
          )}
          {Boolean(voter.serialNo) && (
            <Text style={styles.serialNoText} numberOfLines={1}>
              {t('serialNo')} {voter.serialNo}
            </Text>
          )}
        </View>
      </View>
    </View>
  );
});

export default VoterCard;
