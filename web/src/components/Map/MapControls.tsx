import React from 'react';
import {
  Plus,
  Minus,
  RotateCcw,
  Compass,
  Sliders,
  Maximize2,
  Box,
  Layers,
} from 'lucide-react';

interface MapControlsProps {
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetView: () => void;
  onResetBearing: () => void;
  onTogglePitch: () => void;
  onToggleFullscreen: () => void;
  is3d: boolean;
  opacity: number;
  onOpacityChange: (newOpacity: number) => void;
  borderStyle: 'white' | 'dark' | 'none';
  onBorderStyleChange: (style: 'white' | 'dark' | 'none') => void;
  showDisplayPanel?: boolean;
  className?: string;
}

export const MapControls: React.FC<MapControlsProps> = ({
  onZoomIn,
  onZoomOut,
  onResetView,
  onResetBearing,
  onTogglePitch,
  onToggleFullscreen,
  is3d,
  opacity,
  onOpacityChange,
  borderStyle,
  onBorderStyleChange,
  showDisplayPanel = true,
  className = '',
}) => {
  return (
    <div className={`flex flex-col gap-2 select-none ${className}`}>
      {/* Navigation cluster */}
      <div className="flex flex-col bg-white dark:bg-slate-900 rounded-[14px] shadow-[0_2px_12px_rgba(15,23,42,0.14)] overflow-hidden divide-y divide-[#EEF1F6] dark:divide-slate-800">
        <button
          type="button"
          onClick={onZoomIn}
          aria-label="Zoom in"
          title="Zoom In (+)"
          className="w-[44px] h-[44px] text-[#334155] dark:text-slate-300 hover:bg-[#F1F5F9] dark:hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer"
        >
          <Plus size={18} />
        </button>
        <button
          type="button"
          onClick={onZoomOut}
          aria-label="Zoom out"
          title="Zoom Out (-)"
          className="w-[44px] h-[44px] text-[#334155] dark:text-slate-300 hover:bg-[#F1F5F9] dark:hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer"
        >
          <Minus size={18} />
        </button>
        <button
          type="button"
          onClick={onResetView}
          aria-label="Reset view"
          title="Reset to All-India View"
          className="w-[44px] h-[44px] text-[#334155] dark:text-slate-300 hover:bg-[#F1F5F9] dark:hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer"
        >
          <RotateCcw size={17} />
        </button>
        <button
          type="button"
          onClick={onToggleFullscreen}
          aria-label="Toggle fullscreen"
          title="Toggle Fullscreen"
          className="w-[44px] h-[44px] text-[#334155] dark:text-slate-300 hover:bg-[#F1F5F9] dark:hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer"
        >
          <Maximize2 size={17} />
        </button>
        {showDisplayPanel && (
          <>
            <button
              type="button"
              onClick={onResetBearing}
              title="Reset Compass (North)"
              className="w-[44px] h-[44px] text-[#334155] dark:text-slate-300 hover:bg-[#F1F5F9] dark:hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer"
            >
              <Compass size={17} />
            </button>
            <button
              type="button"
              onClick={onTogglePitch}
              title={is3d ? 'Switch to 2D Top View' : 'Switch to 3D Perspective Pitch'}
              className={`w-[44px] h-[44px] flex items-center justify-center transition-colors cursor-pointer ${
                is3d
                  ? 'bg-[#4338CA] text-white'
                  : 'text-[#334155] dark:text-slate-300 hover:bg-[#F1F5F9] dark:hover:bg-slate-800'
              }`}
            >
              <Box size={17} />
            </button>
          </>
        )}
      </div>

      {/* Layer settings popup badge */}
      {showDisplayPanel && (
      <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-800 rounded-xl p-2.5 shadow-lg space-y-2 text-xs">
        {/* Opacity control */}
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
            <Sliders size={12} className="text-indigo-600" />
            <span>Opacity</span>
          </span>
          <span className="font-mono text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
            {Math.round(opacity * 100)}%
          </span>
        </div>
        <input
          type="range"
          min="0.1"
          max="1.0"
          step="0.05"
          value={opacity}
          onChange={(e) => onOpacityChange(parseFloat(e.target.value))}
          className="w-24 accent-indigo-600 cursor-pointer block"
        />

        {/* Boundary border switch */}
        <div className="pt-1 border-t border-slate-100 dark:border-slate-800">
          <div className="text-[10px] font-bold text-slate-500 mb-1 flex items-center gap-1">
            <Layers size={11} />
            <span>Borders</span>
          </div>
          <div className="grid grid-cols-3 gap-1 text-[10px] font-bold">
            <button
              onClick={() => onBorderStyleChange('white')}
              className={`py-0.5 rounded cursor-pointer ${
                borderStyle === 'white'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
              }`}
            >
              White
            </button>
            <button
              onClick={() => onBorderStyleChange('dark')}
              className={`py-0.5 rounded cursor-pointer ${
                borderStyle === 'dark'
                  ? 'bg-slate-800 text-white dark:bg-white dark:text-slate-900'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
              }`}
            >
              Dark
            </button>
            <button
              onClick={() => onBorderStyleChange('none')}
              className={`py-0.5 rounded cursor-pointer ${
                borderStyle === 'none'
                  ? 'bg-slate-400 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
              }`}
            >
              Off
            </button>
          </div>
        </div>
      </div>
      )}
    </div>
  );
};

export default MapControls;
