'use client';
// Pauses the page's looping decorative animations while they are off screen or the page is scrolling
// (lib/motion/animation-saver.ts). Renders nothing.
import { useEffect } from 'react';
import { startAnimationSaver } from '@/lib/motion/animation-saver';

export default function AnimationSaver() {
  useEffect(() => startAnimationSaver(), []);
  return null;
}
