import { listText } from './listTokens';
import { SansFontFamily } from '../../utils/typography';

/** Text styles of the voter details screen: the voter list's sizes, plus one for values. */
export const detailText = {
  ...listText,
  value: { ...listText.body, fontFamily: SansFontFamily.medium },
};
