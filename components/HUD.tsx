
import React, { useState } from 'react';
import { InventoryItem } from '../types';

interface HUDProps {
  roomId: string;
  activeSlot: number;
  inventory: InventoryItem[];
  onLeave: () => void;
  playerCount?: number;
}

const HUD: React.FC<HUDProps> = ({ roomId, activeSlot, inventory, onLeave, playerCount = 1 }) => {
  const [copied, setCopied] = useState(false);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="fixed inset-0 pointer-events-none p-4 md:p-8 flex flex-col justify-between z-50">
      
      {/* Top UI */}
      <div className="flex justify-between items-start pointer-events-auto">
        <div className="pixel-border p-3 flex items-center gap-4 bg-[#c6c6c6]">
          <div className="flex flex-col">
            <span className="vt323 text-xs text-[#4e4e4e] uppercase">World Seed</span>
            <span className="vt323 text-lg text-[#000] leading-none">{roomId}</span>
          </div>
          <div className="w-1 h-8 bg-[#8b8b8b]"></div>
          <div className="flex flex-col">
            <span className="vt323 text-xs text-[#4e4e4e] uppercase">Players</span>
            <span className="vt323 text-lg text-[#000] leading-none">{playerCount} ONLINE</span>
          </div>
          <div className="w-1 h-8 bg-[#8b8b8b]"></div>
          <button 
            onClick={handleCopyLink}
            className={`minecraft-btn px-4 h-10 vt323 text-sm transition-all ${copied ? 'bg-[#559028] border-[#3a611b]' : ''}`}
          >
            {copied ? 'Copied!' : 'Invite Link'}
          </button>
        </div>

        <button 
          onClick={onLeave}
          className="minecraft-btn px-4 h-10 vt323 text-sm"
        >
          Quit Game
        </button>
      </div>

      {/* Bottom Hotbar */}
      <div className="flex flex-col items-center gap-4 pointer-events-auto">
        <div className="vt323 text-xl text-white drop-shadow-[2px_2px_0px_#000] mb-1 uppercase">
          {inventory[activeSlot]?.label}
        </div>
        
        <div className="flex gap-1 p-1 bg-[#8b8b8b] border-4 border-[#373737] shadow-xl">
          {inventory.map((item, idx) => (
            <div 
              key={item.type}
              className={`
                hotbar-slot flex items-center justify-center relative
                ${activeSlot === idx ? 'active' : ''}
              `}
            >
              <div 
                className="w-8 h-8 shadow-inner" 
                style={{ backgroundColor: item.color }}
              ></div>
              <span className="absolute bottom-0 right-0.5 vt323 text-[10px] text-white/60">
                {idx + 1}
              </span>
            </div>
          ))}
        </div>

        <div className="opacity-40 text-center pb-2">
          <p className="vt323 text-[10px] text-white uppercase tracking-widest drop-shadow-md">
            Waras Singh & Eknoor Singh - Alpha 1.0
          </p>
        </div>
      </div>

    </div>
  );
};

export default HUD;
