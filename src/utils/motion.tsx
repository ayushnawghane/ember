import React from 'react';
import { motion } from 'framer-motion';

// Scales any control down on press, matching native touch feedback expectations.
export const TapScale: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
  <motion.div
    className={className}
    style={{ display: 'inline-flex' }}
    whileTap={{ scale: 0.92 }}
    transition={{ type: 'spring', stiffness: 500, damping: 30 }}
  >
    {children}
  </motion.div>
);
