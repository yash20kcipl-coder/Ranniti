import { rfValue } from '../../utils/responsive';
import { SansFontFamily } from '../../utils/typography';

const text = (size: number, lineHeight: number, fontFamily: string) => ({
  fontFamily,
  fontSize: rfValue(size),
  // lineHeight: rfValue(lineHeight),
});

/** The only text styles used on the voter list screen */
export const listText = {
  title: text(18, 26, SansFontFamily.bold),
  name: text(14, 16, SansFontFamily.bold),
  body: text(13, 20, SansFontFamily.regular),
  bodyStrong: text(13, 20, SansFontFamily.semiBold),
  caption: text(12, 18, SansFontFamily.regular),
  captionStrong: text(12, 18, SansFontFamily.semiBold),
};

/** Shared sizes; spacing between items is always 8, 12 or 16 */
export const listSize = {
  icon: 18,
  smallIcon: 14,
  control: 40,
  rowControl: 36,
  avatar: 44,
  radius: 12,
};
