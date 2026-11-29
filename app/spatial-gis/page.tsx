'use client';

import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import { Globe, Layers, Navigation } from 'lucide-react';

const CesiumMacroGIS = dynamic(() => import('@/components/CesiumMacroGIS'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-[#0a0f1d]">
      <div className="flex flex-col items-center gap-3">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
          className="w-8 h-8 border-2 border-[#38bdf8] border-t-transparent rounded-full"
        />
        <span className="text-xs text-[#64748b] font-mono">Loading 3D GIS Spatial Engine...</span>
      </div>
    </div>
  ),
});

export default function SpatialGISPage() {
  return (
    <div className="flex flex-col h-full overflow-hidden p-3 gap-3">
      {/* Top Header */}
      <div className="shrink-0 flex items-center justify-between px-4 py-2 bg-[#1e293b]/50 border border-[#334155] rounded-xl">
        <div className="flex items-center gap-3">
          <Globe className="w-5 h-5 text-[#38bdf8]" />
          <div>
            <h1 className="text-sm font-bold text-[#f1f5f9]">Macro 3D GIS Spatial Command Center</h1>
            <p className="text-[10px] text-[#64748b]">
              Cane Catchment Boundaries • Live Fleet Logistics (CZML) • Boiler Emission Plume
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[10px] bg-[#10b981]/15 text-[#10b981] px-2.5 py-1 rounded-md border border-[#10b981]/30 font-mono font-semibold">
            GPS Telematics: LIVE
          </span>
          <span className="text-[10px] bg-[#38bdf8]/15 text-[#38bdf8] px-2.5 py-1 rounded-md border border-[#38bdf8]/30 font-mono font-semibold">
            SRS Ref: FR-GIS-01
          </span>
        </div>
      </div>

      {/* Main 3D Cesium Viewport */}
      <div className="flex-1 min-h-0 relative">
        <CesiumMacroGIS />
      </div>
    </div>
  );
}
