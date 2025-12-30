
import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage } from '../types';

interface ChatProps {
  messages: ChatMessage[];
  onSendMessage: (text: string) => void;
}

const Chat: React.FC<ChatProps> = ({ messages, onSendMessage }) => {
  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim()) {
      onSendMessage(input);
      setInput('');
    }
  };

  return (
    <div className="w-full h-full bg-black/40 border-4 border-[#373737] flex flex-col overflow-hidden">
      <div className="p-3 bg-black/20 border-b-4 border-[#373737]">
        <span className="vt323 text-sm text-white/60 uppercase tracking-widest">Global Chat</span>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-2 vt323 text-sm">
        {messages.map((msg) => (
          <div key={msg.id} className="flex gap-2">
            <span className={`font-bold ${msg.isAI ? 'text-[#4eeded]' : 'text-[#559028]'}`}>
              &lt;{msg.sender}&gt;
            </span>
            <span className="text-white drop-shadow-[1px_1px_0px_rgba(0,0,0,0.5)]">
              {msg.text}
            </span>
          </div>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="p-2 bg-black/40">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type here..."
          className="w-full h-10 bg-black/60 border-2 border-[#373737] px-3 vt323 text-white focus:outline-none focus:border-[#559028] transition-all"
        />
      </form>
    </div>
  );
};

export default Chat;
