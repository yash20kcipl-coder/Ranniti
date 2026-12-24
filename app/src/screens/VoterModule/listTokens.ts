import { rfValue } from '../../utils/responsive';
import { SansFontFamily } from '../../utils/typography';

const text = (size: number, lineHeight: number, fontFamily: string) => ({
  fontFamily,
  fontSize: rfValue(size),
  lineHeight: rfValue(lineHeight),
});

/** The only text styles used on the voter list screen */
export const listText = {
  title: text(18, 26, SansFontFamily.bold),
  name: text(15, 22, SansFontFamily.bold),
  body: text(13, 20, SansFontFamily.regular),
  bodyStrong: text(13, 20, SansFontFamily.semiBold),
  caption: text(12, 18, SansFontFamily.regular),
  captionStrong: text(12, 18, SansFontFamily.semiBold),
};

/** Shared sizes; spacing between items is always 8, 12 or 16 */
export const listSize = {
  icon: 20,
  smallIcon: 14,
  control: 44,
  rowControl: 40,
  avatar: 48,
  radius: 12,
};
