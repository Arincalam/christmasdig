
export type AIPersona = 'Owner' | 'Expert' | 'Developer' | 'Knowing';

export type EventMap = 'CHRISTMAS' | 'SUMMER' | 'EASTER' | 'NEW_YEAR' | 'BLOOD_MOON' | 'VOID';

export interface LuckEvent {
  name: string;
  multiplier: number;
  icon: string;
  color: string;
}

export interface Mutation {
  id: string;
  name: string;
  color: string;
  rarity: 'Common' | 'Rare' | 'Legendary' | 'Cursed' | 'Void';
  isActive: boolean;
}

export interface Gift {
  id: string;
  name: string;
  description: string;
  rarity: 'Common' | 'Rare' | 'Legendary' | 'Supreme' | 'Admin Exclusive' | 'BLOOD MOON' | 'EVIL';
  icon: string;
  multiplier?: string;
  level?: number | string;
}

export enum GameState {
  IDLE = 'IDLE',
  DIGGING = 'DIGGING',
  FOUND = 'FOUND',
  REDEEMED = 'REDEEMED'
}
