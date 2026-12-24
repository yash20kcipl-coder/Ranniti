import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Theme } from '../../../constants/theme';
import { listSize } from '../listTokens';
import { detailText } from '../detailTokens';
import { TranslationKeys } from '../../../languages/en';
import { Voter } from '../../../store/reducers/voters';
import { SafeImage } from '../../../components/SafeImage';
import { MaterialDesignIcons } from '../../../components/MaterialDesignIcons';
import { VoterInfoRow, VoterInfoSection } from './VoterInfoRow';

interface VoterSupportSectionProps {
  voter: Voter;
  /** Logo from the party list, the same source the voter list uses */
  partyLogo?: string;
  t: (key: TranslationKeys) => string;
  theme: Theme;
  onChangeParty?: () => void;
}

export const VoterSupportSection: React.FC<VoterSupportSectionProps> = ({ voter, partyLogo, t, theme, onChangeParty }) => {
  const hasParty = Boolean(voter.partyId);
  const partyShortName = voter.partyAbbreviation || voter.supportingParty;
  const influencerDetails = [
    voter.socialInfluencedCount ? `${voter.socialInfluencedCount} ${t('votersCount')}` : '',
    voter.socialInfluencerScope === 'ac' ? t('wholeVidhanSabha') : '',
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <VoterInfoSection icon="flag" title={t('supportsWhichParty')} theme={theme}>
      <TouchableOpacity
        activeOpacity={0.7}
        style={styles.partyRow}
        onPress={onChangeParty}
        disabled={!onChangeParty}
        accessibilityRole={onChangeParty ? 'button' : undefined}
      >
        {hasParty && partyLogo ? (
          <SafeImage
            uri={partyLogo}
            resizeMode="contain"
            name={partyShortName}
            style={styles.partyLogo}
            containerStyles={styles.partyLogo}
          />
        ) : (
          <MaterialDesignIcons name="flag-variant-outline" size={listSize.icon} color={theme.colors.textSecondary} />
        )}
        <View style={styles.party}>
          {hasParty ? (
            <>
              <Text style={[styles.partyName, { color: theme.colors.text }]}>{partyShortName}</Text>
              {partyShortName !== voter.supportingParty && (
                <Text style={[styles.partyFullName, { color: theme.colors.textSecondary }]}>
                  {voter.supportingParty}
                </Text>
              )}
            </>
          ) : (
            <Text style={[styles.partyUndecided, { color: theme.colors.textSecondary }]}>
              {t('partyNotDecided')}
            </Text>
          )}
        </View>
        {onChangeParty && (
          <Text style={[styles.changeText, { color: theme.colors.primary }]}>
            {hasParty ? t('changeParty') : t('chooseParty')}
          </Text>
        )}
      </TouchableOpacity>

      {Boolean(voter.socialInfluencerScope) && (
        <VoterInfoRow
          theme={theme}
          label={t('localInfluencer')}
          value={influencerDetails ? `${t('influencerYes')} (${influencerDetails})` : t('influencerYes')}
        />
      )}
      <VoterInfoRow theme={theme} label={t('underInfluenceOf')} value={voter.socialInfluencerName} />
    </VoterInfoSection>
  );
};

const styles = StyleSheet.create({
  partyRow: {
    gap: 12,
    alignItems: 'center',
    flexDirection: 'row',
    minHeight: listSize.control,
  },
  partyLogo: {
    width: 28,
    height: 28,
    borderRadius: 0,
    backgroundColor: 'transparent',
  },
  party: {
    flex: 1,
  },
  partyName: detailText.bodyStrong,
  partyFullName: detailText.caption,
  partyUndecided: detailText.body,
  changeText: detailText.bodyStrong,
});
