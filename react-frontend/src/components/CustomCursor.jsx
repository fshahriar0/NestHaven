import { useState, useEffect } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';

export default function CustomCursor() {
  const cursorX = useMotionValue(-200);
  const cursorY = useMotionValue(-200);
  const [hovered, setHovered] = useState(false);
  const [visible, setVisible] = useState(false);

  const dotSpring  = { damping: 28, stiffness: 700, mass: 0.3 };
  const ringSpring = { damping: 20, stiffness: 140, mass: 0.5 };

  const dotX  = useSpring(cursorX, dotSpring);
  const dotY  = useSpring(cursorY, dotSpring);
  const ringX = useSpring(cursorX, ringSpring);
  const ringY = useSpring(cursorY, ringSpring);

  useEffect(() => {
    // Only on desktop
    if (window.matchMedia('(max-width: 1024px)').matches) return;

    const onMove = (e) => {
      cursorX.set(e.clientX);
      cursorY.set(e.clientY);
      if (!visible) setVisible(true);
    };

    // Event delegation for hover detection
    const onOver = (e) => {
      if (e.target.closest('a, button, [role="button"], input, select, textarea, label')) {
        setHovered(true);
      }
    };
    const onOut = (e) => {
      if (e.target.closest('a, button, [role="button"], input, select, textarea, label')) {
        setHovered(false);
      }
    };

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseover', onOver);
    document.addEventListener('mouseout', onOut);
    document.body.classList.add('custom-cursor');

    return () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseover', onOver);
      document.removeEventListener('mouseout', onOut);
      document.body.classList.remove('custom-cursor');
    };
  }, []);

  if (!visible) return null;

  return (
    <>
      {/* Dot — snappy */}
      <motion.div
        className="fixed top-0 left-0 z-[9999] pointer-events-none"
        style={{ x: dotX, y: dotY, translateX: '-50%', translateY: '-50%' }}
      >
        <motion.div
          className="rounded-full bg-gold"
          animate={{ width: hovered ? 6 : 8, height: hovered ? 6 : 8, opacity: hovered ? 0.6 : 1 }}
          transition={{ duration: 0.15 }}
        />
      </motion.div>

      {/* Ring — lagging */}
      <motion.div
        className="fixed top-0 left-0 z-[9998] pointer-events-none rounded-full border border-gold"
        style={{ x: ringX, y: ringY, translateX: '-50%', translateY: '-50%' }}
        animate={{
          width:   hovered ? 50 : 32,
          height:  hovered ? 50 : 32,
          opacity: hovered ? 1  : 0.5,
          backgroundColor: hovered ? 'rgba(201,169,110,0.12)' : 'transparent',
        }}
        transition={{ duration: 0.2 }}
      />
    </>
  );
}
