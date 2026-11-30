import React from 'react';
import { ElectionDashboard } from '@/components/Dashboard/ElectionDashboard';

export const MapPreviewPage: React.FC = () => {
  return (
    <div className="w-full h-full">
      <ElectionDashboard />
    </div>
  );
};

export default MapPreviewPage;
