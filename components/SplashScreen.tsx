'use client';
import { motion } from 'framer-motion';
import Image from 'next/image';

export default function SplashScreen() {
  return (
    <div className="fixed inset-0 bg-[#0a0f1d] flex flex-col items-center justify-center z-50 scanlines">
      {/* Background grid */}
      <div className="absolute inset-0 grid-bg opacity-30 pointer-events-none" />

      {/* Animated scan line */}
      <motion.div
        className="absolute inset-x-0 h-px bg-gradient-to-r from-transparent via-[#38bdf8] to-transparent opacity-40"
        initial={{ top: '0%' }}
        animate={{ top: '100%' }}
        transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
      />

      {/* Balaras Innovations Official Logo */}
      <motion.div
        initial={{ scale: 0.7, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className="relative mb-5 flex flex-col items-center"
      >
        <div className="relative p-2 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm shadow-[0_0_30px_rgba(59,130,246,0.2)]">
          <motion.div
            className="absolute -inset-1 rounded-2xl border border-[#3b82f6]/40"
            animate={{ scale: [1, 1.08, 1], opacity: [0.6, 0.1, 0.6] }}
            transition={{ duration: 2.2, repeat: Infinity }}
          />
          <img
            src="/balaras-logo.png"
            alt="Balaras Innovations Logo"
            className="w-24 h-auto object-contain drop-shadow-[0_4px_12px_rgba(59,130,246,0.4)]"
          />
        </div>
      </motion.div>

      {/* Requested Title: Balaras Sugar Factory Command Center */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.5 }}
        className="text-center mb-2"
      >
        <h1 className="text-2xl lg:text-3xl font-extrabold text-[#f1f5f9] tracking-wide">
          Balaras <span className="text-[#38bdf8] text-glow-blue">Sugar Factory Command Center</span>
        </h1>
        <p className="text-[11px] font-semibold text-[#64748b] tracking-[0.2em] uppercase font-mono mt-1 mb-8">
          Integrated 3D GIS & Smart Factory Automation Platform
        </p>
      </motion.div>

      {/* Loading bar */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="w-72 flex flex-col gap-2"
      >
        <div className="flex items-center justify-between text-[9px] text-[#64748b] font-mono">
          <span>INITIALIZING SUBSYSTEMS</span>
          <motion.span
            animate={{ opacity: [1, 0.3, 1] }}
            transition={{ duration: 1, repeat: Infinity }}
            className="text-[#38bdf8]"
          >
            LOADING...
          </motion.span>
        </div>
        <div className="h-1 bg-[#1e293b] rounded-full overflow-hidden">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-[#3b82f6] via-[#38bdf8] to-[#10b981]"
            initial={{ width: '0%' }}
            animate={{ width: '100%' }}
            transition={{ duration: 2.4, ease: 'easeInOut', delay: 0.2 }}
          />
        </div>

        {/* Boot sequence */}
        <div className="mt-2 space-y-1">
          {[
            { label: '3D GIS Spatial Engine (CesiumJS)', delay: 0.7 },
            { label: 'Balaras OT Command Node Online', delay: 1.2 },
          ].map(({ label, delay }) => (
            <motion.div
              key={label}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay, duration: 0.3 }}
              className="flex items-center gap-2"
            >
              <motion.div
                className="w-1.5 h-1.5 rounded-full bg-[#10b981]"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: delay + 0.1 }}
              />
              <span className="text-[9px] text-[#64748b] font-mono">{label}</span>
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: delay + 0.15 }}
                className="text-[9px] text-[#10b981] font-mono font-bold ml-auto"
              >
                ONLINE
              </motion.span>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Version & Organization Footer */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2.2 }}
        className="absolute bottom-6 text-center"
      >
        <p className="text-[10px] text-[#334155] font-mono">
          Balaras Innovations · Sugar Factory Command Center v1.0
        </p>
      </motion.div>
    </div>
  );
}
