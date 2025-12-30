
import React, { useState, useEffect } from 'react';

interface LobbyProps {
  onJoin: (username: string, roomId: string) => void;
  initialRoomId?: string;
}

const Lobby: React.FC<LobbyProps> = ({ onJoin, initialRoomId }) => {
  const [username, setUsername] = useState('');
  const [roomId, setRoomId] = useState('');
  const [view, setView] = useState<'main' | 'join' | 'create'>('main');

  useEffect(() => {
    if (initialRoomId) {
      setRoomId(initialRoomId);
      setView('join');
    }
  }, [initialRoomId]);

  const generateRoomCode = () => {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
  };

  const handleStart = (e: React.FormEvent, customRoomId?: string) => {
    e.preventDefault();
    const finalRoom = customRoomId || roomId;
    if (username.trim() && finalRoom.trim()) {
      onJoin(username, finalRoom.toUpperCase());
    }
  };

  const renderMain = () => (
    <div className="space-y-4 w-full">
      <button 
        onClick={() => setView('create')}
        className="w-full h-16 minecraft-btn text-2xl flex items-center justify-center gap-3"
      >
        <span>Create New World</span>
      </button>
      <button 
        onClick={() => setView('join')}
        className="w-full h-16 minecraft-btn text-2xl flex items-center justify-center gap-3"
      >
        <span>Join Existing World</span>
      </button>
    </div>
  );

  const renderJoin = () => (
    <form onSubmit={(e) => handleStart(e)} className="space-y-4 w-full">
      <div className="space-y-1">
        <label className="vt323 text-lg text-[#373737] uppercase ml-1">Enter Player Name</label>
        <input 
          type="text" 
          placeholder="STEVE"
          value={username}
          onChange={(e) => setUsername(e.target.value.toUpperCase().slice(0, 10))}
          className="w-full h-12 bg-white border-4 border-[#373737] px-4 vt323 text-xl focus:outline-none"
          required
        />
      </div>
      <div className="space-y-1">
        <label className="vt323 text-lg text-[#373737] uppercase ml-1">Enter World Code</label>
        <input 
          type="text" 
          placeholder="XXXXXX"
          value={roomId}
          onChange={(e) => setRoomId(e.target.value.toUpperCase().slice(0, 8))}
          className="w-full h-12 bg-white border-4 border-[#373737] px-4 vt323 text-xl focus:outline-none"
          required
        />
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={() => setView('main')} className="minecraft-btn flex-1 h-14 vt323 text-xl">Back</button>
        <button type="submit" className="minecraft-btn flex-[2] h-14 vt323 text-xl bg-[#559028] border-[#3a611b]">Join Session</button>
      </div>
    </form>
  );

  const renderCreate = () => (
    <form onSubmit={(e) => handleStart(e, generateRoomCode())} className="space-y-4 w-full">
      <div className="space-y-1">
        <label className="vt323 text-lg text-[#373737] uppercase ml-1">Choose Player Name</label>
        <input 
          type="text" 
          placeholder="ALEX"
          value={username}
          onChange={(e) => setUsername(e.target.value.toUpperCase().slice(0, 10))}
          className="w-full h-12 bg-white border-4 border-[#373737] px-4 vt323 text-xl focus:outline-none"
          required
        />
      </div>
      <div className="p-4 bg-black/5 border-2 border-dashed border-[#373737]/20 text-center">
        <p className="vt323 text-sm text-[#4e4e4e] uppercase">A unique World Seed will be generated</p>
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={() => setView('main')} className="minecraft-btn flex-1 h-14 vt323 text-xl">Back</button>
        <button type="submit" className="minecraft-btn flex-[2] h-14 vt323 text-xl bg-[#559028] border-[#3a611b]">Create World</button>
      </div>
    </form>
  );

  return (
    <div className="fixed inset-0 bg-[#74ccf4] flex flex-col items-center justify-center p-6 overflow-hidden">
      {/* Background World Decoration */}
      <div className="absolute bottom-0 w-full h-1/4 bg-[#559028] border-t-8 border-[#3a611b]"></div>
      
      {/* Pixel Clouds */}
      <div className="absolute top-10 left-[10%] w-24 h-12 bg-white border-b-4 border-gray-200"></div>
      <div className="absolute top-20 right-[15%] w-32 h-16 bg-white border-b-4 border-gray-200"></div>

      <div className="w-full max-w-sm pixel-border p-8 space-y-8 animate-in fade-in zoom-in duration-500 relative z-10">
        <div className="text-center space-y-2">
          <h1 className="text-4xl md:text-5xl font-black vt323 text-[#373737] tracking-tight leading-none drop-shadow-md">
            BLOCKKKKKY<br/><span className="text-[#559028]">CRAFT</span>
          </h1>
          <p className="vt323 text-sm text-[#4e4e4e] uppercase tracking-widest">Multiplayer Alpha - Android 15</p>
        </div>

        <div className="min-h-[220px] flex items-center">
          {view === 'main' && renderMain()}
          {view === 'join' && renderJoin()}
          {view === 'create' && renderCreate()}
        </div>

        <div className="pt-6 border-t-4 border-[#373737]/10 flex flex-col items-center gap-1">
          <p className="vt323 text-[10px] text-[#4e4e4e] uppercase tracking-widest">Engineered by</p>
          <div className="flex gap-4">
            <span className="vt323 text-sm text-[#3a611b] font-bold">WARAS SINGH</span>
            <span className="vt323 text-sm text-[#3a611b] font-bold">EKNOOR SINGH</span>
          </div>
        </div>
      </div>
      
      <div className="fixed bottom-4 text-center opacity-40">
         <p className="vt323 text-xs text-[#373737]">SHARE YOUR SEED CODE TO PLAY TOGETHER</p>
      </div>
    </div>
  );
};

export default Lobby;
