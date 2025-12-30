
import React, { useState, useEffect } from 'react';
import Lobby from './components/Lobby';
import WorldView from './components/WorldView';

const App: React.FC = () => {
  const [user, setUser] = useState<string | null>(null);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [initialRoomId, setInitialRoomId] = useState<string>('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const room = params.get('room');
    if (room) setInitialRoomId(room.toUpperCase());
  }, []);

  const handleJoin = (username: string, rId: string) => {
    setUser(username);
    setRoomId(rId);
    const newUrl = window.location.protocol + "//" + window.location.host + window.location.pathname + `?room=${rId}`;
    window.history.pushState({ path: newUrl }, '', newUrl);
  };

  const handleLeave = () => {
    setRoomId(null);
    const cleanUrl = window.location.protocol + "//" + window.location.host + window.location.pathname;
    window.history.pushState({ path: cleanUrl }, '', cleanUrl);
  };

  return (
    <div className="w-full h-screen">
      {!roomId ? (
        <Lobby onJoin={handleJoin} initialRoomId={initialRoomId} />
      ) : (
        <WorldView 
          user={user!} 
          roomId={roomId} 
          onLeave={handleLeave} 
        />
      )}
    </div>
  );
};

export default App;
