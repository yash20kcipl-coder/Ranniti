import React from 'react';
import { Theme } from '../../../constants/theme';
import { TranslationKeys } from '../../../languages/en';
import { Voter } from '../../../store/reducers/voters';
import { VoterInfoRow, VoterInfoSection } from './VoterInfoRow';

interface VoterAreaSectionProps {
  voter: Voter;
  t: (key: TranslationKeys) => string;
  theme: Theme;
}

export const VoterAreaSection: React.FC<VoterAreaSectionProps> = ({ voter, t, theme }) => {
  // The API mapper fills wardNo with "Ward <sectionNo>" when the voter has no ward.
  const ward = voter.wardNo === `Ward ${voter.sectionNo}` ? '' : voter.wardNo;

  if (!voter.acName && !voter.pcName && !ward && !voter.sectionNo) return null;

  return (
    <VoterInfoSection icon="map-marker" title={t('votingArea')} theme={theme}>
      <VoterInfoRow theme={theme} label={t('vidhanSabha')} value={voter.acName} />
      <VoterInfoRow theme={theme} label={t('lokSabha')} value={voter.pcName} />
      <VoterInfoRow theme={theme} label={t('ward')} value={ward} />
      <VoterInfoRow theme={theme} label={t('rollSectionNo')} value={voter.sectionNo} />
    </VoterInfoSection>
  );
};
