
import React, { useState, useEffect } from 'react';
import { Room, PlayerMark, GameState, ChatMessage } from '../types';
import Chat from './Chat';
import { getAIChatResponse } from '../services/geminiService';

interface GameViewProps {
  room: Room;
  user: string;
  onLeave: () => void;
}

const calculateWinner = (squares: PlayerMark[]): { winner: PlayerMark | 'Draw'; line: number[] | null } => {
  const lines = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
  ];
  for (let i = 0; i < lines.length; i++) {
    const [a, b, c] = lines[i];
    if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c]) {
      return { winner: squares[a], line: lines[i] };
    }
  }
  if (!squares.includes(null)) return { winner: 'Draw', line: null };
  return { winner: null, line: null };
};

const GameView: React.FC<GameViewProps> = ({ room, user, onLeave }) => {
  const [game, setGame] = useState<GameState>({
    board: Array(9).fill(null),
    xIsNext: true,
    winner: null,
    winningLine: null
  });
  const [copied, setCopied] = useState(false);

  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const addMessage = (sender: string, text: string, isAI: boolean) => {
    const newMessage: ChatMessage = {
      id: Math.random().toString(36).substr(2, 9),
      sender,
      text,
      isAI
    };
    setMessages(prev => [...prev.slice(-20), newMessage]);
  };

  const handleSendMessage = async (text: string) => {
    addMessage(user, text, false);
    const boardState = game.board.map(b => b || "-").join("");
    const aiResponse = await getAIChatResponse(text, `Board: ${boardState}. Winner: ${game.winner || 'None'}`);
    addMessage("Neon", aiResponse, true);
  };

  const handleClick = (i: number) => {
    if (game.board[i] || game.winner) return;
    
    const nextBoard = [...game.board];
    nextBoard[i] = game.xIsNext ? 'X' : 'O';
    
    const { winner, line } = calculateWinner(nextBoard);
    
    setGame({
      board: nextBoard,
      xIsNext: !game.xIsNext,
      winner,
      winningLine: line
    });

    if (window.navigator.vibrate) window.navigator.vibrate(15);
  };

  const resetGame = () => {
    setGame({
      board: Array(9).fill(null),
      xIsNext: true,
      winner: null,
      winningLine: null
    });
    addMessage("Neon", "Grid wiped. New cycle initiated.", true);
  };

  const copyInviteLink = () => {
    const url = window.location.href;
    navigator.clipboard.writeText(url);
    setCopied(true);
    if (window.navigator.vibrate) window.navigator.vibrate(20);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="w-full max-w-5xl flex flex-col lg:flex-row items-start justify-center gap-10 relative z-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
      
      {/* Game Core */}
      <div className="flex-1 w-full flex flex-col items-center gap-8">
        <div className="w-full glass rounded-[3rem] p-6 flex justify-between items-center border-white/5 shadow-[0_0_50px_rgba(0,0,0,0.5)]">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
              <span className="font-black text-xl">S</span>
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] font-black text-white/30 uppercase tracking-widest">Sector</span>
              <span className="text-xl font-black text-white tracking-tighter">{room.id}</span>
            </div>
          </div>
          <div className="flex gap-3">
            <button 
              onClick={copyInviteLink}
              className={`px-6 h-12 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all border ${copied ? 'bg-green-500/20 border-green-500 text-green-400' : 'bg-white/5 border-white/10 hover:border-cyan-500/50'}`}
            >
              {copied ? 'Link Copied!' : 'Copy Invite Link'}
            </button>
            <button 
              onClick={onLeave}
              className="px-6 h-12 bg-white/5 hover:bg-red-500/20 border border-white/10 hover:border-red-500/50 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all"
            >
              Exit
            </button>
          </div>
        </div>

        {/* Players */}
        <div className="w-full flex justify-between items-center px-10">
          <div className={`flex flex-col items-center gap-3 transition-all duration-500 ${game.xIsNext ? 'scale-110' : 'opacity-30'}`}>
            <div className="w-20 h-20 glass rounded-3xl border-cyan-500/40 flex items-center justify-center text-4xl font-black text-cyan-400 neon-text-cyan shadow-[0_0_30px_rgba(34,211,238,0.2)]">X</div>
            <span className="text-[11px] font-black uppercase tracking-widest text-cyan-400">{user}</span>
          </div>
          
          <div className="flex flex-col items-center">
            {game.winner ? (
              <div className="text-center animate-bounce">
                <span className="text-[10px] font-black text-yellow-400 uppercase tracking-widest block mb-1">Victor</span>
                <span className="text-4xl font-black italic text-white uppercase tracking-tighter">{game.winner}</span>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-white/20 rounded-full animate-pulse"></div>
                <span className="text-[10px] font-black text-white/20 uppercase tracking-[0.5em]">Active Turn</span>
                <div className="w-2 h-2 bg-white/20 rounded-full animate-pulse"></div>
              </div>
            )}
          </div>

          <div className={`flex flex-col items-center gap-3 transition-all duration-500 ${!game.xIsNext ? 'scale-110' : 'opacity-30'}`}>
            <div className="w-20 h-20 glass rounded-3xl border-pink-500/40 flex items-center justify-center text-4xl font-black text-pink-400 neon-text-pink shadow-[0_0_30px_rgba(244,114,182,0.2)]">O</div>
            <span className="text-[11px] font-black uppercase tracking-widest text-pink-400">Neural_Link</span>
          </div>
        </div>

        {/* The Grid */}
        <div className="grid grid-cols-3 gap-6 p-6 glass rounded-[4rem] border-white/5 shadow-2xl relative">
          {game.board.map((cell, idx) => {
            const isWinning = game.winningLine?.includes(idx);
            return (
              <button
                key={idx}
                onClick={() => handleClick(idx)}
                disabled={!!game.winner}
                className={`
                  w-24 h-24 sm:w-32 sm:h-32 rounded-[2.5rem] border border-white/10 flex items-center justify-center text-5xl font-black transition-all duration-300
                  ${cell === 'X' ? 'text-cyan-400 neon-text-cyan' : cell === 'O' ? 'text-pink-400 neon-text-pink' : 'hover:bg-white/5'}
                  ${isWinning ? (cell === 'X' ? 'bg-cyan-500/20 border-cyan-400 scale-105 shadow-[0_0_40px_rgba(34,211,238,0.4)]' : 'bg-pink-500/20 border-pink-400 scale-105 shadow-[0_0_40px_rgba(244,114,182,0.4)]') : 'bg-white/[0.02]'}
                  ${!cell && !game.winner ? 'cursor-pointer active:scale-90' : 'cursor-default'}
                `}
              >
                {cell}
              </button>
            );
          })}
        </div>

        {game.winner && (
          <button 
            onClick={resetGame}
            className="px-10 h-20 bg-white text-black rounded-3xl font-black uppercase tracking-widest text-xs hover:scale-105 active:scale-95 transition-all shadow-[0_20px_60px_rgba(255,255,255,0.2)]"
          >
            Reset Sequence
          </button>
        )}
      </div>

      {/* Side Chat Interface */}
      <div className="w-full lg:w-80 h-full lg:h-[600px] flex flex-col">
        <Chat messages={messages} onSendMessage={handleSendMessage} />
      </div>

      <div className="fixed bottom-3 left-1/2 -translate-x-1/2 w-32 h-1 bg-white/5 rounded-full pointer-events-none"></div>
    </div>
  );
};

export default GameView;
