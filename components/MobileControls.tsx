
import React, { useState, useEffect, useRef } from 'react';

interface MobileControlsProps {
  onMove: (x: number, y: number) => void;
  onJump: () => void;
  onAction: (type: 'break' | 'place') => void;
}

const MobileControls: React.FC<MobileControlsProps> = ({ onMove, onJump, onAction }) => {
  const [touchingJoystick, setTouchingJoystick] = useState(false);
  const [joystickPos, setJoystickPos] = useState({ x: 0, y: 0 });
  const joystickRef = useRef<HTMLDivElement>(null);

  const handleJoystickMove = (e: React.TouchEvent) => {
    if (!joystickRef.current) return;
    const rect = joystickRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const touch = e.touches[0];
    
    let dx = touch.clientX - centerX;
    let dy = touch.clientY - centerY;
    
    const distance = Math.sqrt(dx * dx + dy * dy);
    const maxRadius = rect.width / 2;
    
    if (distance > maxRadius) {
      dx *= maxRadius / distance;
      dy *= maxRadius / distance;
    }
    
    setJoystickPos({ x: dx, y: dy });
    // Normalize and send to parent
    onMove(dx / maxRadius, -dy / maxRadius);
  };

  const handleJoystickEnd = () => {
    setTouchingJoystick(false);
    setJoystickPos({ x: 0, y: 0 });
    onMove(0, 0);
  };

  return (
    <div className="fixed inset-0 pointer-events-none z-[100] flex items-end justify-between p-8 pb-12 select-none touch-none">
      {/* Joystick Area */}
      <div 
        ref={joystickRef}
        className="w-40 h-40 bg-black/20 rounded-full border-4 border-white/20 pointer-events-auto flex items-center justify-center relative active:bg-black/30 transition-colors"
        onTouchStart={() => setTouchingJoystick(true)}
        onTouchMove={handleJoystickMove}
        onTouchEnd={handleJoystickEnd}
      >
        <div 
          className="w-16 h-16 bg-white/40 border-4 border-white/60 rounded-full shadow-lg absolute"
          style={{ 
            transform: `translate(${joystickPos.x}px, ${joystickPos.y}px)`,
            transition: touchingJoystick ? 'none' : 'transform 0.1s ease-out'
          }}
        />
        {/* Directional Hints */}
        <div className="absolute top-2 vt323 text-white/20 text-xs">W</div>
        <div className="absolute bottom-2 vt323 text-white/20 text-xs">S</div>
        <div className="absolute left-2 vt323 text-white/20 text-xs">A</div>
        <div className="absolute right-2 vt323 text-white/20 text-xs">D</div>
      </div>

      {/* Action Buttons Area */}
      <div className="flex flex-col gap-4 items-end pointer-events-auto">
        <div className="flex gap-4">
          <button 
            className="w-20 h-20 minecraft-btn rounded-2xl flex items-center justify-center active:scale-90 transition-transform"
            onTouchStart={(e) => { e.preventDefault(); onAction('break'); }}
          >
            <div className="w-8 h-8 bg-red-500/50 border-2 border-red-500 rounded-sm"></div>
            <span className="absolute -top-6 vt323 text-xs text-white/50 uppercase">Break</span>
          </button>
          <button 
            className="w-20 h-20 minecraft-btn rounded-2xl flex items-center justify-center active:scale-90 transition-transform"
            onTouchStart={(e) => { e.preventDefault(); onAction('place'); }}
          >
            <div className="w-8 h-8 bg-green-500/50 border-2 border-green-500 rounded-sm"></div>
            <span className="absolute -top-6 vt323 text-xs text-white/50 uppercase">Build</span>
          </button>
        </div>
        
        <button 
          className="w-24 h-24 minecraft-btn rounded-full flex items-center justify-center active:scale-90 transition-transform shadow-2xl"
          onTouchStart={(e) => { e.preventDefault(); onJump(); }}
        >
          <svg viewBox="0 0 24 24" className="w-10 h-10 fill-white">
            <path d="M12 4l-8 8h6v8h4v-8h6z" />
          </svg>
          <span className="absolute -top-6 vt323 text-sm text-white/80 uppercase tracking-widest">Jump</span>
        </button>
      </div>
    </div>
  );
};

export default MobileControls;
