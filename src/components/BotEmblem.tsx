import { motion } from 'motion/react';

interface BotEmblemProps {
  isScanning?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function BotEmblem({ isScanning = false, size = 'md' }: BotEmblemProps) {
  const dimensions =
    size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-12 h-12' : 'w-10 h-10';

  return (
    <div
      className={`relative ${dimensions} rounded-xl bg-[#0d131a] border border-[#263548] flex items-center justify-center shrink-0 overflow-hidden`}
    >
      <motion.svg
        viewBox="0 0 40 40"
        className="w-full h-full"
        animate={isScanning ? { rotate: 360 } : { rotate: 0 }}
        transition={
          isScanning
            ? { repeat: Infinity, duration: 2.4, ease: 'linear' }
            : { duration: 0.4 }
        }
      >
        <circle
          cx="20"
          cy="20"
          r="15"
          fill="none"
          stroke="#1e2d3d"
          strokeWidth="1.5"
          strokeDasharray="3 3"
        />
        <path
          d="M 20 5 A 15 15 0 0 1 35 20"
          fill="none"
          stroke="#3b82f6"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M 20 35 A 15 15 0 0 1 5 20"
          fill="none"
          stroke={isScanning ? '#22c55e' : '#0b57d0'}
          strokeWidth="2"
          strokeLinecap="round"
        />
      </motion.svg>

      <svg
        viewBox="0 0 24 24"
        className="w-4 h-4 absolute text-white"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="6" y="7" width="12" height="10" rx="2.5" />
        <path d="M9.5 11.5h.01" />
        <path d="M14.5 11.5h.01" />
        <path d="M9.5 14.5h5" />
        <path d="M12 4v3" />
        <path d="M4 12h2" />
        <path d="M18 12h2" />
      </svg>

      <span
        className={`absolute top-1 right-1 w-1.5 h-1.5 rounded-full ${
          isScanning ? 'bg-[#22c55e]' : 'bg-[#60a5fa]'
        }`}
      />
    </div>
  );
}
