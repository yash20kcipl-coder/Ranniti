import React, { memo } from 'react';
import { useDispatch } from 'react-redux';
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
import { Phone, MessageCircle, MessageSquare, ChevronDown, CheckCircle2, Circle, CheckSquare, Square, ArrowLeftRight } from 'lucide-react-native';

export interface VoterCardProps {
  voter: Voter | any;
  canEditParty?: boolean;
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
  canEditParty = true,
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

  return (
    <View style={[styles.voterCard, hasVoted && styles.voterCardVoted]}>
      {/* Top Header Row */}
      <View style={styles.cardHeader}>
        <TouchableOpacity
          style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}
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
            style={styles.voterPhoto}
            name={englishName || hindiName}
            uri={voter.image || voter.avatar}
            containerStyles={styles.avatarContainer}
          />

          <View style={styles.voterInfo}>
            {/* Phone Book Contact Name Badge if matched */}
            {Boolean(voter.phoneContactName) && (
              <View style={styles.phoneContactBadge}>
                <Phone {...({ size: 9, color: '#15803D' } as any)} />
                <Text style={styles.phoneContactText} numberOfLines={1}>
                  {t('savedInPhone')}: {voter.phoneContactName}
                </Text>
              </View>
            )}

            {/* Main Title: English Name + Shifted Icon */}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={[styles.voterName, { flexShrink: 1 }]} numberOfLines={1}>
                {englishName || hindiName}
              </Text>
              {(Boolean(voter.isShifted) || String(voter.status || '').toUpperCase() === 'SHIFTED' || Boolean(voter.migratedTo)) && (
                <ArrowLeftRight {...({ size: 11, color: '#B45309' } as any)} />
              )}
            </View>

            {/* Subtitle: Hindi / Native Name */}
            {Boolean(hindiName && englishName && hindiName !== englishName) && (
              <Text style={styles.englishNameText} numberOfLines={1}>
                {hindiName}
              </Text>
            )}

            <View style={styles.locationRow}>
              <Text style={styles.locationText} numberOfLines={1}>
                {[voter.boothNo, voter.wardNo, voter.acName].filter(Boolean).join(' • ')}
              </Text>
            </View>

            {Array.isArray(voter.tags) && voter.tags.length > 0 && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
                {voter.tags.map((tagVal: string) => {
                  const isBoothTeam = tagVal === 'booth_team';
                  return (
                    <View
                      key={tagVal}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 4,
                        paddingHorizontal: 6,
                        paddingVertical: 2,
                        borderRadius: 6,
                        backgroundColor: isBoothTeam ? '#ECFDF5' : '#F0F9FF',
                        borderWidth: 1,
                        borderColor: isBoothTeam ? '#A7F3D0' : '#BAE6FD',
                      }}
                    >
                      <MaterialDesignIcons
                        name={isBoothTeam ? 'account-group' : 'home-account'}
                        size={11}
                        color={isBoothTeam ? '#047857' : '#0369A1'}
                      />
                      <Text
                        style={{
                          fontSize: 10,
                          fontWeight: '600',
                          color: isBoothTeam ? '#047857' : '#0369A1',
                        }}
                      >
                        {isBoothTeam ? t('boothTeam') : t('villageLeader')}
                      </Text>
                    </View>
                  );
                })}
              </View>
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
            >
              <Text style={styles.partyText}>{voter.supportingParty}</Text>
              <ChevronDown {...({ size: 12, color: "#1E40AF" } as any)} />
            </TouchableOpacity>
          ) : (
            <View style={[styles.partyTag, { opacity: 0.9 }]}>
              <Text style={styles.partyText}>{voter.supportingParty}</Text>
            </View>
          )
        ) : null}
      </View>

      {/* Bottom Row: Demographics & Quick Actions */}
      <View style={styles.bottomRow}>
        {/* <View style={styles.badgeRow}>
          <View style={styles.epicBadge}>
            <Text style={styles.epicText}>EPIC: {voter.epicNo}</Text>
            </View>
          <View style={styles.metaBadge}>
            <Text style={styles.metaText}>{voter.gender} • {voter.age} yrs</Text>
        </View>
        </View> */}
        <View style={styles.actionsBar}>
          {Boolean(voterMobile) && (
            <>
              <TouchableOpacity
                style={styles.actionBtn}
                onPress={handleCall}
                activeOpacity={0.7}
              >
                <Phone {...({ size: 12, color: "#2563EB" } as any)} />
                <Text style={[styles.actionBtnText, { color: '#2563EB' }]}>{t('call')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionBtn}
                onPress={handleWhatsApp}
                activeOpacity={0.7}
              >
                <MessageCircle {...({ size: 12, color: "#16A34A" } as any)} />
                <Text style={[styles.actionBtnText, { color: '#16A34A' }]}>{t('whatsApp')}</Text>
              </TouchableOpacity>

              {!onToggleVote && (
                <TouchableOpacity
                  style={styles.actionBtn}
                  onPress={handleSms}
                  activeOpacity={0.7}
                >
                  <MessageSquare {...({ size: 12, color: "#7E22CE" } as any)} />
                  <Text style={[styles.actionBtnText, { color: '#7E22CE' }]}>{t('sms')}</Text>
                </TouchableOpacity>
              )}
            </>
          )}

          {onToggleVote && (
            <TouchableOpacity
              style={[
                styles.actionBtn,
                hasVoted && { backgroundColor: '#DCFCE7' },
              ]}
              onPress={() => onToggleVote(voter)}
              activeOpacity={0.7}
            >
              {hasVoted ? (
                <CheckCircle2 {...({ size: 12, color: '#16A34A' } as any)} />
              ) : (
                <Circle {...({ size: 12, color: '#64748B' } as any)} />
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
        {selectionMode && (
          <TouchableOpacity
            onPress={() => onToggleSelect?.(voter.id)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            style={{ marginLeft: 'auto', paddingLeft: 8, justifyContent: 'center' }}
          >
            {isSelected ? (
              <CheckSquare {...({ size: 20, color: '#4F46E5' } as any)} />
            ) : (
              <Square {...({ size: 20, color: '#94A3B8' } as any)} />
            )}
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
});

export default VoterCard;
