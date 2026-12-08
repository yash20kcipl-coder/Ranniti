import React, { useState } from 'react';
import { Info, ArrowRightLeft } from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import {
  FamilyInfluencerIcon,
  SocialInfluencerIcon,
  BothInfluencerIcon,
  VolunteerShieldIcon,
} from './voterFilterConfig';
import { BoothTeamIcon, VillageLeaderIcon } from '../VoterTagIcons';

interface LegendItem {
  title: string;
  description: string;
  badgeClass: string;
  icon: React.ReactNode;
}

const LEGEND_ITEMS: LegendItem[] = [
  {
    title: 'Family Influencer',
    description: 'Head of household / family influencer with linked family members.',
    badgeClass:
      'bg-purple-100 text-purple-700 dark:bg-purple-950/70 dark:text-purple-300 border-purple-200/80 dark:border-purple-800/60',
    icon: <FamilyInfluencerIcon size={14} />,
  },
  {
    title: 'Social Influencer',
    description: 'Community / booth or AC-wide social influencer with linked voters.',
    badgeClass:
      'bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300 border-amber-200/80 dark:border-amber-800/60',
    icon: <SocialInfluencerIcon size={14} />,
  },
  {
    title: 'Family & Social Influencer',
    description: 'Voter who is both a Family Influencer and a Social Influencer.',
    badgeClass:
      'bg-gradient-to-r from-purple-100 to-amber-100 dark:from-purple-950/70 dark:to-amber-950/70 border-purple-200/80 dark:border-purple-800/60',
    icon: <BothInfluencerIcon size={14} />,
  },
  {
    title: 'Volunteer',
    description: 'Campaign volunteer / worker assigned to booths or constituency.',
    badgeClass:
      'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300 border-indigo-200/80 dark:border-indigo-800/60',
    icon: <VolunteerShieldIcon size={14} />,
  },
  {
    title: 'Booth Team',
    description: 'Voter tagged as part of the Booth Team.',
    badgeClass:
      'bg-emerald-100 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800/60',
    icon: <BoothTeamIcon size={14} />,
  },
  {
    title: 'Village Leader',
    description: 'Voter tagged as a Village Leader.',
    badgeClass:
      'bg-sky-100 text-sky-700 border-sky-200/80 dark:bg-sky-950/70 dark:text-sky-300 dark:border-sky-800/60',
    icon: <VillageLeaderIcon size={14} />,
  },
  {
    title: 'Shifted',
    description: 'Voter who has shifted to another location.',
    badgeClass:
      'bg-amber-100 text-amber-700 border-amber-200/80 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800/60',
    icon: <ArrowRightLeft size={14} />,
  },
];

export const VoterIconsLegendModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({
  isOpen,
  onClose,
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="lg"
      title="Voter Icons Guide"
      subtitle="Meaning of each badge icon displayed next to voter names"
    >
      <div className="space-y-2.5 py-1">
        {LEGEND_ITEMS.map((item) => (
          <div
            key={item.title}
            className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800"
          >
            <div
              className={`inline-flex items-center justify-center w-8 h-8 rounded-lg border shrink-0 ${item.badgeClass}`}
            >
              {item.icon}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                {item.title}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {item.description}
              </div>
            </div>
          </div>
        ))}
      </div>
    </Modal>
  );
};

export const VoterIconsLegendButton: React.FC = () => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="View Voter Icons Guide"
        className="inline-flex items-center gap-1.5 px-3 h-9 rounded-xl text-xs font-semibold font-slab border border-slate-200 dark:border-slate-700/60 bg-slate-100/80 hover:bg-slate-100 dark:bg-slate-800/80 dark:hover:bg-slate-700/60 text-slate-600 dark:text-slate-300 shadow-[0_1px_2px_rgba(0,0,0,0.02)] transition-all whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.98]"
      >
        <Info className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
        <span className="hidden sm:inline">Icons</span>
      </button>
      <VoterIconsLegendModal isOpen={open} onClose={() => setOpen(false)} />
    </>
  );
};
