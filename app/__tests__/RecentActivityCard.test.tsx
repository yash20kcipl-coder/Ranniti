import React from 'react';
import { TouchableOpacity } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import { en } from '../src/languages/en';
import { RecentActivityCard } from '../src/screens/Dashboard/components/RecentActivityCard';
import { formatActivityTime, groupUpdatesByVoter } from '../src/utils/surveyActivity';

jest.mock('../src/components', () => ({ Skeleton: 'Skeleton' }));
jest.mock('../src/languages', () => ({
  useLanguage: () => ({ t: (key: string) => jest.requireActual('../src/languages/en').en[key] }),
}));
jest.mock('../src/hooks/useAppTheme', () => ({
  useAppTheme: () => ({ theme: { colors: {} } }),
}));
jest.mock('lucide-react-native', () => ({ History: 'History', ChevronRight: 'ChevronRight' }));

const update = (id: string, voterId: string, fieldName: string, pointsAwarded: number): any => ({
  id,
  voterId,
  voterName: `Voter ${voterId}`,
  voterEpicNo: '',
  fieldName,
  fieldLabel: fieldName,
  oldValue: null,
  newValue: 'PRIVATE-VALUE',
  pointsAwarded,
  createdAt: new Date().toISOString(),
});

const stats = (recentUpdates: any[]): any => ({ recentUpdates });
const t = (key: keyof typeof en) => en[key];

const render = async (props: any) => {
  let tree: any;
  await ReactTestRenderer.act(() => {
    tree = ReactTestRenderer.create(<RecentActivityCard onPress={jest.fn()} {...props} />);
  });
  return tree;
};

test('joins updates of one voter and adds their points', () => {
  const groups = groupUpdatesByVoter([
    update('1', 'a', 'mobile_no', 15),
    update('2', 'b', 'dob', 5),
    update('3', 'a', 'party_id', 20),
  ]);
  expect(groups.map((g) => [g.voterId, g.totalPts])).toEqual([['a', 35], ['b', 5]]);
});

test('shows three voters at most and never the updated values', async () => {
  const tree = await render({
    loading: false,
    stats: stats(['a', 'b', 'c', 'd'].map((v) => update(v, v, 'aadhaar_no', 10))),
  });
  const output = JSON.stringify(tree.toJSON());
  expect(output).toContain('Voter c');
  expect(output).not.toContain('Voter d');
  expect(output).toContain(en.aadhaarNo);
  expect(output).not.toContain('PRIVATE-VALUE');
});

test('opens the points screen when pressed', async () => {
  const onPress = jest.fn();
  const tree = await render({ loading: false, stats: stats([]), onPress });
  tree.root.findByType(TouchableOpacity).props.onPress();
  expect(onPress).toHaveBeenCalledTimes(1);
  expect(JSON.stringify(tree.toJSON())).toContain(en.noSurveyUpdatesYet);
});

test('shows a loading state first, and nothing when points fail to load', async () => {
  expect(JSON.stringify((await render({ loading: true, stats: null })).toJSON())).toContain('Skeleton');
  expect((await render({ loading: false, stats: null })).toJSON()).toBeNull();
});

test('describes the time in plain words', () => {
  const now = new Date('2026-12-24T12:00:00').getTime();
  jest.spyOn(Date, 'now').mockReturnValue(now);
  const ago = (minutes: number) => formatActivityTime(new Date(now - minutes * 60000).toISOString(), t);
  expect([ago(0), ago(10), ago(120), ago(1440), ago(4320)]).toEqual([
    'Just now', '10 min ago', '2 hr ago', 'Yesterday', '21 Dec',
  ]);
  jest.restoreAllMocks();
});
