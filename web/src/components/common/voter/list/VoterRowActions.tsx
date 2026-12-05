import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Crown, Eye, Pencil, Trash2, MoreVertical } from 'lucide-react';

interface VoterRowActionsProps {
  row: any;
  activeRowMenuId: string | null;
  setActiveRowMenuId: (id: string | null) => void;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onManageInfluencer: (row: any) => void;
}

export const VoterRowActions: React.FC<VoterRowActionsProps> = ({
  row,
  activeRowMenuId,
  setActiveRowMenuId,
  onView,
  onEdit,
  onDelete,
  onManageInfluencer,
}) => {
  const isMenuOpen = activeRowMenuId === row.id;
  const isFamilyInf = Boolean(row.isFamilyInfluencer || Number(row.familyInfluencedCount) > 0);
  const isSocialInf = Boolean(row.socialInfluencerScope || Number(row.socialInfluencedCount) > 0);
  const hasInfluencerRole = isFamilyInf || isSocialInf;

  const buttonRef = useRef<HTMLButtonElement>(null);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number; openUpwards: boolean } | null>(null);

  useEffect(() => {
    if (!isMenuOpen || !buttonRef.current) {
      setMenuPos(null);
      return;
    }

    const updatePos = () => {
      if (!buttonRef.current) return;
      const rect = buttonRef.current.getBoundingClientRect();
      const menuHeight = 165;
      const spaceBelow = window.innerHeight - rect.bottom;
      const openUpwards = spaceBelow < menuHeight && rect.top > menuHeight;
      setMenuPos({
        top: openUpwards ? rect.top - 6 : rect.bottom + 6,
        left: Math.max(8, rect.right - 176),
        openUpwards,
      });
    };

    updatePos();
    window.addEventListener('scroll', updatePos, true);
    window.addEventListener('resize', updatePos);
    return () => {
      window.removeEventListener('scroll', updatePos, true);
      window.removeEventListener('resize', updatePos);
    };
  }, [isMenuOpen]);

  return (
    <div className="relative inline-flex justify-end" onClick={(e) => e.stopPropagation()}>
      <button
        ref={buttonRef}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setActiveRowMenuId(isMenuOpen ? null : row.id);
        }}
        className={`relative w-7 h-7 rounded-lg flex items-center justify-center border transition-all duration-200 cursor-pointer shadow-2xs active:scale-90 ${
          isMenuOpen
            ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border-indigo-300 dark:border-indigo-700 ring-2 ring-indigo-500/20'
            : 'bg-slate-50/80 hover:bg-slate-100 dark:bg-slate-800/60 dark:hover:bg-slate-700 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 border-slate-200/70 dark:border-slate-700/60'
        }`}
        title="Actions"
        aria-expanded={isMenuOpen}
      >
        <MoreVertical
          size={13.5}
          className={`transition-transform duration-200 ease-out ${isMenuOpen ? 'rotate-90 scale-105' : 'rotate-0'}`}
        />
        {hasInfluencerRole && (
          <span
            className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-purple-500 ring-2 ring-white dark:ring-slate-900"
            title="Active Influencer"
          />
        )}
      </button>

      {isMenuOpen && menuPos && createPortal(
        <>
          <div
            className="fixed inset-0 z-[9998]"
            onClick={(e) => {
              e.stopPropagation();
              setActiveRowMenuId(null);
            }}
          />

          <div
            style={{
              position: 'fixed',
              left: `${menuPos.left}px`,
              ...(menuPos.openUpwards
                ? { bottom: `${window.innerHeight - menuPos.top}px` }
                : { top: `${menuPos.top}px` }),
              zIndex: 9999,
            }}
            className={`w-44 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 shadow-xl p-1 divide-y divide-slate-100 dark:divide-slate-800/80 animate-fadeIn ${
              menuPos.openUpwards ? 'origin-bottom-right' : 'origin-top-right'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="pb-1 space-y-0.5">
              <button
                type="button"
                onClick={() => {
                  setActiveRowMenuId(null);
                  onView();
                }}
                className="w-full text-left px-2.5 py-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 rounded-lg flex items-center gap-2 transition-all duration-150 hover:translate-x-0.5 cursor-pointer"
              >
                <Eye size={13} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>View</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveRowMenuId(null);
                  onEdit();
                }}
                className="w-full text-left px-2.5 py-1.5 text-[11px] font-medium text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 rounded-lg flex items-center gap-2 transition-all duration-150 hover:translate-x-0.5 cursor-pointer"
              >
                <Pencil size={13} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
                <span>Edit</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveRowMenuId(null);
                  onDelete();
                }}
                className="w-full text-left px-2.5 py-1.5 text-[11px] font-medium text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg flex items-center gap-2 transition-all duration-150 hover:translate-x-0.5 cursor-pointer"
              >
                <Trash2 size={13} className="text-rose-600 dark:text-rose-400 shrink-0" />
                <span>Delete</span>
              </button>
            </div>

            <div className="pt-1">
              <button
                type="button"
                onClick={() => {
                  setActiveRowMenuId(null);
                  onManageInfluencer(row);
                }}
                className="w-full text-left px-2.5 py-1.5 text-[11px] font-semibold text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-950/50 rounded-lg flex items-center gap-2 transition-all duration-150 hover:translate-x-0.5 cursor-pointer"
              >
                <Crown size={13} className="text-purple-600 dark:text-purple-400 shrink-0" />
                <span>Influencer</span>
              </button>
            </div>
          </div>
        </>,
        document.body
      )}
    </div>
  );
};
