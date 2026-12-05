import React, { useEffect, useState } from 'react';
import { Crown, Sparkles, UserCheck } from 'lucide-react';
import { Modal } from '../Modal';
import { FamilyInfluencerAssignModal, type FamilyInfluencerTarget } from './FamilyInfluencerAssignModal';
import { SocialInfluencerAssignModal, type SocialInfluencerTarget } from './SocialInfluencerAssignModal';
import { LinkToInfluencerModal } from './LinkToInfluencerModal';

export interface VoterInfluencerManageModalProps {
  isOpen: boolean;
  onClose: () => void;
  voter: any | null;
  onSuccess?: () => void;
  isSuperAdmin?: boolean;
}

type InfluencerCategory = 'family' | 'social';
type ManageMode = 'set' | 'link';

export const VoterInfluencerManageModal: React.FC<VoterInfluencerManageModalProps> = ({
  isOpen,
  onClose,
  voter,
  onSuccess,
  isSuperAdmin,
}) => {
  const [category, setCategory] = useState<InfluencerCategory>('family');
  const [mode, setMode] = useState<ManageMode>('set');

  useEffect(() => {
    if (!isOpen || !voter) return;
    const isSocial = Boolean(voter.socialInfluencerScope || Number(voter.socialInfluencedCount) > 0);
    const isFamily = Boolean(voter.isFamilyInfluencer || Number(voter.familyInfluencedCount) > 0);
    setCategory(isSocial && !isFamily ? 'social' : 'family');
    setMode('set');
  }, [isOpen, voter]);

  if (!voter) return null;

  const engName = [voter.engFirstName, voter.engMiddleName, voter.engSurname].filter(Boolean).join(' ');
  const locName = [voter.firstName, voter.middleName, voter.surname].filter(Boolean).join(' ');
  const voterName = engName || locName || voter.fullName || voter.name || 'Voter';

  const familyTarget: FamilyInfluencerTarget = {
    id: voter.id,
    name: voterName,
    engName: engName || undefined,
    epicNo: voter.epicNo,
    boothId: voter.boothId,
    boothName: voter.boothName,
    sectionNo: voter.sectionNo,
    houseNo: voter.houseNo,
    avatar: voter.avatar,
    familyInfluencedCount: voter.familyInfluencedCount,
  };

  const socialTarget: SocialInfluencerTarget = {
    id: voter.id,
    name: voterName,
    engName: engName || undefined,
    epicNo: voter.epicNo,
    acId: voter.acId,
    acName: voter.acName,
    boothId: voter.boothId,
    boothName: voter.boothName,
    sectionNo: voter.sectionNo,
    houseNo: voter.houseNo,
    avatar: voter.avatar,
    socialInfluencedCount: voter.socialInfluencedCount,
    socialInfluencerScope: voter.socialInfluencerScope || null,
  };

  const isFamily = category === 'family';
  const isFamilyHead = Boolean(voter.isFamilyInfluencer || Number(voter.familyInfluencedCount) > 0);
  const isSocialLeader = Boolean(voter.socialInfluencerScope || Number(voter.socialInfluencedCount) > 0);
  const isLinkedFamily = Boolean(voter.familyInfluencerId);
  const isLinkedSocial = Boolean(voter.socialInfluencerId);
  const familyCount = Number(voter.familyInfluencedCount || 0);
  const socialCount = Number(voter.socialInfluencedCount || 0);

  const handleSuccess = () => {
    onSuccess?.();
  };

  const subtitleParts = [
    voterName,
    voter.epicNo,
    voter.boothName ? `Booth: ${voter.boothName}` : null,
  ].filter(Boolean);

  return (
    <Modal
      maxWidth="5xl"
      onClose={onClose}
      title="Manage Influencer"
      isOpen={isOpen && Boolean(voter)}
      subtitle={subtitleParts.join(' • ')}
    >
      <div className="space-y-3">
        {/* Compact Category & Mode Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200/80 dark:border-slate-800">
          {/* Category Tabs: Family vs Social (with inline role/assignment badge) */}
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
            <button
              type="button"
              onClick={() => {
                setCategory('family');
                if (isFamilyHead && mode === 'link') setMode('set');
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${isFamily
                ? 'bg-white dark:bg-slate-800 text-purple-700 dark:text-purple-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
            >
              <Crown className="w-3.5 h-3.5" />
              <span>Family</span>
              {isFamilyHead ? (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-purple-100 dark:bg-purple-900/60 text-purple-700 dark:text-purple-300">
                  Head · {familyCount}
                </span>
              ) : isLinkedFamily ? (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300">
                  Assigned
                </span>
              ) : null}
            </button>

            <button
              type="button"
              onClick={() => setCategory('social')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${!isFamily
                ? 'bg-white dark:bg-slate-800 text-amber-700 dark:text-amber-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Social</span>
              {isSocialLeader ? (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300">
                  Leader · {socialCount}
                </span>
              ) : isLinkedSocial ? (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300">
                  Assigned
                </span>
              ) : null}
            </button>
          </div>

          {/* Mode Toggle: Set vs Link (only show toggle when both modes are available) */}
          {(!isFamily || !isFamilyHead) && (
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setMode('set')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${mode === 'set'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
              >
                {isFamily ? <Crown className="w-3 h-3 text-purple-600 dark:text-purple-400" /> : <Sparkles className="w-3 h-3 text-amber-600 dark:text-amber-400" />}
                <span>{isFamily ? 'Set as Family Head' : 'Set as Social Leader'}</span>
              </button>

              <button
                type="button"
                onClick={() => setMode('link')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${mode === 'link'
                  ? 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
              >
                <UserCheck className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
                <span>{isFamily ? 'Link to Family Head' : 'Link to Social Leader'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Active Panel */}
        {mode === 'set' && isFamily && (
          <FamilyInfluencerAssignModal
            embedded
            isOpen={isOpen}
            onClose={onClose}
            influencer={familyTarget}
            isSuperAdmin={isSuperAdmin}
            onSuccess={handleSuccess}
          />
        )}

        {mode === 'set' && !isFamily && (
          <SocialInfluencerAssignModal
            embedded
            isOpen={isOpen}
            onClose={onClose}
            influencer={socialTarget}
            isSuperAdmin={isSuperAdmin}
            onSuccess={handleSuccess}
          />
        )}

        {mode === 'link' && (
          <LinkToInfluencerModal
            embedded
            isOpen={isOpen}
            onClose={onClose}
            voterIds={[voter.id]}
            boothId={voter.boothId}
            type={category}
            isSuperAdmin={isSuperAdmin}
            onSuccess={handleSuccess}
          />
        )}
      </div>
    </Modal>
  );
};
