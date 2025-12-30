
export type BlockType = 'grass' | 'dirt' | 'stone' | 'cobblestone' | 'wood' | 'leaves' | 'diamond_ore';

export interface VoxelBlock {
  pos: [number, number, number];
  type: BlockType;
}

export interface InventoryItem {
  type: BlockType;
  label: string;
  color: string;
}

export interface ChatMessage {
  id: string;
  sender: string;
  text: string;
  isAI: boolean;
}

export interface Room {
  id: string;
  owner: string;
  participants: string[];
}

export type PlayerMark = 'X' | 'O' | null;

export interface GameState {
  board: PlayerMark[];
  xIsNext: boolean;
  winner: PlayerMark | 'Draw' | null;
  winningLine: number[] | null;
}
