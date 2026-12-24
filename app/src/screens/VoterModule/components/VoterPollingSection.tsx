import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Theme } from '../../../constants/theme';
import { detailText } from '../detailTokens';
import { TranslationKeys } from '../../../languages/en';
import { Voter } from '../../../store/reducers/voters';
import { VoterInfoSection } from './VoterInfoRow';

interface VoterPollingSectionProps {
  voter: Voter;
  t: (key: TranslationKeys) => string;
  theme: Theme;
}

/** What a volunteer reads out to the voter: booth, serial number and voter ID. */
export const VoterPollingSection: React.FC<VoterPollingSectionProps> = ({ voter, t, theme }) => {
  const labelStyle = [styles.label, { color: theme.colors.textSecondary }];
  const numberStyle = [styles.number, { color: theme.colors.text }];

  return (
    <VoterInfoSection icon="vote" title={t('whereToVote')} theme={theme}>
      {Boolean(voter.boothName) && (
        <Text style={[styles.boothName, { color: theme.colors.text }]} selectable>
          {voter.boothName}
        </Text>
      )}
      <View style={styles.numbers}>
        <View style={styles.shortCol}>
          <Text style={labelStyle}>{t('boothNo')}</Text>
          <Text style={numberStyle}>{voter.boothNumber || '—'}</Text>
        </View>
        <View style={styles.shortCol}>
          <Text style={labelStyle}>{t('voterSerialNo')}</Text>
          <Text style={numberStyle}>{voter.serialNo || '—'}</Text>
        </View>
        <View style={styles.wideCol}>
          <Text style={labelStyle}>{t('voterIdNo')}</Text>
          <Text style={numberStyle} selectable numberOfLines={1} adjustsFontSizeToFit>
            {voter.epicNo || '—'}
          </Text>
        </View>
      </View>
    </VoterInfoSection>
  );
};

const styles = StyleSheet.create({
  boothName: detailText.value,
  numbers: {
    gap: 12,
    flexDirection: 'row',
  },
  shortCol: {
    flex: 1,
  },
  wideCol: {
    flex: 1.7,
  },
  label: detailText.caption,
  number: detailText.name,
});
