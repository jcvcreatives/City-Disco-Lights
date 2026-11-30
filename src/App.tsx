import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Crown,
  Heart,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Plus,
  RotateCw,
  Smartphone,
  Sparkles,
  Star,
  Trash2,
  Upload,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  BeatPattern,
  ClubSongTrack,
  INITIAL_CLUB_SONGS,
  PRESET_BEAT_PATTERNS,
  soundEngine,
} from './audio/soundEngine';
import {
  formatCompactStreamTitle,
  streamingMusicManager,
  StreamingStateSnapshot,
} from './audio/streamingMusicManager';
import { BeatAndMusicStudioModal } from './components/BeatAndMusicStudioModal';
import { HypeBlastEvent, HypeBlastOverlay } from './components/HypeBlastOverlay';
import { InteractiveQuestChallengeModal } from './components/InteractiveQuestChallengeModal';
import {
  ClubSimulationMetrics,
  DayNightCycleReport,
  getClubMoodLightingProfile,
  IsometricClubCanvas,
  SpriteMoodInfo,
} from './components/IsometricClubCanvas';
import {
  ActiveBoothBottleService,
  CATALOG_ITEMS,
  CatalogItem,
  ClubGossipCategory,
  ClubGossipPost,
  createNextTierQuest,
  DecorSubCategory,
  DRINK_MIXES,
  FloatingText,
  FloorLevel,
  getGuestOutfitRarityProfile,
  GuestAgent,
  INITIAL_PLACED_ITEMS,
  INITIAL_QUESTS,
  INITIAL_STAFF_MEMBERS,
  isVipBoothCatalogId,
  LEVEL_1_DIVE_BAR_ITEMS,
  OutfitRarityProfile,
  ParkingUpgradeState,
  PlacedItem,
  QuestCategoryTag,
  QuestTask,
  QuestTrackType,
  STAFF_CATALOG,
  StaffCatalogItem,
  StaffMemberAgent,
  VIP_BOTTLE_SERVICE_TRAYS,
  VIP_HOTSPOT_ITEMS,
  VipBottleServiceTray,
} from './types/game';
import {
  buildStaffStationPath,
  canPlaceItem,
  DOOR_COORD,
  getCatalogItem,
  getRotatedFootprint,
  GRID_SIZE,
  STAIRS_COORD,
} from './utils/pathfinding';
import {
  assetManager,
  SPRITE_ASSET_DEFINITIONS,
  SpriteAssetKey,
} from './utils/assetManager';

type DockTabId =
  | 'TONIGHT'
  | 'DRESSING'
  | 'STAFF'
  | 'DECORATE'
  | 'CELEBS'
  | 'PARTIES'
  | 'TROPHIES'
  | 'SETTINGS'
  | null;

type TopLeftModalId = 'GENRE' | 'BASS' | 'DEDICATE' | null;

const STAFF_FIRST_NAMES: Record<StaffCatalogItem['role'], string[]> = {
  BARTENDER: ['Roxy', 'Jett', 'Vesper', 'Kobe', 'Nyx', 'Zane'],
  BOUNCER: ['Marcus', 'Titan', 'Knox', 'Jaxon', 'Rex', 'Vance'],
  WAITER: ['Skye', 'Pixel', 'Nova', 'Cleo', 'Lyra', 'Tori'],
};

const CELEBRITY_NAMES = [
  'DJ Daft Nova',
  'Kyra Vance (Pop Icon)',
  'Jax Sterling (Synth King)',
  'Luna Eclipse (Supermodel)',
];

const INITIAL_GUESTS: GuestAgent[] = [
  // Well-separated dancers across the 4x4 sunken neon dance floor (natural personal space between each dancer)
  {
    id: 'g_dance_1',
    name: 'Leo',
    isCelebrity: false,
    floor: 1,
    targetFloor: 1,
    gridX: 2.35,
    gridY: 2.45,
    path: [],
    state: 'DANCER_MOVES',
    stateTimer: 11,
    patience: 92,
    hype: 88,
    bubble: 'MUSIC',
    bubbleTimer: 9,
    shirtColor: '#22d3ee',
    hairColor: '#1e1b4b',
    pantsColor: '#1e3a8a',
    cashSpent: 45,
    danceMove: 'TWO_STEP_GROOVE',
    danceMoveTimer: 3.8,
    dancePhaseOffset: 0.4,
    danceTempoMul: 0.92,
    danceEnergy: 0.88,
    danceAsymmetry: 1,
  },
  {
    id: 'g_dance_2',
    name: 'Mia J.',
    isCelebrity: false,
    floor: 1,
    targetFloor: 1,
    gridX: 4.55,
    gridY: 4.85,
    path: [],
    state: 'DANCER_MOVES',
    stateTimer: 14,
    patience: 96,
    hype: 94,
    bubble: 'COCKTAIL',
    bubbleTimer: 10,
    shirtColor: '#f43f5e',
    hairColor: '#0D0D14',
    pantsColor: '#1e293b',
    cashSpent: 90,
    danceMove: 'LATIN_SALSA_SWAY',
    danceMoveTimer: 4.2,
    dancePhaseOffset: 1.7,
    danceTempoMul: 1.04,
    danceEnergy: 0.98,
    danceAsymmetry: -1,
  },
  {
    id: 'g_dance_3',
    name: 'Zoe',
    isCelebrity: false,
    floor: 1,
    targetFloor: 1,
    gridX: 3.55,
    gridY: 3.55,
    path: [],
    state: 'DANCER_MOVES',
    stateTimer: 12.5,
    patience: 90,
    hype: 92,
    bubble: 'VIP_CROWN',
    bubbleTimer: 8,
    shirtColor: '#a855f7',
    hairColor: '#facc15',
    pantsColor: '#0f172a',
    cashSpent: 120,
    danceMove: 'DISCO_POINT',
    danceMoveTimer: 3.6,
    dancePhaseOffset: 2.9,
    danceTempoMul: 0.98,
    danceEnergy: 1.08,
    danceAsymmetry: 1,
  },
  {
    id: 'g_dance_4',
    name: 'Kai',
    isCelebrity: false,
    floor: 1,
    targetFloor: 1,
    gridX: 5.35,
    gridY: 2.55,
    path: [],
    state: 'DANCER_MOVES',
    stateTimer: 13,
    patience: 92,
    hype: 88,
    bubble: 'CASH',
    bubbleTimer: 7,
    shirtColor: '#84cc16',
    hairColor: '#7c2d12',
    pantsColor: '#1e3a8a',
    cashSpent: 65,
    danceMove: 'HIP_HOP_BOUNCE',
    danceMoveTimer: 4.0,
    dancePhaseOffset: 4.1,
    danceTempoMul: 0.88,
    danceEnergy: 1.02,
    danceAsymmetry: -1,
  },
  {
    id: 'g_dance_5',
    name: 'Aria',
    isCelebrity: false,
    floor: 1,
    targetFloor: 1,
    gridX: 5.45,
    gridY: 4.15,
    path: [],
    state: 'DANCER_MOVES',
    stateTimer: 11.5,
    patience: 90,
    hype: 92,
    bubble: 'SPARKLE',
    bubbleTimer: 8,
    shirtColor: '#ec4899',
    hairColor: '#451a03',
    pantsColor: '#1e1b4b',
    cashSpent: 80,
    danceMove: 'HOUSE_JACK',
    danceMoveTimer: 3.9,
    dancePhaseOffset: 5.2,
    danceTempoMul: 1.12,
    danceEnergy: 1.05,
    danceAsymmetry: 1,
  },
  {
    id: 'g_dance_6',
    name: 'Kyra Vance (Pop Icon)',
    isCelebrity: true,
    floor: 1,
    targetFloor: 1,
    gridX: 2.35,
    gridY: 4.15,
    path: [],
    state: 'DANCER_MOVES',
    stateTimer: 10.5,
    patience: 94,
    hype: 98,
    bubble: 'VIP_CROWN',
    bubbleTimer: 9,
    shirtColor: '#facc15',
    hairColor: '#f8fafc',
    pantsColor: '#1e293b',
    cashSpent: 220,
    danceMove: 'CHILL_DRINK_VIBE',
    danceMoveTimer: 4.1,
    dancePhaseOffset: 1.1,
    danceTempoMul: 0.84,
    danceEnergy: 0.78,
    danceAsymmetry: -1,
  },
  {
    id: 'g_dance_7',
    name: 'Tori',
    isCelebrity: false,
    floor: 1,
    targetFloor: 1,
    gridX: 3.15,
    gridY: 5.45,
    path: [],
    state: 'DANCER_MOVES',
    stateTimer: 12,
    patience: 91,
    hype: 87,
    bubble: 'CASH',
    bubbleTimer: 6.5,
    shirtColor: '#f97316',
    hairColor: '#111116',
    pantsColor: '#0f172a',
    cashSpent: 75,
    danceMove: 'HANDS_UP_EUPHORIA',
    danceMoveTimer: 3.7,
    dancePhaseOffset: 2.3,
    danceTempoMul: 1.08,
    danceEnergy: 1.14,
    danceAsymmetry: 1,
  },
  {
    id: 'g_dance_8',
    name: 'Vance',
    isCelebrity: false,
    floor: 1,
    targetFloor: 1,
    gridX: 3.85,
    gridY: 2.25,
    path: [],
    state: 'DANCER_MOVES',
    stateTimer: 11,
    patience: 89,
    hype: 86,
    bubble: 'MUSIC',
    bubbleTimer: 7.5,
    shirtColor: '#eab308',
    hairColor: '#7c2d12',
    pantsColor: '#1e293b',
    cashSpent: 60,
    danceMove: 'SHUFFLE_STEP',
    danceMoveTimer: 4.4,
    dancePhaseOffset: 3.5,
    danceTempoMul: 1.16,
    danceEnergy: 0.96,
    danceAsymmetry: -1,
  },
  // Patrons Sitting on Tufted Purple VIP Booth Sofas along Back-Left Wall (occupying distinct sofa cushions)
  {
    id: 'g_vip_sofa_1',
    name: 'Milo',
    isCelebrity: false,
    floor: 1,
    targetFloor: 1,
    gridX: 0.28,
    gridY: 1.32,
    path: [],
    state: 'RESTING_AT_SEAT',
    stateTimer: 16,
    patience: 92,
    hype: 84,
    bubble: 'CASH',
    bubbleTimer: 7,
    shirtColor: '#0284c7',
    hairColor: '#dc2626',
    pantsColor: '#334155',
    cashSpent: 90,
    seatPosture: 'SITTING_SOFA',
    facingDir: 'SE',
    assignedSlotId: 'init_couch_left1_sofa_0',
  },
  {
    id: 'g_vip_sofa_2',
    name: 'Sienna',
    isCelebrity: false,
    floor: 1,
    targetFloor: 1,
    gridX: 0.28,
    gridY: 2.0,
    path: [],
    state: 'RESTING_AT_SEAT',
    stateTimer: 17,
    patience: 94,
    hype: 86,
    bubble: 'CHAT',
    bubbleTimer: 8,
    shirtColor: '#a855f7',
    hairColor: '#111116',
    pantsColor: '#1e293b',
    cashSpent: 110,
    seatPosture: 'SITTING_SOFA',
    facingDir: 'SE',
    assignedSlotId: 'init_couch_left1_sofa_1',
  },
  {
    id: 'g_vip_sofa_3',
    name: 'Jax Sterling (Synth King)',
    isCelebrity: true,
    floor: 1,
    targetFloor: 1,
    gridX: 0.28,
    gridY: 2.68,
    path: [],
    state: 'RESTING_AT_SEAT',
    stateTimer: 15,
    patience: 96,
    hype: 97,
    bubble: 'VIP_CROWN',
    bubbleTimer: 8,
    shirtColor: '#facc15',
    hairColor: '#1e1b4b',
    pantsColor: '#0f172a',
    cashSpent: 260,
    seatPosture: 'SITTING_SOFA',
    facingDir: 'SE',
    assignedSlotId: 'init_couch_left1_sofa_2',
  },
  {
    id: 'g_vip_sofa_4',
    name: 'Nyx',
    isCelebrity: false,
    floor: 1,
    targetFloor: 1,
    gridX: 0.28,
    gridY: 4.32,
    path: [],
    state: 'RESTING_AT_SEAT',
    stateTimer: 14.5,
    patience: 91,
    hype: 85,
    bubble: 'COCKTAIL',
    bubbleTimer: 7,
    shirtColor: '#ec4899',
    hairColor: '#f8fafc',
    pantsColor: '#1e293b',
    cashSpent: 105,
    seatPosture: 'SITTING_SOFA',
    facingDir: 'SE',
    assignedSlotId: 'init_couch_left2_sofa_0',
  },
  {
    id: 'g_vip_sofa_5',
    name: 'Kobe',
    isCelebrity: false,
    floor: 1,
    targetFloor: 1,
    gridX: 0.28,
    gridY: 5.0,
    path: [],
    state: 'RESTING_AT_SEAT',
    stateTimer: 18,
    patience: 95,
    hype: 89,
    bubble: 'SPARKLE',
    bubbleTimer: 9,
    shirtColor: '#14b8a6',
    hairColor: '#451a03',
    pantsColor: '#1e1b4b',
    cashSpent: 120,
    seatPosture: 'SITTING_SOFA',
    facingDir: 'SE',
    assignedSlotId: 'init_couch_left2_sofa_1',
  },
  // Patrons Sitting in BOTH Cushioned Club Chairs & Standing Beside High-Top Cocktail Tables (never on top of the tables!)
  {
    id: 'g_seat_bistro_1',
    name: 'Kira R.',
    isCelebrity: false,
    floor: 1,
    targetFloor: 1,
    gridX: 1.14,
    gridY: 7.52,
    path: [],
    state: 'RESTING_AT_SEAT',
    stateTimer: 15,
    patience: 91,
    hype: 85,
    bubble: 'COCKTAIL',
    bubbleTimer: 7.5,
    shirtColor: '#38bdf8',
    hairColor: '#facc15',
    pantsColor: '#0f172a',
    cashSpent: 95,
    seatPosture: 'SITTING_CHAIR',
    facingDir: 'SE',
    assignedSlotId: 'init_table_1_chair_back',
  },
  {
    id: 'g_seat_bistro_2',
    name: 'Liam',
    isCelebrity: false,
    floor: 1,
    targetFloor: 1,
    gridX: 1.86,
    gridY: 7.48,
    path: [],
    state: 'RESTING_AT_SEAT',
    stateTimer: 14.5,
    patience: 90,
    hype: 84,
    bubble: 'CHAT',
    bubbleTimer: 6.5,
    shirtColor: '#22c55e',
    hairColor: '#451a03',
    pantsColor: '#1e293b',
    cashSpent: 85,
    seatPosture: 'SITTING_CHAIR',
    facingDir: 'NW',
    assignedSlotId: 'init_table_1_chair_front',
  },
  {
    id: 'g_seat_bistro_3',
    name: 'Maya',
    isCelebrity: false,
    floor: 1,
    targetFloor: 1,
    gridX: 4.14,
    gridY: 7.52,
    path: [],
    state: 'RESTING_AT_SEAT',
    stateTimer: 16,
    patience: 93,
    hype: 87,
    bubble: 'COCKTAIL',
    bubbleTimer: 7.0,
    shirtColor: '#f43f5e',
    hairColor: '#1e1b4b',
    pantsColor: '#0f172a',
    cashSpent: 105,
    seatPosture: 'SITTING_CHAIR',
    facingDir: 'SE',
    assignedSlotId: 'init_table_2_chair_back',
  },
  {
    id: 'g_seat_bistro_4',
    name: 'Zane',
    isCelebrity: false,
    floor: 1,
    targetFloor: 1,
    gridX: 4.86,
    gridY: 7.48,
    path: [],
    state: 'RESTING_AT_SEAT',
    stateTimer: 15.5,
    patience: 92,
    hype: 86,
    bubble: 'MUSIC',
    bubbleTimer: 7.0,
    shirtColor: '#38bdf8',
    hairColor: '#78350f',
    pantsColor: '#1e293b',
    cashSpent: 95,
    seatPosture: 'SITTING_CHAIR',
    facingDir: 'NW',
    assignedSlotId: 'init_table_2_chair_front',
  },
  {
    id: 'g_table_stand_1',
    name: 'Mia H.',
    isCelebrity: false,
    floor: 1,
    targetFloor: 1,
    gridX: 4.54,
    gridY: 7.96,
    path: [],
    state: 'RESTING_AT_SEAT',
    stateTimer: 14.0,
    patience: 94,
    hype: 90,
    bubble: 'SPARKLE',
    bubbleTimer: 8.0,
    shirtColor: '#a855f7',
    hairColor: '#facc15',
    pantsColor: '#1e1b4b',
    cashSpent: 110,
    seatPosture: 'STANDING_TABLE',
    facingDir: 'NW',
    assignedSlotId: 'init_table_2_stand_front',
  },
  // Patrons Occupying ALL 6 Bar Stools Along the Right-Side Bar Counters (8.36, gy = 2.5, 3.5, 4.5, 5.5, 6.5, 7.5)
  {
    id: 'g_bar_1',
    name: 'Roxy',
    isCelebrity: false,
    floor: 1,
    targetFloor: 1,
    gridX: 8.36,
    gridY: 2.5,
    path: [],
    state: 'ORDERING_DRINK',
    stateTimer: 11.5,
    patience: 93,
    hype: 86,
    bubble: 'COCKTAIL',
    bubbleTimer: 7,
    shirtColor: '#38bdf8',
    hairColor: '#111116',
    pantsColor: '#1e293b',
    cashSpent: 85,
    seatPosture: 'SITTING_STOOL',
    facingDir: 'NW',
    assignedSlotId: 'init_bar_1_stool_0',
  },
  {
    id: 'g_bar_2',
    name: 'Ivy W.',
    isCelebrity: false,
    floor: 1,
    targetFloor: 1,
    gridX: 8.36,
    gridY: 3.5,
    path: [],
    state: 'ORDERING_DRINK',
    stateTimer: 13.0,
    patience: 92,
    hype: 85,
    bubble: 'COCKTAIL',
    bubbleTimer: 6,
    shirtColor: '#10b981',
    hairColor: '#78350f',
    pantsColor: '#1e293b',
    cashSpent: 90,
    seatPosture: 'SITTING_STOOL',
    facingDir: 'NW',
    assignedSlotId: 'init_bar_1_stool_1',
  },
  {
    id: 'g_bar_3',
    name: 'Jett',
    isCelebrity: false,
    floor: 1,
    targetFloor: 1,
    gridX: 8.36,
    gridY: 4.5,
    path: [],
    state: 'ORDERING_DRINK',
    stateTimer: 10.5,
    patience: 91,
    hype: 87,
    bubble: 'BEER',
    bubbleTimer: 6.5,
    shirtColor: '#f97316',
    hairColor: '#451a03',
    pantsColor: '#0f172a',
    cashSpent: 80,
    seatPosture: 'SITTING_STOOL',
    facingDir: 'NW',
    assignedSlotId: 'init_bar_1_stool_2',
  },
  {
    id: 'g_bar_4',
    name: 'Lyra',
    isCelebrity: false,
    floor: 1,
    targetFloor: 1,
    gridX: 8.36,
    gridY: 5.5,
    path: [],
    state: 'ORDERING_DRINK',
    stateTimer: 12.0,
    patience: 95,
    hype: 89,
    bubble: 'CHAT',
    bubbleTimer: 7.5,
    shirtColor: '#a855f7',
    hairColor: '#facc15',
    pantsColor: '#1e1b4b',
    cashSpent: 100,
    seatPosture: 'SITTING_STOOL',
    facingDir: 'NW',
    assignedSlotId: 'init_bar_2_stool_0',
  },
  {
    id: 'g_bar_stand_2',
    name: 'Cleo',
    isCelebrity: false,
    floor: 1,
    targetFloor: 1,
    gridX: 8.36,
    gridY: 6.5,
    path: [],
    state: 'ORDERING_DRINK',
    stateTimer: 11.0,
    patience: 94,
    hype: 88,
    bubble: 'SPARKLE',
    bubbleTimer: 7,
    shirtColor: '#ec4899',
    hairColor: '#facc15',
    pantsColor: '#111116',
    cashSpent: 115,
    seatPosture: 'SITTING_STOOL',
    facingDir: 'NW',
    assignedSlotId: 'init_bar_2_stool_1',
  },
  {
    id: 'g_bar_6',
    name: 'Nova',
    isCelebrity: false,
    floor: 1,
    targetFloor: 1,
    gridX: 8.36,
    gridY: 7.5,
    path: [],
    state: 'ORDERING_DRINK',
    stateTimer: 12.5,
    patience: 93,
    hype: 88,
    bubble: 'COCKTAIL',
    bubbleTimer: 8,
    shirtColor: '#22d3ee',
    hairColor: '#dc2626',
    pantsColor: '#1e293b',
    cashSpent: 95,
    seatPosture: 'SITTING_STOOL',
    facingDir: 'NW',
    assignedSlotId: 'init_bar_2_stool_2',
  },
  // Guests queuing outside
  {
    id: 'g_queue_1',
    name: 'Chloe',
    isCelebrity: false,
    floor: 1,
    targetFloor: 1,
    gridX: 1.65,
    gridY: 10.42,
    path: [],
    state: 'QUEUEING',
    stateTimer: 2.5,
    patience: 90,
    hype: 75,
    bubble: 'CHAT',
    bubbleTimer: 6,
    shirtColor: '#a855f7',
    hairColor: '#b45309',
    pantsColor: '#1e1b4b',
    cashSpent: 0,
  },
  {
    id: 'g_queue_2',
    name: 'Dante',
    isCelebrity: false,
    floor: 1,
    targetFloor: 1,
    gridX: 0.77,
    gridY: 10.56,
    path: [],
    state: 'QUEUEING',
    stateTimer: 4.0,
    patience: 88,
    hype: 72,
    bubble: 'MUSIC',
    bubbleTimer: 7,
    shirtColor: '#6366f1',
    hairColor: '#451a03',
    pantsColor: '#1e293b',
    cashSpent: 0,
  },
  // Sprites lined up outside at the Right-Side Road Taxi Stand waiting for a taxi/pickup ride
  {
    id: 'g_right_ride_waiter_1',
    name: 'Julian',
    isCelebrity: false,
    floor: 1,
    targetFloor: 1,
    gridX: 10.82,
    gridY: 6.18,
    path: [],
    state: 'WALKING_TO_CAR',
    stateTimer: 2.0,
    patience: 95,
    hype: 90,
    bubble: 'SPARKLE',
    bubbleTimer: 6,
    shirtColor: '#facc15',
    hairColor: '#111116',
    pantsColor: '#1e293b',
    cashSpent: 140,
    carId: 'WAIT_RIGHT_RIDE_SIGN',
    facingDir: 'SE',
    chatText: 'Hailing a cab outside at the Taxi Stand! 🚕👋',
    chatTimer: 6.0,
  },
  {
    id: 'g_right_ride_waiter_2',
    name: 'Sienna',
    isCelebrity: false,
    floor: 1,
    targetFloor: 1,
    gridX: 10.82,
    gridY: 6.9,
    path: [],
    state: 'WALKING_TO_CAR',
    stateTimer: 2.4,
    patience: 94,
    hype: 86,
    bubble: 'CHAT',
    bubbleTimer: 5,
    shirtColor: '#ec4899',
    hairColor: '#451a03',
    pantsColor: '#0f172a',
    cashSpent: 115,
    carId: 'WAIT_RIGHT_RIDE_SIGN',
    facingDir: 'SE',
    chatText: 'Lined up outside at the Taxi Stand for my ride! 🚕✨',
    chatTimer: 5.5,
  },
  {
    id: 'g_right_ride_waiter_3',
    name: 'Mateo',
    isCelebrity: false,
    floor: 1,
    targetFloor: 1,
    gridX: 10.82,
    gridY: 7.62,
    path: [],
    state: 'WALKING_TO_CAR',
    stateTimer: 2.8,
    patience: 92,
    hype: 84,
    bubble: 'MUSIC',
    bubbleTimer: 5,
    shirtColor: '#22d3ee',
    hairColor: '#1e293b',
    pantsColor: '#111827',
    cashSpent: 95,
    carId: 'WAIT_RIGHT_RIDE_SIGN',
    facingDir: 'SE',
    chatText: 'Waiting in the Taxi Stand line outside! What a night! 🎶🚕',
    chatTimer: 5.0,
  },
];

const AVATAR_STYLES = [
  { id: 'neon_hoodie', label: 'Cyan Neon Street Hoodie', hair: '#ec4899', top: '#22d3ee', cap: '#a855f7' },
  { id: 'gold_vip', label: '24K Gold VIP Tracksuit', hair: '#111116', top: '#facc15', cap: '#f43f5e' },
  { id: 'cyber_vest', label: 'Magenta Puffer & Beanie', hair: '#38bdf8', top: '#ec4899', cap: '#84cc16' },
  { id: 'emerald_dj', label: 'Lime Bass Bomber Jacket', hair: '#facc15', top: '#84cc16', cap: '#22d3ee' },
];

interface DiscoBuildStage {
  stage: number;
  title: string;
  clubTitleUpgrade: string;
  badgeEmoji: string;
  targetScore: number; // totalHype + totalVibe
  targetItems: number; // placedItems.length
  hint: string;
  rewardCash: number;
  rewardGems: number;
  rewardXp: number;
}

const DISCO_BUILD_STAGES: DiscoBuildStage[] = [
  {
    stage: 1,
    title: 'Stage 1: Garage Starter Disco',
    clubTitleUpgrade: 'GROOVY RETRO DISCO',
    badgeEmoji: '🪩',
    targetScore: 135,
    targetItems: 11,
    hint: 'Earn cash from dancers & drinks, then buy Retro LED Dance Tiles ($100), String Lights ($140) or Tables ($220)!',
    rewardCash: 500,
    rewardGems: 2,
    rewardXp: 150,
  },
  {
    stage: 2,
    title: 'Stage 2: Groovy Retro Club',
    clubTitleUpgrade: 'ELECTRIC FEVER CLUB',
    badgeEmoji: '🔊',
    targetScore: 200,
    targetItems: 15,
    hint: 'Expand your dance floor to 3x3+, add a Subwoofer Bass Tower ($520) or Neon Palm Pillar ($240)!',
    rewardCash: 850,
    rewardGems: 3,
    rewardXp: 240,
  },
  {
    stage: 3,
    title: 'Stage 3: Electric Fever Disco',
    clubTitleUpgrade: 'CLUB NEON LOUNGE',
    badgeEmoji: '⚡',
    targetScore: 290,
    targetItems: 19,
    hint: 'Add Prism Sweeping Lasers ($620), Cyber Pulse Tiles ($280) & Magenta Velvet Booths ($680)!',
    rewardCash: 1400,
    rewardGems: 4,
    rewardXp: 360,
  },
  {
    stage: 4,
    title: 'Stage 4: Neon Mixology Lounge',
    clubTitleUpgrade: 'SUPERNOVA LASER DISCO',
    badgeEmoji: '🍸',
    targetScore: 410,
    targetItems: 23,
    hint: 'Upgrade to a Neon Quartz Mixology Bar ($1,100) & Supernova Mirror Disco Rig ($1,550)!',
    rewardCash: 2200,
    rewardGems: 5,
    rewardXp: 500,
  },
  {
    stage: 5,
    title: 'Stage 5: Supernova Laser Arena',
    clubTitleUpgrade: 'MEGA VIP DISCO PALACE',
    badgeEmoji: '👑',
    targetScore: 560,
    targetItems: 27,
    hint: 'Install VIP Supernova Stage Grids ($750), Starlight Sanctuaries ($1,850) & Hologram DJ Console ($2,400)!',
    rewardCash: 3800,
    rewardGems: 8,
    rewardXp: 750,
  },
  {
    stage: 6,
    title: 'Stage 6: Mega VIP Disco Palace',
    clubTitleUpgrade: 'ULTIMATE NEON EMPIRE',
    badgeEmoji: '🏆',
    targetScore: 760,
    targetItems: 32,
    hint: 'Unlock Floor 2 & Floor 3 Sky Lounges and pack your multi-floor disco empire with 24K Gold bars!',
    rewardCash: 6500,
    rewardGems: 12,
    rewardXp: 1100,
  },
];

export default function App() {
  // Core Economy & Progression — Starts at Level 1 as a Humble Starter Disco!
  const [clubName, setClubName] = useState<string>('STARTER DISCO');
  const [level, setLevel] = useState<number>(1);
  const [xp, setXp] = useState<number>(0);
  const [cash, setCash] = useState<number>(650);
  const [gems, setGems] = useState<number>(5);
  const [energy, setEnergy] = useState<number>(10);
  const [claimedDiscoStage, setClaimedDiscoStage] = useState<number>(0);
  const maxEnergy = 12;
  const cashRef = useRef<number>(cash);
  cashRef.current = cash;

  // Multi-Floor State (Supports Floor 1, Floor 2, and Floor 3 vertical expansion)
  const [activeFloor, setActiveFloor] = useState<FloorLevel>(1);
  const [unlockedFloors, setUnlockedFloors] = useState<FloorLevel>(1);

  // Placed Furniture & Drinks + Live Drink Mix Prep Timer & Servings Count (Starts with Level 1 Starter Disco layout!)
  const [placedItems, setPlacedItems] = useState<PlacedItem[]>(LEVEL_1_DIVE_BAR_ITEMS);
  const [activeDrinkId, setActiveDrinkId] = useState<string>('drink_draft_beer');
  const [drinkPrepRemainingSec, setDrinkPrepRemainingSec] = useState<number>(2);
  const [drinkServingsRemaining, setDrinkServingsRemaining] = useState<number>(30);
  const [spriteAssetVersion, setSpriteAssetVersion] = useState<number>(0);
  const [parkingState, setParkingState] = useState<ParkingUpgradeState>({
    lotTier: 1,
    bouncerCount: 1,
    ropeTier: 1,
  });

  // Navigation Dock & Top-Left Modals
  const [activeDockTab, setActiveDockTab] = useState<DockTabId>(null);
  const [activeTopLeftModal, setActiveTopLeftModal] = useState<TopLeftModalId>(null);
  const [buildCategory, setBuildCategory] = useState<DecorSubCategory | 'ALL'>('ALL');
  const [decorSearchQuery, setDecorSearchQuery] = useState<string>('');
  const [selectedCatalogItem, setSelectedCatalogItem] = useState<CatalogItem | null>(
    CATALOG_ITEMS.find((i) => i.id === 'dance_basic') || CATALOG_ITEMS[0]
  );
  const [buildRotation, setBuildRotation] = useState<0 | 90 | 180 | 270>(0);
  const [isRemoveMode, setIsRemoveMode] = useState<boolean>(false);
  const [isEditDecorMode, setIsEditDecorMode] = useState<boolean>(false);
  const [editingPlacedItemUid, setEditingPlacedItemUid] = useState<string | null>(null);
  const [newlyPlacedItemHighlight, setNewlyPlacedItemHighlight] = useState<{
    uid: string;
    placedAtMs: number;
  } | null>(null);

  // Sprite & Crowd Mood Inspection State (Tap any sprite or open the side Mood Panel)
  const [selectedSpriteMood, setSelectedSpriteMood] = useState<SpriteMoodInfo | null>(null);
  const [spriteMoodList, setSpriteMoodList] = useState<SpriteMoodInfo[]>([]);
  const [isMoodPanelOpen, setIsMoodPanelOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : false
  );

  // Club Gossip Feed Overlay State (Derived from Guest Thoughts & Accelerates with High Crowd Hype)
  const [isGossipOverlayOpen, setIsGossipOverlayOpen] = useState<boolean>(false);
  const [gossipFilter, setGossipFilter] = useState<'ALL' | ClubGossipCategory>('ALL');
  const [unreadGossipCount, setUnreadGossipCount] = useState<number>(3);
  const [gossipFeed, setGossipFeed] = useState<ClubGossipPost[]>(() => [
    {
      id: 'gossip_init_1',
      authorName: 'Lady Supernova ★ VIP',
      authorHandle: '@LadySupernovaVIP',
      authorEmoji: '🍾',
      authorColor: '#facc15',
      category: 'VIP_TEA',
      categoryLabel: 'VIP TEA',
      message:
        'Ordered the 24K Gold Supernova Parade Tray and my sunglasses indoors are now 100% justified. Peasants are filming our sparklers! 🍾✨',
      sourceThought: 'Popping 24K Gold Supernova Parade Tray with sparklers in our VIP booth! 🍾✨',
      hypeLevelAtPost: 340,
      isViralHypePost: true,
      likes: 142,
      fireReactions: 89,
      timestampLabel: 'Just now',
      guestId: 'guest_init_3',
    },
    {
      id: 'gossip_init_2',
      authorName: 'Marco V.',
      authorHandle: '@MarcoOnTheGrid',
      authorEmoji: '🕺',
      authorColor: '#38bdf8',
      category: 'DANCE_FLOOR',
      categoryLabel: 'DANCE FLOOR',
      message:
        'Four of us accidentally locked into a synchronized CIRCLE_GROOVE for 14 seconds straight and honestly we might go on tour tomorrow 🔥💃',
      sourceThought: 'Synced Group Dance (4 Dancers · CIRCLE GROOVE)! The whole floor is locked in!',
      hypeLevelAtPost: 285,
      isViralHypePost: true,
      likes: 98,
      fireReactions: 64,
      timestampLabel: '18s ago',
      guestId: 'guest_init_1',
    },
    {
      id: 'gossip_init_3',
      authorName: 'Mia H.',
      authorHandle: '@MiaNeonNights',
      authorEmoji: '🎧',
      authorColor: '#f472b6',
      category: 'DJ_BOOTH',
      categoryLabel: 'DJ BOOTH',
      message:
        'DJ Nova dropped the sub-bass so hard my glowing ice cube vibrated out of my glass. 10/10 acoustics, my knees are sentient now.',
      sourceThought: 'This genre mood filter and bassline are pure electric euphoria! ⚡',
      hypeLevelAtPost: 260,
      isViralHypePost: false,
      likes: 76,
      fireReactions: 41,
      timestampLabel: '42s ago',
      guestId: 'guest_init_2',
    },
    {
      id: 'gossip_init_4',
      authorName: 'Devon K.',
      authorHandle: '@DevonInLine',
      authorEmoji: '🚧',
      authorColor: '#fb7185',
      category: 'RED_CARPET',
      categoryLabel: 'RED CARPET',
      message:
        'Tried telling Bouncer Marcus I am the DJ’s cousin. He didn’t even blink, just pointed at the velvet rope line. Send help (or VIP passes).',
      sourceThought: 'Waiting behind the red carpet rope... you can feel the bass from the sidewalk!',
      hypeLevelAtPost: 230,
      isViralHypePost: false,
      likes: 54,
      fireReactions: 29,
      timestampLabel: '1m ago',
    },
  ]);

  // VIP Booth Bottle Service State (Premium Drink Trays with Sparklers, Spending Multipliers & Hype Boost)
  const [selectedBottleTrayId, setSelectedBottleTrayId] = useState<string>('tray_crystal_rose');
  const [activeBottleServices, setActiveBottleServices] = useState<
    Record<string, ActiveBoothBottleService>
  >(() => ({}));

  // Avatar, Music Catalog & Custom 16-Step Beat Studio State
  const [selectedAvatarIdx, setSelectedAvatarIdx] = useState<number>(0);
  const [trackIndex, setTrackIndex] = useState<number>(0);
  const [clubSongs, setClubSongs] = useState<ClubSongTrack[]>(INITIAL_CLUB_SONGS);
  const [activeSongId, setActiveSongId] = useState<string>(INITIAL_CLUB_SONGS[0].id);
  const [customPatterns, setCustomPatterns] = useState<Record<string, BeatPattern>>(
    PRESET_BEAT_PATTERNS
  );
  const [activePattern, setActivePattern] = useState<BeatPattern>(PRESET_BEAT_PATTERNS.pat_pop_1);
  const [beatStudioModalTab, setBeatStudioModalTab] = useState<'MUSIC' | 'BEAT_MAKER' | null>(null);
  const [isTrackLiked, setIsTrackLiked] = useState<boolean>(true);
  const [isMusicPaused, setIsMusicPaused] = useState<boolean>(false);
  const [selectedBpm, setSelectedBpm] = useState<number>(INITIAL_CLUB_SONGS[0].bpm);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isAudioReady, setIsAudioReady] = useState<boolean>(() => soundEngine.isAudioRunning());
  const [streamState, setStreamState] = useState<StreamingStateSnapshot>(() =>
    streamingMusicManager.getState()
  );
  const [isTurntableDockMinimized, setIsTurntableDockMinimized] = useState<boolean>(true);

  // Club Status, Party & Happy Hour Rush State
  const [isClubOpenStatus, setIsClubOpenStatus] = useState<boolean>(true);
  const [hypeSurgeBonus, setHypeSurgeBonus] = useState<number>(10);
  const [happyHourSeconds, setHappyHourSeconds] = useState<number>(165);
  const [partyCount, setPartyCount] = useState<number>(1);

  // Camera Zoom, Pan Reset, Fullscreen & Cool-Running 60FPS Browser Mode (Auto-enabled on Retina/Touch devices so no device heats up in browser mode!)
  const [cameraZoom, setCameraZoom] = useState<number>(1.0);
  const [cameraResetTick, setCameraResetTick] = useState<number>(0);
  const [isEcoThermalMode, setIsEcoThermalMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const isTouchOrMobile =
      window.matchMedia?.('(pointer: coarse)').matches ||
      /iPad|iPhone|iPod|Android/i.test(navigator.userAgent);
    const isHighDpr = (window.devicePixelRatio || 1) > 1.35;
    return Boolean(isTouchOrMobile || isHighDpr);
  });
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isPortraitViewport, setIsPortraitViewport] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.innerHeight > window.innerWidth * 1.05 && window.innerWidth < 920;
  });
  const [portraitOverlayDismissed, setPortraitOverlayDismissed] = useState<boolean>(false);
  const [vipBottleToast, setVipBottleToast] = useState<string | null>(null);
  const vipBottleToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync Portrait vs Landscape orientation & Fullscreen state in real time
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const checkOrientationAndFullscreen = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const nowPortrait = h > w * 1.05 && w < 920;
      setIsPortraitViewport((prev) => {
        if (!prev && nowPortrait) {
          // Phone rotated back to portrait — re-show landscape prompt
          setPortraitOverlayDismissed(false);
        }
        return nowPortrait;
      });
      const docAny = document as Document & {
        webkitFullscreenElement?: Element | null;
      };
      const fsActive = Boolean(document.fullscreenElement || docAny.webkitFullscreenElement);
      if (fsActive) {
        setIsFullscreen(true);
      }
    };

    checkOrientationAndFullscreen();
    window.addEventListener('resize', checkOrientationAndFullscreen);
    window.addEventListener('orientationchange', checkOrientationAndFullscreen);
    document.addEventListener('fullscreenchange', checkOrientationAndFullscreen);
    document.addEventListener('webkitfullscreenchange', checkOrientationAndFullscreen);
    return () => {
      window.removeEventListener('resize', checkOrientationAndFullscreen);
      window.removeEventListener('orientationchange', checkOrientationAndFullscreen);
      document.removeEventListener('fullscreenchange', checkOrientationAndFullscreen);
      document.removeEventListener('webkitfullscreenchange', checkOrientationAndFullscreen);
    };
  }, []);

  const handleToggleFullscreen = useCallback(async (forceEnter: boolean = false) => {
    if (typeof document === 'undefined') return;
    soundEngine.unlockAudio();
    soundEngine.playClick();
    const docEl = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };
    const docAny = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    const currentlyNativeFs = Boolean(document.fullscreenElement || docAny.webkitFullscreenElement);

    try {
      if (!currentlyNativeFs || forceEnter) {
        if (docEl.requestFullscreen) {
          await docEl.requestFullscreen();
        } else if (docEl.webkitRequestFullscreen) {
          await docEl.webkitRequestFullscreen();
        }
        setIsFullscreen(true);
        // Attempt to lock screen to landscape when entering fullscreen on mobile browsers
        const screenOrientation = (window.screen?.orientation as unknown as {
          lock?: (mode: string) => Promise<void>;
        }) || null;
        if (screenOrientation?.lock) {
          await screenOrientation.lock('landscape').catch(() => {});
        }
        window.scrollTo(0, 1);
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (docAny.webkitExitFullscreen) {
          await docAny.webkitExitFullscreen();
        }
        setIsFullscreen(false);
      }
    } catch {
      // Fallback for iOS Safari / restricted iframe browsers: toggle maximized full-viewport mode
      setIsFullscreen((prev) => (forceEnter ? true : !prev));
      window.scrollTo(0, 1);
    }
  }, []);

  const isPortraitPromptBlocking = isPortraitViewport && !portraitOverlayDismissed;

  // Quests, Streak Multiplier, Interactive Skill Challenge, 60s VIP Rush Frenzy & VIP Jackpot Chest
  const [quests, setQuests] = useState<QuestTask[]>(INITIAL_QUESTS);
  const [activeChallengeQuest, setActiveChallengeQuest] = useState<QuestTask | null>(null);
  const [questStreak, setQuestStreak] = useState<number>(1);
  const [jackpotProgress, setJackpotProgress] = useState<number>(1);
  const [questsCompletedTotal, setQuestsCompletedTotal] = useState<number>(0);
  const [vipRushSeconds, setVipRushSeconds] = useState<number>(0);
  const [mysterySpinsAvailable, setMysterySpinsAvailable] = useState<number>(1);
  const [lastMysteryPrizeText, setLastMysteryPrizeText] = useState<string | null>(null);
  const [questCategoryFilter, setQuestCategoryFilter] = useState<'ALL' | QuestCategoryTag>('ALL');
  const [isQuestTrackerMinimized, setIsQuestTrackerMinimized] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [queueCount, setQueueCount] = useState<number>(2);
  const [hypeBlastEvent, setHypeBlastEvent] = useState<HypeBlastEvent | null>(null);
  const staffRevenueTickRef = useRef<number>(0);

  // 'Paparazzi' Floating Camera Icons Mini-Game State (Triggers when a Celebrity reaches a VIP booth)
  const [paparazziSession, setPaparazziSession] = useState<{
    sessionId: string;
    celebrityName: string;
    boothUid: string;
    floor: FloorLevel;
    gridX: number;
    gridY: number;
    remainingSec: number;
    maxSec: number;
    cameras: Array<{
      id: string;
      label: string;
      xPct: number;
      yPct: number;
      delayMs: number;
      hypeReward: number;
      xpReward: number;
      cashReward: number;
      captured: boolean;
    }>;
  } | null>(null);
  const lastPaparazziTriggerMsRef = useRef<number>(0);

  // Staff Management System (Starts at Level 1 with 1 starter Bartender — hire more as your disco grows!)
  const [staffMembers, setStaffMembers] = useState<StaffMemberAgent[]>(
    [INITIAL_STAFF_MEMBERS[0]].map((s) => ({ ...s, path: [] }))
  );
  const [placementModeStaff, setPlacementModeStaff] = useState<StaffCatalogItem | null>(null);
  const [relocatingStaffUid, setRelocatingStaffUid] = useState<string | null>(null);

  // Global Day/Night Cycle & Neon Emissive Glow State
  const [dayNightOverrideHour, setDayNightOverrideHour] = useState<number | null>(0.75);
  const [dayNightReport, setDayNightReport] = useState<DayNightCycleReport>({
    hour: 0.75,
    formattedTime: '12:45 AM',
    phaseLabel: 'MIDNIGHT NEON PEAK',
    nightIntensity: 0.96,
    emissiveMultiplier: 1.85,
  });

  // 60fps Mutable Refs for Guests & Floating Cash Pops (Starts with 6 guests in your Level 1 starter disco; building more tiles & furniture increases maxGuests!)
  const guestsRef = useRef<GuestAgent[]>(INITIAL_GUESTS.slice(0, 6).map((g) => ({ ...g })));
  const floatingTextsRef = useRef<FloatingText[]>([]);

  const xpToNextLevel = level * 150;
  const activeSong = useMemo(
    () =>
      clubSongs.find((s) => s.id === activeSongId) ||
      clubSongs[trackIndex % clubSongs.length] ||
      INITIAL_CLUB_SONGS[0],
    [clubSongs, activeSongId, trackIndex]
  );
  const currentTrack = activeSong;

  // Displayed track & smooth fade-out / fade-in state when the track changes + live BPM beat step
  const [displayedTrack, setDisplayedTrack] = useState<ClubSongTrack>(currentTrack);
  const [trackFadePhase, setTrackFadePhase] = useState<'IDLE' | 'FADING_OUT' | 'FADING_IN'>('IDLE');
  const [beatStep, setBeatStep] = useState<number>(0);

  useEffect(() => {
    return soundEngine.subscribeStep((step) => {
      if (typeof document !== 'undefined' && document.hidden) return;
      // Throttle HUD React re-renders to downbeats in Cool/Eco Mode so browsers stay cool at 60fps
      if (isEcoThermalMode) {
        if (step % 4 === 0) setBeatStep(step);
      } else if (step % 2 === 0) {
        setBeatStep(step);
      }
    });
  }, [isEcoThermalMode]);

  useEffect(() => {
    if (
      currentTrack.id === displayedTrack.id &&
      currentTrack.title === displayedTrack.title &&
      currentTrack.streamingSource === displayedTrack.streamingSource
    ) {
      return;
    }
    setTrackFadePhase('FADING_OUT');
    const fadeOutTimer = setTimeout(() => {
      setDisplayedTrack(currentTrack);
      setTrackFadePhase('FADING_IN');
    }, 210);
    const fadeInTimer = setTimeout(() => {
      setTrackFadePhase('IDLE');
    }, 480);
    return () => {
      clearTimeout(fadeOutTimer);
      clearTimeout(fadeInTimer);
    };
  }, [currentTrack, displayedTrack.id, displayedTrack.title, displayedTrack.streamingSource]);

  const isPlayingMusicActive = !isMuted && !isMusicPaused;
  const isBpmDownbeat = isPlayingMusicActive && beatStep % 4 === 0;
  const isBpmHalfBeat = isPlayingMusicActive && beatStep % 2 === 0;

  const activeMoodProfile = useMemo(
    () => getClubMoodLightingProfile(currentTrack.genre),
    [currentTrack.genre]
  );
  const currentAvatar = AVATAR_STYLES[selectedAvatarIdx % AVATAR_STYLES.length];

  const activeDrink = useMemo(
    () => DRINK_MIXES.find((d) => d.id === activeDrinkId) || DRINK_MIXES[0],
    [activeDrinkId]
  );

  const selectedBottleTray = useMemo<VipBottleServiceTray>(
    () =>
      VIP_BOTTLE_SERVICE_TRAYS.find((t) => t.id === selectedBottleTrayId) ||
      VIP_BOTTLE_SERVICE_TRAYS[1],
    [selectedBottleTrayId]
  );

  // Subscribe to custom PNG Sprite AssetManager updates so UI badges refresh immediately on upload
  useEffect(() => {
    return assetManager.subscribe(() => {
      setSpriteAssetVersion((v) => v + 1);
    });
  }, []);

  // Happy Hour Rush countdown timer + Tiered Drink Mix Prep Timer + Active VIP Bottle Service Sparkler Timers
  useEffect(() => {
    const timer = setInterval(() => {
      setHappyHourSeconds((prev) => (prev > 1 ? prev - 1 : 180));
      setDrinkPrepRemainingSec((prev) => {
        if (prev > 1) return prev - 1;
        setDrinkServingsRemaining((s) => (s > 1 ? s - 1 : 60));
        return Math.max(1, Math.round(activeDrink.prepTimeSec));
      });

      setActiveBottleServices((prev) => {
        const entries = Object.values(prev) as ActiveBoothBottleService[];
        if (entries.length === 0) return prev;
        let changed = false;
        let bonusSpendCash = 0;
        const next: Record<string, ActiveBoothBottleService> = {};

        for (const svc of entries) {
          if (svc.status === 'ACTIVE_SPARKLERS') {
            changed = true;
            const nextTime = svc.timer - 1;
            if (nextTime > 0) {
              next[svc.boothUid] = { ...svc, timer: nextTime };
              // Every 4 seconds of active sparkler bottle service generates bonus VIP guest spending
              if (nextTime % 4 === 0) {
                bonusSpendCash += Math.round(65 * svc.spendingMultiplier);
              }
            }
          } else {
            next[svc.boothUid] = svc;
          }
        }

        if (bonusSpendCash > 0) {
          setCash((c) => c + bonusSpendCash);
        }
        return changed ? next : prev;
      });
      setVipRushSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [activeDrink.prepTimeSec]);

  const formattedHappyHour = useMemo(() => {
    const mins = Math.floor(happyHourSeconds / 60);
    const secs = happyHourSeconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  }, [happyHourSeconds]);

  // Compute Club Hype, Vibe, Star Rating, Capacity, and Multipliers
  const clubMetrics = useMemo<ClubSimulationMetrics>(() => {
    let totalHype = 0;
    let totalVibe = 0;
    let tipBonus = 0;
    let totalCapacityBonus = 0;
    let maxBarTier: 1 | 2 | 3 = 1;
    let lightingCount = 0;
    let danceTileCount = 0;
    let seatCount = 0;

    for (const p of placedItems) {
      const cat = getCatalogItem(p.catalogId);
      if (!cat) continue;
      totalHype += cat.hypeBonus;
      totalVibe += cat.vibeBonus;
      tipBonus += cat.tipMultiplier;
      totalCapacityBonus += cat.capacityBonus;
      if (cat.category === 'BAR_UNIT' && cat.tier > maxBarTier) {
        maxBarTier = cat.tier;
      }
      if (cat.category === 'LIGHTING') lightingCount++;
      if (cat.category === 'DANCE_TILE') danceTileCount += cat.width * cat.depth;
      if (cat.category === 'SEATING') seatCount++;
    }

    for (const s of staffMembers) {
      const staffCat = STAFF_CATALOG.find((c) => c.id === s.catalogId);
      if (staffCat) {
        totalHype += staffCat.hypeBonus;
        totalVibe += staffCat.vibeBonus;
        tipBonus += 0.05;
      }
    }

    // Add live Hype, Vibe, and Spending Multiplier bonuses from all active VIP Booth Bottle Service Trays
    for (const svc of Object.values(activeBottleServices) as ActiveBoothBottleService[]) {
      if (svc.status === 'ACTIVE_SPARKLERS') {
        totalHype += svc.hypeBoost;
        totalVibe += svc.vibeBoost;
        tipBonus += (svc.spendingMultiplier - 1) * 0.18;
      }
    }

    totalHype +=
      activeDrink.hypeBoost +
      (parkingState.lotTier - 1) * 25 +
      (parkingState.bouncerCount - 1) * 15 +
      hypeSurgeBonus;
    totalVibe += (parkingState.ropeTier - 1) * 20 + 35;
    tipBonus += (activeDrink.tier - 1) * 0.08 + (parkingState.ropeTier - 1) * 0.06;

    const hypeSegments = Math.min(3, Math.max(1, Math.floor(totalHype / 90) + 1));
    const vibeSegments = Math.min(3, Math.max(1, Math.floor(totalVibe / 85) + 1));
    // Every Dance Tile, Table, Booth, Speaker, Light, and Bar placed increases guest capacity!
    const maxGuests = Math.min(
      36,
      4 +
        Math.floor(totalCapacityBonus * 0.45) +
        (parkingState.lotTier - 1) * 3 +
        (unlockedFloors - 1) * 6
    );

    return {
      totalHype,
      totalVibe,
      tipBonus,
      maxBarTier,
      lightingCount,
      danceTileCount,
      seatCount,
      hypeSegments,
      vibeSegments,
      maxGuests,
    };
  }, [
    placedItems,
    staffMembers,
    activeBottleServices,
    parkingState,
    unlockedFloors,
    activeDrink,
    hypeSurgeBonus,
  ]);

  const totalDiscoScore = clubMetrics.totalHype + clubMetrics.totalVibe;
  const activeDiscoStage =
    DISCO_BUILD_STAGES[Math.min(claimedDiscoStage, DISCO_BUILD_STAGES.length - 1)];
  const discoStageProgressPct = useMemo(() => {
    const scoreRatio = Math.min(1, totalDiscoScore / activeDiscoStage.targetScore);
    const itemsRatio = Math.min(1, placedItems.length / activeDiscoStage.targetItems);
    return Math.min(100, Math.round((scoreRatio * 0.6 + itemsRatio * 0.4) * 100));
  }, [totalDiscoScore, placedItems.length, activeDiscoStage]);
  const isDiscoStageReadyToClaim =
    claimedDiscoStage < DISCO_BUILD_STAGES.length &&
    (totalDiscoScore >= activeDiscoStage.targetScore ||
      placedItems.length >= activeDiscoStage.targetItems);

  const starRating = useMemo(() => {
    const raw = 3.2 + Math.min(1.8, (clubMetrics.totalHype + clubMetrics.totalVibe) / 360);
    return raw.toFixed(1);
  }, [clubMetrics.totalHype, clubMetrics.totalVibe]);

  const vibeThermometerPercent = useMemo(() => {
    return Math.min(100, Math.max(24, Math.round(((clubMetrics.totalHype + clubMetrics.totalVibe) / 360) * 100)));
  }, [clubMetrics.totalHype, clubMetrics.totalVibe]);

  // Compute exact screen pixel position of the Dance Floor Center
  const triggerHypeBlast = useCallback(
    (hypeDelta: number, totalHypeVal: number, tipBonusVal: number) => {
      const w = typeof window !== 'undefined' ? window.innerWidth : 1280;
      const h = typeof window !== 'undefined' ? window.innerHeight : 720;
      const autoScale = Math.min(1.22, Math.max(0.55, Math.min(w / 760, h / 640)));
      const scale = autoScale * cameraZoom;
      const tileH = 28 * scale;
      const originX = w * (w < 640 ? 0.53 : 0.505);
      const originY = h * (w < 640 ? 0.28 : 0.305);

      const danceCenterX = originX;
      const danceCenterY = originY + (4.5 + 4.5) * (tileH / 2) - 8 * scale;

      setHypeBlastEvent({
        id: Date.now() + Math.floor(Math.random() * 1000),
        screenX: danceCenterX,
        screenY: danceCenterY,
        hypeDelta: Math.max(5, hypeDelta),
        newTotalHype: totalHypeVal,
        multiplierText: `${(1 + tipBonusVal).toFixed(2)}x`,
      });
    },
    [cameraZoom]
  );

  // Dynamic Quest Progress Engine: every action advances the matching quest track in real time (2x progress during VIP Rush Frenzy!)
  const vipRushRef = useRef<number>(0);
  vipRushRef.current = vipRushSeconds;

  const advanceQuestProgress = useCallback((track: QuestTrackType, delta: number) => {
    if (delta <= 0) return;
    const effectiveDelta = vipRushRef.current > 0 ? delta * 2 : delta;
    setQuests((prev) =>
      prev.map((q) => {
        if (q.track !== track || q.claimed) return q;
        const nextVal = Math.min(q.targetValue, q.currentValue + effectiveDelta);
        if (nextVal === q.currentValue) return q;
        return { ...q, currentValue: nextVal };
      })
    );
  }, []);

  const questStreakMultiplier = useMemo(() => {
    const mults = [1.0, 1.25, 1.5, 2.0, 2.5];
    const idx = Math.max(0, Math.min(mults.length - 1, questStreak - 1));
    return mults[idx];
  }, [questStreak]);

  const addXp = useCallback(
    (amount: number) => {
      setXp((prevXp) => {
        let next = prevXp + amount;
        let curLvl = level;
        let threshold = curLvl * 150;
        let gainedLevels = 0;
        while (next >= threshold) {
          next -= threshold;
          curLvl += 1;
          gainedLevels += 1;
          threshold = curLvl * 150;
        }
        if (gainedLevels > 0) {
          const newLvl = level + gainedLevels;
          setLevel(newLvl);
          setGems((g) => g + gainedLevels * 2);
          setCash((c) => c + gainedLevels * 250);
          setEnergy(maxEnergy);
          soundEngine.playUpgradeFanfare();
          const newlyUnlocked = CATALOG_ITEMS.filter(
            (it) => it.unlockLevel > level && it.unlockLevel <= newLvl
          ).map((it) => it.name);
          const unlockMsg =
            newlyUnlocked.length > 0
              ? ` · UNLOCKED: ${newlyUnlocked.slice(0, 2).join(', ').toUpperCase()}!`
              : '!';
          floatingTextsRef.current.push({
            id: `lvlup_${performance.now()}`,
            text: `🎉 LVL ${newLvl}! +$${gainedLevels * 250} · +${gainedLevels * 2}💎`,
            floor: activeFloor,
            gridX: 4.2,
            gridY: 3.8,
            color: '#fde047',
            age: 0,
          });
        }
        return next;
      });
    },
    [level, activeFloor]
  );

  const handleClaimDiscoStageBonus = () => {
    if (!isDiscoStageReadyToClaim) return;
    const stageObj = activeDiscoStage;
    soundEngine.playCashRegister();
    soundEngine.playUpgradeFanfare();
    soundEngine.triggerBassDrop();
    setCash((c) => c + stageObj.rewardCash);
    setGems((g) => g + stageObj.rewardGems);
    addXp(stageObj.rewardXp);
    setClubName(stageObj.clubTitleUpgrade);
    setClaimedDiscoStage((s) => s + 1);
    floatingTextsRef.current.push({
      id: `stage_bonus_${performance.now()}`,
      text: `🏗️ +$${stageObj.rewardCash} · +${stageObj.rewardGems}💎`,
      floor: activeFloor,
      gridX: 4.2,
      gridY: 4.0,
      color: '#4ade80',
      age: 0,
    });
  };

  // Automatically assign isWhale flag on guests whose cumulative cashSpent exceeds the current average spend of all guests in the club
  const syncGuestsWhaleFlag = useCallback(() => {
    const allGuests = guestsRef.current;
    const clubGuests = allGuests.filter((g) => g.state !== 'QUEUEING');
    if (clubGuests.length === 0) return;
    let totalSpent = 0;
    for (let i = 0; i < clubGuests.length; i++) {
      totalSpent += clubGuests[i].cashSpent;
    }
    const avgSpend = totalSpent / clubGuests.length;
    for (let i = 0; i < allGuests.length; i++) {
      const g = allGuests[i];
      g.isWhale = g.state !== 'QUEUEING' && g.cashSpent > avgSpend && g.cashSpent > 0;
    }
  }, []);

  const handleEarnRevenue = useCallback(
    (cashDelta: number, xpDelta: number) => {
      syncGuestsWhaleFlag();
      if (cashDelta > 0) {
        const rushBoostedCash = vipRushRef.current > 0 ? Math.round(cashDelta * 1.5) : cashDelta;
        setCash((c) => c + rushBoostedCash);
        advanceQuestProgress('CLUB_REVENUE', rushBoostedCash);
        staffRevenueTickRef.current += 1;
        if (staffRevenueTickRef.current % 3 === 0) {
          advanceQuestProgress('STAFF_TEAM', 1);
        }
        const whaleCount = guestsRef.current.filter((g) => g.isWhale).length;
        if (whaleCount > 0 && staffRevenueTickRef.current % 4 === 0) {
          advanceQuestProgress('WHALE_HUNT', 1);
        }
      }
      if (xpDelta > 0) addXp(xpDelta);
    },
    [addXp, advanceQuestProgress, syncGuestsWhaleFlag]
  );

  // Sync soundEngine pause/mute state & subscribe to AudioContext unlock status
  useEffect(() => {
    return soundEngine.subscribeAudioState((running) => {
      setIsAudioReady(running);
    });
  }, []);

  // Subscribe to External Streaming Hub (YouTube, Spotify, Apple Music) state & track selection
  useEffect(() => {
    const unsub = streamingMusicManager.subscribe((snap) => {
      setStreamState(snap);
    });
    return unsub;
  }, []);

  useEffect(() => {
    streamingMusicManager.setOnTrackSelectedCallback((extSong) => {
      const compactTitle =
        extSong.streamingSource === 'YOUTUBE'
          ? formatCompactStreamTitle(extSong.title, 16)
          : formatCompactStreamTitle(extSong.title, 22);
      const cleanSong: ClubSongTrack = { ...extSong, title: compactTitle };
      setClubSongs((prev) => {
        const exists = prev.some((s) => s.id === cleanSong.id);
        return exists ? prev.map((s) => (s.id === cleanSong.id ? cleanSong : s)) : [cleanSong, ...prev];
      });
      setActiveSongId(cleanSong.id);
      setSelectedBpm(cleanSong.bpm);
      setIsMusicPaused(false);
      setIsMuted(false);
      if (cleanSong.streamingSource === 'YOUTUBE') {
        setIsTurntableDockMinimized(true);
      }
      soundEngine.setMuted(false);
      soundEngine.setPaused(false);
      soundEngine.setBpm(cleanSong.bpm);
      addXp(25);
      advanceQuestProgress('DJ_HYPE_DROP', 1);
      floatingTextsRef.current.push({
        id: `ext_song_${performance.now()}`,
        text: `🎧 ${compactTitle.toUpperCase()} (${cleanSong.bpm} BPM)`,
        floor: activeFloor,
        gridX: 5,
        gridY: 0.8,
        color: cleanSong.accentColor || '#22d3ee',
        age: 0,
      });
    });
    return () => {
      // keep callback active across re-renders
    };
  }, [addXp, activeFloor, advanceQuestProgress]);

  useEffect(() => {
    soundEngine.setPaused(isMusicPaused);
  }, [isMusicPaused]);

  useEffect(() => {
    soundEngine.setMuted(isMuted);
  }, [isMuted]);

  // 16-Step Multi-Track Club Drum & Synth Sequencer + Dynamic Crowd Ambience Layer when not muted and not paused
  useEffect(() => {
    if (isMuted || isMusicPaused) return;
    const msPerStep = Math.max(70, Math.round((60 / selectedBpm / 4) * 1000));
    const id = setInterval(() => {
      syncGuestsWhaleFlag();
      const insideGuests = guestsRef.current.filter((g) => g.state !== 'QUEUEING').length;
      soundEngine.updateCrowdAmbience(insideGuests, clubMetrics.maxGuests, clubMetrics.hypeSegments);
      soundEngine.playBeatStep(clubMetrics.hypeSegments);
    }, msPerStep);
    return () => clearInterval(id);
  }, [isMuted, isMusicPaused, selectedBpm, clubMetrics.hypeSegments, clubMetrics.maxGuests, syncGuestsWhaleFlag]);

  const handleSelectSong = useCallback(
    (song: ClubSongTrack) => {
      setActiveSongId(song.id);
      const idx = clubSongs.findIndex((s) => s.id === song.id);
      if (idx >= 0) setTrackIndex(idx);
      setSelectedBpm(song.bpm);
      soundEngine.setBpm(song.bpm);
      if (
        song.streamingSource === 'YOUTUBE' ||
        song.streamingSource === 'SPOTIFY' ||
        song.streamingSource === 'APPLE'
      ) {
        soundEngine.setExternalStreamActive(true);
        if (song.streamingSource === 'YOUTUBE') {
          setIsTurntableDockMinimized(true);
        }
      } else if (song.customAudioUrl) {
        streamingMusicManager.switchToBuiltInSynthOrUpload(true);
        soundEngine.setCustomAudioUrl(song.customAudioUrl);
      } else {
        streamingMusicManager.switchToBuiltInSynthOrUpload(false);
        soundEngine.setCustomAudioUrl(null);
        const pat =
          customPatterns[song.patternId] ||
          PRESET_BEAT_PATTERNS[song.patternId] ||
          activePattern;
        setActivePattern(pat);
        soundEngine.setActivePattern(pat);
      }
      addXp(20);
      advanceQuestProgress('DJ_HYPE_DROP', 1);
      const shortSongTitle =
        song.streamingSource === 'YOUTUBE'
          ? formatCompactStreamTitle(song.title, 16)
          : formatCompactStreamTitle(song.title, 22);
      floatingTextsRef.current.push({
        id: `song_${performance.now()}`,
        text: `♫ DJ SPINNING: ${shortSongTitle.toUpperCase()} (${song.bpm} BPM)`,
        floor: activeFloor,
        gridX: 5,
        gridY: 0.8,
        color: '#22d3ee',
        age: 0,
      });
    },
    [clubSongs, customPatterns, activePattern, addXp, activeFloor, advanceQuestProgress]
  );

  const handleTogglePauseMusic = useCallback(() => {
    soundEngine.unlockAudio();
    soundEngine.playClick();
    setIsMusicPaused((prevPaused) => {
      const nextPaused = !prevPaused;
      if (nextPaused) {
        streamingMusicManager.pause();
      } else {
        setIsMuted(false);
        soundEngine.setMuted(false);
        streamingMusicManager.play();
      }
      return nextPaused;
    });
  }, []);

  const handleToggleMuteMusic = useCallback(() => {
    setIsMuted((prevMuted) => {
      const nextMuted = !prevMuted;
      soundEngine.setMuted(nextMuted);
      streamingMusicManager.setVolume(nextMuted ? 0 : 0.85);
      if (!nextMuted) {
        setIsMusicPaused(false);
        soundEngine.setPaused(false);
        soundEngine.unlockAudio();
        streamingMusicManager.play();
        soundEngine.playBeatStep(clubMetrics.hypeSegments);
      }
      return nextMuted;
    });
  }, [clubMetrics.hypeSegments]);

  const handleNextClubTrack = useCallback(() => {
    soundEngine.unlockAudio();
    soundEngine.playClick();
    if (
      streamState.activeService === 'YOUTUBE' ||
      streamState.activeService === 'SPOTIFY' ||
      streamState.activeService === 'APPLE'
    ) {
      streamingMusicManager.next();
      return;
    }
    if (clubSongs.length === 0) return;
    const currentIdx = clubSongs.findIndex((s) => s.id === activeSongId);
    const nextSong = clubSongs[(currentIdx + 1) % clubSongs.length];
    if (nextSong) {
      handleSelectSong(nextSong);
    }
  }, [streamState.activeService, clubSongs, activeSongId, handleSelectSong]);

  // Crowd Hype -> Gossip Velocity Multiplier & Interval Calculation
  const gossipHypeMultiplier = useMemo(() => {
    // Scales from 1.0x at low hype up to 4.5x when crowd hype is booming
    const raw = 1 + Math.max(0, (clubMetrics.totalHype - 80) / 85);
    return Math.min(4.5, Math.max(1.0, +raw.toFixed(1)));
  }, [clubMetrics.totalHype]);

  const gossipIntervalMs = useMemo(() => {
    // At 1.0x hype: ~9500ms; at 2.5x hype: ~4200ms; at 4.5x viral hype: ~2400ms
    return Math.round(Math.max(2300, 9500 / gossipHypeMultiplier));
  }, [gossipHypeMultiplier]);

  const generateGossipPostFromSimulation = useCallback(
    (forcedReason?: 'BASS_DROP' | 'PARTY_SURGE' | 'BOTTLE_PARADE' | 'MANUAL_SPILL') => {
      const sprites = spriteMoodList;
      const liveGuests = guestsRef.current;
      const isHighHype =
        clubMetrics.totalHype >= 240 || vibeThermometerPercent >= 72 || Boolean(forcedReason);

      // Pick a real sprite or guest to derive thought-based gossip from
      const chosenSprite =
        sprites.length > 0
          ? sprites[Math.floor(Math.random() * sprites.length)]
          : null;
      const matchingGuest =
        (chosenSprite && liveGuests.find((g) => g.id === chosenSprite.id)) ||
        (liveGuests.length > 0
          ? liveGuests[Math.floor(Math.random() * liveGuests.length)]
          : null);

      const authorName =
        chosenSprite?.name ||
        matchingGuest?.name ||
        (queueCount > 0 ? 'Chloe R. (In Line)' : 'DJ Daft Nova ★ VIP');
      const cleanHandle =
        '@' +
        authorName
          .replace(/[^a-zA-Z0-9]/g, '')
          .slice(0, 14) +
        (isHighHype ? 'VIP' : 'Nights');
      const authorColor =
        chosenSprite?.shirtColor || matchingGuest?.shirtColor || activeMoodProfile.primaryHex;
      const baseThought =
        chosenSprite?.thought ||
        matchingGuest?.chatText ||
        `Vibing to ${currentTrack.title} (${currentTrack.genre}) under ${activeMoodProfile.moodName} lights!`;

      let category: ClubGossipCategory = 'DANCE_FLOOR';
      let categoryLabel = 'DANCE FLOOR';
      let authorEmoji = chosenSprite?.moodEmoji || '🔥';
      let message = '';

      const activeSparklerTrays = (
        Object.values(activeBottleServices) as ActiveBoothBottleService[]
      ).filter((s) => s.status === 'ACTIVE_SPARKLERS');

      if (forcedReason === 'BASS_DROP') {
        category = 'DJ_BOOTH';
        categoryLabel = 'DJ BOOTH';
        authorEmoji = '🔊';
        message = `BREAKING: The sub-bass drop on "${currentTrack.title}" (${selectedBpm} BPM) just rearranged my DNA! Whole dance floor went feral!! 🔥🔊`;
      } else if (forcedReason === 'PARTY_SURGE') {
        category = 'DANCE_FLOOR';
        categoryLabel = 'DANCE FLOOR';
        authorEmoji = '🎉';
        message = `MEGA PARTY ALERT at ${clubName}!! Crowd hype hit ${clubMetrics.totalHype}⚡ and someone just tipped the bartender a rent check! 🍾💸`;
      } else if (
        forcedReason === 'BOTTLE_PARADE' ||
        (activeSparklerTrays.length > 0 && Math.random() < 0.32)
      ) {
        const tray = activeSparklerTrays[0];
        category = 'VIP_TEA';
        categoryLabel = 'VIP TEA';
        authorEmoji = '🍾';
        const trayTitle = tray?.trayName || selectedBottleTray.name;
        const vipOrderer = tray?.orderedByGuestName || authorName;
        const vipQuips = [
          `Spotted ${vipOrderer} ordering the ${trayTitle} with blinding sparklers. Waiter Skye walked past me smelling like 24K gold and financial freedom! 🍾✨`,
          `Overheard in the VIP booth: "${baseThought}" — meanwhile they're on their 3rd ${trayTitle} tonight! 👑`,
          `The sparklers on that ${trayTitle} are so bright I thought the sun came up on Floor ${activeFloor}. VIP section is flexing hard! 🥂`,
        ];
        message = vipQuips[Math.floor(Math.random() * vipQuips.length)];
      } else if (
        matchingGuest &&
        matchingGuest.groupDanceId &&
        (matchingGuest.groupDanceTimer ?? 0) > 0 &&
        Math.random() < 0.55
      ) {
        category = 'DANCE_FLOOR';
        categoryLabel = 'DANCE FLOOR';
        authorEmoji = '💃';
        const patName = (matchingGuest.groupDancePattern || 'CIRCLE_GROOVE').replace('_', ' ');
        const size = matchingGuest.groupDanceSize || 3;
        const groupQuips = [
          `We did NOT rehearse this!! ${size} of us just locked into a synchronized ${patName} to "${currentTrack.title}" and the crowd is losing it! 🕺⚡`,
          `My legs have been possessed by the ${selectedBpm} BPM beat! ${size}-person ${patName} squad on Floor ${matchingGuest.floor}—nobody break formation!! 🔥`,
          `Thought bubble was "${baseThought}" and 2 seconds later I'm leading a ${size}-dancer synchronized flash mob under ${activeMoodProfile.moodName} lights!`,
        ];
        message = groupQuips[Math.floor(Math.random() * groupQuips.length)];
      } else if (
        (chosenSprite?.role === 'PEDESTRIAN' ||
          matchingGuest?.state === 'QUEUEING' ||
          queueCount >= 3) &&
        Math.random() < 0.28
      ) {
        category = 'RED_CARPET';
        categoryLabel = 'RED CARPET';
        authorEmoji = '🚧';
        const lineQuips = [
          `There are ${Math.max(1, queueCount)} of us behind the red carpet rope trying to look famous so Bouncer Marcus lets us in faster. My heels are filing a complaint! 👠🚧`,
          `Cars keep cruising past the neon marquee while I'm out here practicing my VIP walk in line. Let me into ${clubName} already!!`,
          `Overheard at the velvet rope: "${baseThought}" — Bouncer Marcus just raised one eyebrow and checked another ID. 🛡️`,
        ];
        message = lineQuips[Math.floor(Math.random() * lineQuips.length)];
      } else if (
        chosenSprite?.role === 'BARTENDER' ||
        matchingGuest?.state === 'ORDERING_DRINK' ||
        Math.random() < 0.25
      ) {
        category = 'BAR_BUZZ';
        categoryLabel = 'BAR BUZZ';
        authorEmoji = '🍸';
        const barQuips = [
          `One sip of the "${activeDrink.name}" ($${activeDrink.sellPrice}) and I suddenly think I can breakdance. Bartenders are shaking drinks at supersonic speed! 🍸⚡`,
          `Confession at the Neon Bar: "${baseThought}" — whoever invented the ${activeDrink.name} deserves a Nobel Prize in Nightlife.`,
          `Only ${drinkServingsRemaining} servings of ${activeDrink.name} left at the bar and guests are tipping ${(1 + clubMetrics.tipBonus).toFixed(2)}x like tomorrow doesn't exist! 💸`,
        ];
        message = barQuips[Math.floor(Math.random() * barQuips.length)];
      } else {
        // Derive directly from guest's live thought + genre mood lighting + crowd hype
        const isFavGenre =
          chosenSprite?.favoriteGenre &&
          currentTrack.genre.toLowerCase().includes(chosenSprite.favoriteGenre.toLowerCase());
        category = isFavGenre ? 'DJ_BOOTH' : 'DANCE_FLOOR';
        categoryLabel = isFavGenre ? 'DJ BOOTH' : 'DANCE FLOOR';
        const thoughtQuips = [
          `Literally just thought "${baseThought}" and then the ${activeMoodProfile.moodName} lasers hit the dance floor at ${selectedBpm} BPM! Best night at ${clubName}! ✨`,
          `Crowd Hype is at ${clubMetrics.totalHype}⚡ (${vibeThermometerPercent}% Vibe)! "${baseThought}" — I am never going home! 🔥`,
          `When "${currentTrack.title}" comes on and your brain goes: "${baseThought}". Even the pedestrians outside are peeking through the door! 🎧`,
          `Mood status: ${chosenSprite?.moodLabel || 'ECSTATIC'} (${chosenSprite?.moodScore || 96}%). "${baseThought}" — ${currentTrack.genre} night is unmatched!`,
        ];
        message = thoughtQuips[Math.floor(Math.random() * thoughtQuips.length)];
      }

      const newPost: ClubGossipPost = {
        id: `gossip_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        authorName,
        authorHandle: cleanHandle,
        authorEmoji,
        authorColor,
        category,
        categoryLabel,
        message,
        sourceThought: baseThought,
        hypeLevelAtPost: clubMetrics.totalHype,
        isViralHypePost: isHighHype,
        likes: Math.floor(24 + clubMetrics.totalHype * 0.35 + Math.random() * 45),
        fireReactions: Math.floor(14 + clubMetrics.totalHype * 0.25 + Math.random() * 30),
        timestampLabel: isHighHype ? '🔥 LIVE NOW' : 'Just now',
        guestId: chosenSprite?.id || matchingGuest?.id,
      };

      setGossipFeed((prev) => [newPost, ...prev.slice(0, 23)]);
      if (!isGossipOverlayOpen) {
        setUnreadGossipCount((c) => Math.min(99, c + 1));
      }
    },
    [
      spriteMoodList,
      clubMetrics.totalHype,
      clubMetrics.tipBonus,
      vibeThermometerPercent,
      queueCount,
      activeMoodProfile.primaryHex,
      activeMoodProfile.moodName,
      currentTrack.title,
      currentTrack.genre,
      activeBottleServices,
      selectedBpm,
      clubName,
      selectedBottleTray.name,
      activeFloor,
      activeDrink.name,
      activeDrink.sellPrice,
      drinkServingsRemaining,
      isGossipOverlayOpen,
    ]
  );

  // Automatic Hype-Scaled Club Gossip Feed Timer (Spawns faster when Crowd Hype is high!)
  useEffect(() => {
    const timer = setInterval(() => {
      generateGossipPostFromSimulation();
    }, gossipIntervalMs);
    return () => clearInterval(timer);
  }, [generateGossipPostFromSimulation, gossipIntervalMs]);

  const handleTriggerBassDrop = useCallback(() => {
    soundEngine.triggerBassDrop();
    setEnergy((e) => (e >= 2 ? e - 2 : maxEnergy));
    setCash((c) => c + 320);
    addXp(55);
    advanceQuestProgress('DJ_HYPE_DROP', 1);
    advanceQuestProgress('CLUB_REVENUE', 320);
    triggerHypeBlast(48, clubMetrics.totalHype + 48, clubMetrics.tipBonus + 0.15);
    generateGossipPostFromSimulation('BASS_DROP');
    floatingTextsRef.current.push({
      id: `bass_${performance.now()}`,
      text: '🔊 BASS DROP! +$320',
      floor: activeFloor,
      gridX: 4,
      gridY: 3.5,
      color: '#a855f7',
      age: 0,
    });
  }, [
    addXp,
    advanceQuestProgress,
    triggerHypeBlast,
    generateGossipPostFromSimulation,
    clubMetrics.totalHype,
    clubMetrics.tipBonus,
    activeFloor,
  ]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'r' || e.key === 'R') {
        setBuildRotation((prev) => ((prev + 90) % 360) as 0 | 90 | 180 | 270);
        soundEngine.playClick();
      } else if (e.key === 'Escape') {
        setActiveDockTab(null);
        setActiveTopLeftModal(null);
        setBeatStudioModalTab(null);
        setIsGossipOverlayOpen(false);
        setIsRemoveMode(false);
        setPlacementModeStaff(null);
        setRelocatingStaffUid(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleThrowParty = () => {
    soundEngine.playUpgradeFanfare();
    soundEngine.playAmbientLaughter(1.15);
    soundEngine.playAmbientGlassClink(1.1);
    setHypeSurgeBonus(140);
    setPartyCount((p) => p + 1);
    setCash((c) => c + 550);
    addXp(110);
    advanceQuestProgress('PARTY_FEVER', 1);
    advanceQuestProgress('CLUB_REVENUE', 550);
    setEnergy((e) => (e > 1 ? e - 1 : maxEnergy));
    triggerHypeBlast(65, clubMetrics.totalHype + 65, clubMetrics.tipBonus + 0.25);
    generateGossipPostFromSimulation('PARTY_SURGE');
    floatingTextsRef.current.push({
      id: `party_${performance.now()}`,
      text: '🎉 PARTY! +$550',
      floor: activeFloor,
      gridX: 4,
      gridY: 4,
      color: '#f472b6',
      age: 0,
    });
  };

  const spawnStaffMemberAtGrid = (
    staffCat: StaffCatalogItem,
    floor: FloorLevel,
    gridX: number,
    gridY: number
  ) => {
    if (cashRef.current < staffCat.hireCostCash) {
      soundEngine.playError();
      floatingTextsRef.current.push({
        id: `staff_err_${performance.now()}`,
        text: `NEED $${staffCat.hireCostCash} TO HIRE!`,
        floor,
        gridX,
        gridY,
        color: '#f87171',
        age: 0,
      });
      return false;
    }

    const rolePool = STAFF_FIRST_NAMES[staffCat.role];
    const roleCount = staffMembers.filter((s) => s.role === staffCat.role).length;
    const firstName = rolePool[roleCount % rolePool.length];
    const roleLabel =
      staffCat.role === 'BARTENDER'
        ? 'Mixologist'
        : staffCat.role === 'BOUNCER'
        ? 'Security'
        : 'Server';

    const entryX = floor === 1 ? DOOR_COORD.x : STAIRS_COORD.x;
    const entryY = floor === 1 ? DOOR_COORD.y : STAIRS_COORD.y + 1;
    const entryPath = buildStaffStationPath(placedItems, floor, entryX, entryY, gridX, gridY);

    const newStaff: StaffMemberAgent = {
      uid: `staff_${staffCat.role.toLowerCase()}_${Date.now()}_${Math.floor(Math.random() * 999)}`,
      catalogId: staffCat.id,
      role: staffCat.role,
      name: `${firstName} (${roleLabel})`,
      floor,
      gridX: entryX,
      gridY: entryY,
      postGridX: gridX,
      postGridY: gridY,
      path: entryPath,
      taskState:
        staffCat.role === 'BARTENDER'
          ? 'MIXING_DRINK'
          : staffCat.role === 'BOUNCER'
          ? 'CHECKING_ID'
          : 'SERVING_TABLE',
      taskTimer: 1.5,
      carryingDrinkColor: staffCat.role === 'WAITER' ? '#22d3ee' : null,
      drinksServed: 0,
      guestsCheckedIn: 0,
      uniformColor: staffCat.uniformColor,
      hairColor: roleCount % 2 === 0 ? '#1e1b4b' : '#581c87',
      actionBubble: '🚶',
      bubbleTimer: 3.5,
    };

    cashRef.current -= staffCat.hireCostCash;
    setCash((c) => c - staffCat.hireCostCash);
    setStaffMembers((prev) => [...prev, newStaff]);
    if (staffCat.role === 'BOUNCER') {
      setParkingState((p) => ({ ...p, bouncerCount: Math.min(4, p.bouncerCount + 1) }));
    }
    addXp(55);
    advanceQuestProgress('STAFF_TEAM', 1);
    soundEngine.playPlaceItem();
    floatingTextsRef.current.push({
      id: `hire_${performance.now()}`,
      text: `HIRED ${firstName.toUpperCase()}! WALKING TO POST +${staffCat.hypeBonus}⚡`,
      floor,
      gridX,
      gridY,
      color: '#38bdf8',
      age: 0,
    });
    return true;
  };

  const purchaseAndPlaceCatalogItem = (
    item: CatalogItem,
    targetCoord?: { x: number; y: number }
  ): boolean => {
    if (level < item.unlockLevel) {
      soundEngine.playError();
      floatingTextsRef.current.push({
        id: `lvl_err_${performance.now()}`,
        text: `🔒 UNLOCKS AT LEVEL ${item.unlockLevel}! EARN XP BY BUILDING & SERVING!`,
        floor: activeFloor,
        gridX: targetCoord ? targetCoord.x : 4,
        gridY: targetCoord ? targetCoord.y : 4,
        color: '#fbbf24',
        age: 0,
      });
      return false;
    }
    if (cashRef.current < item.costCash) {
      soundEngine.playError();
      floatingTextsRef.current.push({
        id: `err_${performance.now()}`,
        text: `NEED $${item.costCash} CASH! EARN MORE FROM DANCERS & DRINKS!`,
        floor: activeFloor,
        gridX: targetCoord ? targetCoord.x : 4,
        gridY: targetCoord ? targetCoord.y : 4,
        color: '#f87171',
        age: 0,
      });
      return false;
    }

    const fp = getRotatedFootprint(item, buildRotation);
    const reqX = targetCoord
      ? Math.max(0, Math.min(GRID_SIZE - fp.width, targetCoord.x))
      : Math.floor((GRID_SIZE - fp.width) / 2);
    const reqY = targetCoord
      ? Math.max(0, Math.min(GRID_SIZE - fp.depth, targetCoord.y))
      : Math.floor((GRID_SIZE - fp.depth) / 2);

    const isStairsOrDoorBlocked = (gx: number, gy: number) => {
      for (let dx = 0; dx < fp.width; dx++) {
        for (let dy = 0; dy < fp.depth; dy++) {
          const tx = gx + dx;
          const ty = gy + dy;
          if (tx === STAIRS_COORD.x && ty === STAIRS_COORD.y) return true;
          if (activeFloor === 1 && tx === DOOR_COORD.x && ty === DOOR_COORD.y) return true;
        }
      }
      return false;
    };

    const getOverlappingFloorItems = (gx: number, gy: number) => {
      return placedItems.filter((p) => {
        if (p.floor !== activeFloor) return false;
        const exCat = getCatalogItem(p.catalogId);
        if (!exCat) return false;
        const exFp = getRotatedFootprint(exCat, p.rotation);
        const overlapX = gx < p.gridX + exFp.width && gx + fp.width > p.gridX;
        const overlapY = gy < p.gridY + exFp.depth && gy + fp.depth > p.gridY;
        return overlapX && overlapY;
      });
    };

    let chosenX = -1;
    let chosenY = -1;
    let replacedUids: string[] = [];

    if (canPlaceItem(placedItems, item, activeFloor, reqX, reqY, buildRotation)) {
      chosenX = reqX;
      chosenY = reqY;
    } else if (targetCoord && !isStairsOrDoorBlocked(reqX, reqY)) {
      const overlapping = getOverlappingFloorItems(reqX, reqY);
      const canUpgradeReplace =
        overlapping.length > 0 &&
        overlapping.every((ov) => {
          const ovCat = getCatalogItem(ov.catalogId);
          if (!ovCat) return false;
          return ovCat.category === item.category || ovCat.category === 'DANCE_TILE';
        });
      if (canUpgradeReplace) {
        chosenX = reqX;
        chosenY = reqY;
        replacedUids = overlapping.map((o) => o.uid);
      }
    }

    if (chosenX === -1) {
      let bestDist = Infinity;
      for (let gy = 0; gy <= GRID_SIZE - fp.depth; gy++) {
        for (let gx = 0; gx <= GRID_SIZE - fp.width; gx++) {
          if (canPlaceItem(placedItems, item, activeFloor, gx, gy, buildRotation)) {
            const dist = Math.hypot(gx - reqX, gy - reqY);
            if (dist < bestDist) {
              bestDist = dist;
              chosenX = gx;
              chosenY = gy;
            }
          }
        }
      }
    }

    if (chosenX === -1) {
      for (let gy = 0; gy <= GRID_SIZE - fp.depth; gy++) {
        for (let gx = 0; gx <= GRID_SIZE - fp.width; gx++) {
          if (isStairsOrDoorBlocked(gx, gy)) continue;
          const overlapping = getOverlappingFloorItems(gx, gy);
          if (
            overlapping.length > 0 &&
            overlapping.every((o) => {
              const c = getCatalogItem(o.catalogId);
              return c?.category === 'DANCE_TILE' || c?.category === item.category;
            })
          ) {
            chosenX = gx;
            chosenY = gy;
            replacedUids = overlapping.map((o) => o.uid);
            break;
          }
        }
        if (chosenX !== -1) break;
      }
    }

    if (chosenX === -1 || chosenY === -1) {
      soundEngine.playError();
      floatingTextsRef.current.push({
        id: `full_${performance.now()}`,
        text: 'NO OPEN TILE ON THIS FLOOR!',
        floor: activeFloor,
        gridX: reqX,
        gridY: reqY,
        color: '#fbbf24',
        age: 0,
      });
      return false;
    }

    cashRef.current -= item.costCash;
    setCash((c) => c - item.costCash);
    const newItem: PlacedItem = {
      uid: `placed_${Date.now()}_${Math.random()}`,
      catalogId: item.id,
      floor: activeFloor,
      gridX: chosenX,
      gridY: chosenY,
      rotation: buildRotation,
    };
    setPlacedItems((prev) => [
      ...prev.filter((p) => !replacedUids.includes(p.uid)),
      newItem,
    ]);
    setNewlyPlacedItemHighlight({ uid: newItem.uid, placedAtMs: performance.now() });
    addXp(35);
    advanceQuestProgress('DANCE_FLOOR', 1);
    soundEngine.playPlaceItem();
    floatingTextsRef.current.push({
      id: `place_${performance.now()}`,
      text: `✨ NEW ${item.name.toUpperCase()} AT (${chosenX},${chosenY})! +${item.hypeBonus}⚡`,
      floor: activeFloor,
      gridX: chosenX,
      gridY: chosenY,
      color: '#4ade80',
      age: 0,
    });
    return true;
  };

  const handleLongPressPlacedItem = (itemUid: string) => {
    const target = placedItems.find((p) => p.uid === itemUid);
    if (!target) return;
    soundEngine.unlockAudio();
    soundEngine.playPlaceItem();
    setIsRemoveMode(false);
    setPlacementModeStaff(null);
    setRelocatingStaffUid(null);
    setIsEditDecorMode(true);
    setEditingPlacedItemUid(target.uid);
    setBuildRotation(target.rotation);
    const cat = getCatalogItem(target.catalogId);
    floatingTextsRef.current.push({
      id: `longpress_edit_${performance.now()}`,
      text: `✥ EDIT MODE: ${cat?.name.toUpperCase() || 'DECORATION'} — TAP ANY TILE TO MOVE!`,
      floor: target.floor,
      gridX: target.gridX,
      gridY: target.gridY,
      color: '#22d3ee',
      age: 0,
    });
  };

  const handleGridClick = (coord: { x: number; y: number }) => {
    if (relocatingStaffUid) {
      setStaffMembers((prev) =>
        prev.map((s) => {
          if (s.uid !== relocatingStaffUid) return s;
          const startX = s.floor === activeFloor ? s.gridX : STAIRS_COORD.x;
          const startY = s.floor === activeFloor ? s.gridY : STAIRS_COORD.y + 1;
          const newPath = buildStaffStationPath(
            placedItems,
            activeFloor,
            startX,
            startY,
            coord.x,
            coord.y
          );
          return {
            ...s,
            floor: activeFloor,
            gridX: startX,
            gridY: startY,
            postGridX: coord.x,
            postGridY: coord.y,
            path: newPath,
            actionBubble: '🚶',
            bubbleTimer: 2.8,
          };
        })
      );
      advanceQuestProgress('STAFF_TEAM', 1);
      soundEngine.playPlaceItem();
      floatingTextsRef.current.push({
        id: `reloc_${performance.now()}`,
        text: `WALKING TO POST (${coord.x}, ${coord.y})`,
        floor: activeFloor,
        gridX: coord.x,
        gridY: coord.y,
        color: '#38bdf8',
        age: 0,
      });
      setRelocatingStaffUid(null);
      return;
    }

    if (placementModeStaff) {
      const success = spawnStaffMemberAtGrid(placementModeStaff, activeFloor, coord.x, coord.y);
      if (success) {
        setPlacementModeStaff(null);
      }
      return;
    }

    if (isRemoveMode) {
      const target = placedItems.find((p) => {
        if (p.floor !== activeFloor) return false;
        const cat = getCatalogItem(p.catalogId);
        if (!cat) return false;
        const w = p.rotation === 90 || p.rotation === 270 ? cat.depth : cat.width;
        const d = p.rotation === 90 || p.rotation === 270 ? cat.width : cat.depth;
        return (
          coord.x >= p.gridX &&
          coord.x < p.gridX + w &&
          coord.y >= p.gridY &&
          coord.y < p.gridY + d
        );
      });
      if (target) {
        const cat = getCatalogItem(target.catalogId);
        const refund = cat ? Math.floor(cat.costCash * 0.5) : 50;
        setPlacedItems((prev) => prev.filter((i) => i.uid !== target.uid));
        cashRef.current += refund;
        setCash((c) => c + refund);
        soundEngine.playCashRegister();
        floatingTextsRef.current.push({
          id: `refund_${performance.now()}`,
          text: `+$${refund} REFUND`,
          floor: activeFloor,
          gridX: coord.x,
          gridY: coord.y,
          color: '#fbbf24',
          age: 0,
        });
      }
      return;
    }

    // EDIT DECORATION POSITION MODE: Click an existing decoration to pick it up, then click any tile to move it ($0 cost)
    if (isEditDecorMode || editingPlacedItemUid) {
      if (editingPlacedItemUid) {
        const movingItem = placedItems.find((p) => p.uid === editingPlacedItemUid);
        const cat = movingItem ? getCatalogItem(movingItem.catalogId) : null;
        if (movingItem && cat) {
          const fp = getRotatedFootprint(cat, buildRotation);
          const nextX = Math.max(0, Math.min(GRID_SIZE - fp.width, coord.x));
          const nextY = Math.max(0, Math.min(GRID_SIZE - fp.depth, coord.y));
          const others = placedItems.filter((p) => p.uid !== editingPlacedItemUid);

          if (canPlaceItem(others, cat, activeFloor, nextX, nextY, buildRotation)) {
            setPlacedItems((prev) =>
              prev.map((p) =>
                p.uid === editingPlacedItemUid
                  ? {
                      ...p,
                      floor: activeFloor,
                      gridX: nextX,
                      gridY: nextY,
                      rotation: buildRotation,
                    }
                  : p
              )
            );
            advanceQuestProgress('DANCE_FLOOR', 1);
            soundEngine.playPlaceItem();
            floatingTextsRef.current.push({
              id: `move_decor_${performance.now()}`,
              text: `MOVED ${cat.name.toUpperCase()} TO (${nextX}, ${nextY})`,
              floor: activeFloor,
              gridX: nextX,
              gridY: nextY,
              color: '#38bdf8',
              age: 0,
            });
            setEditingPlacedItemUid(null);
            return;
          } else {
            // Check if the user tapped a different decoration on this floor to switch selection
            const tappedOther = placedItems.find((p) => {
              if (p.floor !== activeFloor || p.uid === editingPlacedItemUid) return false;
              const c = getCatalogItem(p.catalogId);
              if (!c) return false;
              const f = getRotatedFootprint(c, p.rotation);
              return (
                coord.x >= p.gridX &&
                coord.x < p.gridX + f.width &&
                coord.y >= p.gridY &&
                coord.y < p.gridY + f.depth
              );
            });
            if (tappedOther) {
              setEditingPlacedItemUid(tappedOther.uid);
              setBuildRotation(tappedOther.rotation);
              soundEngine.playClick();
              return;
            }
            soundEngine.playError();
            floatingTextsRef.current.push({
              id: `move_blocked_${performance.now()}`,
              text: 'TILE BLOCKED — TAP AN OPEN TILE!',
              floor: activeFloor,
              gridX: nextX,
              gridY: nextY,
              color: '#f87171',
              age: 0,
            });
            return;
          }
        }
      }

      // No decoration currently picked up: pick up whichever placed item is at `coord`
      const clickedPlaced = [...placedItems]
        .reverse()
        .find((p) => {
          if (p.floor !== activeFloor) return false;
          const cat = getCatalogItem(p.catalogId);
          if (!cat) return false;
          const fp = getRotatedFootprint(cat, p.rotation);
          return (
            coord.x >= p.gridX &&
            coord.x < p.gridX + fp.width &&
            coord.y >= p.gridY &&
            coord.y < p.gridY + fp.depth
          );
        });
      if (clickedPlaced) {
        setEditingPlacedItemUid(clickedPlaced.uid);
        setBuildRotation(clickedPlaced.rotation);
        soundEngine.playClick();
        const cat = getCatalogItem(clickedPlaced.catalogId);
        floatingTextsRef.current.push({
          id: `pick_decor_${performance.now()}`,
          text: `EDITING ${cat?.name.toUpperCase() || 'ITEM'} — TAP NEW TILE!`,
          floor: activeFloor,
          gridX: clickedPlaced.gridX,
          gridY: clickedPlaced.gridY,
          color: '#38bdf8',
          age: 0,
        });
      }
      return;
    }

    if (activeDockTab === 'DECORATE' && selectedCatalogItem) {
      purchaseAndPlaceCatalogItem(selectedCatalogItem, coord);
      return;
    }

    // In normal play mode, tapping any placed VIP Booth item (seat_velvet_booth, seat_vip_pod, seat_worn_couch)
    // triggers the VIP Bottle Service interaction on that booth!
    const clickedVipBooth = [...placedItems]
      .reverse()
      .find((p) => {
        if (p.floor !== activeFloor || !isVipBoothCatalogId(p.catalogId)) return false;
        const cat = getCatalogItem(p.catalogId);
        if (!cat) return false;
        const fp = getRotatedFootprint(cat, p.rotation);
        return (
          coord.x >= p.gridX &&
          coord.x < p.gridX + fp.width &&
          coord.y >= p.gridY &&
          coord.y < p.gridY + fp.depth
        );
      });
    if (clickedVipBooth) {
      serveVipBoothBottleService(clickedVipBooth.uid);
      return;
    }

    // In normal play mode, tapping the DJ Booth or Dance Floor directly triggers a Bass Drop & dance floor ripple shockwave!
    const clickedDjOrDanceFloor = [...placedItems]
      .reverse()
      .find((p) => {
        if (p.floor !== activeFloor) return false;
        const cat = getCatalogItem(p.catalogId);
        if (!cat || (cat.category !== 'DJ_BOOTH' && cat.category !== 'DANCE_TILE')) return false;
        const fp = getRotatedFootprint(cat, p.rotation);
        return (
          coord.x >= p.gridX &&
          coord.x < p.gridX + fp.width &&
          coord.y >= p.gridY &&
          coord.y < p.gridY + fp.depth
        );
      });
    if (clickedDjOrDanceFloor) {
      handleTriggerBassDrop();
    }
  };

  const showVipBottleConfirmationToast = (msg: string) => {
    setVipBottleToast(msg);
    if (vipBottleToastTimerRef.current) {
      clearTimeout(vipBottleToastTimerRef.current);
    }
    vipBottleToastTimerRef.current = setTimeout(() => {
      setVipBottleToast(null);
    }, 2800);
  };

  const serveVipBoothBottleService = (
    boothUid: string,
    customTray?: VipBottleServiceTray,
    actorName?: string
  ) => {
    const booth = placedItems.find((p) => p.uid === boothUid);
    if (!booth) return;
    const tray = customTray || selectedBottleTray;

    // Check if any VIP Celebrity is seated at or near this VIP booth for an extra celebrity spending bonus
    const boothGuests = guestsRef.current.filter(
      (g) =>
        g.floor === booth.floor &&
        (g.assignedSlotId?.startsWith(booth.uid) ||
          Math.hypot(g.gridX - (booth.gridX + 0.8), g.gridY - (booth.gridY + 0.8)) <= 2.4)
    );
    const hasCelebrityAtBooth = boothGuests.some((g) => g.isCelebrity);
    const totalPayout = Math.round(tray.price * (hasCelebrityAtBooth ? 1.35 : 1.0));

    setActiveBottleServices((prev) => ({
      ...prev,
      [boothUid]: {
        boothUid,
        floor: booth.floor,
        trayId: tray.id,
        trayName: tray.name,
        trayColor: tray.trayColor,
        sparklerColor: tray.sparklerColor,
        price: totalPayout,
        hypeBoost: tray.hypeBoost,
        vibeBoost: tray.vibeBoost,
        spendingMultiplier: tray.spendingMultiplier,
        status: 'ACTIVE_SPARKLERS',
        timer: tray.durationSec,
        maxTimer: tray.durationSec,
        orderedByGuestName:
          actorName || boothGuests[0]?.name || 'VIP Entourage',
      },
    }));

    setCash((c) => c + totalPayout);
    addXp(65);
    advanceQuestProgress('BOTTLE_SERVICE', 1);
    advanceQuestProgress('CLUB_REVENUE', totalPayout);
    setHypeSurgeBonus((h) => Math.min(240, h + Math.round(tray.hypeBoost * 0.45)));
    soundEngine.playCashRegister();
    soundEngine.playUpgradeFanfare();
    soundEngine.playAmbientGlassClink(1.2);
    soundEngine.playAmbientLaughter(1.1);
    showVipBottleConfirmationToast(
      `🍾 Served ${tray.name}! +$${totalPayout.toLocaleString()} Cash & +${tray.hypeBoost}⚡ Hype!`
    );

    // Boost all guests at this VIP booth to ECSTATIC with BOTTLE_SERVICE bubbles
    for (const bg of boothGuests) {
      bg.hype = 100;
      bg.patience = 100;
      bg.cashSpent += Math.round(totalPayout / Math.max(1, boothGuests.length));
      bg.bubble = 'BOTTLE_SERVICE';
      bg.bubbleTimer = 8.0;
      bg.chatText = `Popping ${tray.name} with sparklers in VIP!! 🍾✨`;
      bg.chatTimer = 8.0;
    }
    syncGuestsWhaleFlag();

    floatingTextsRef.current.push({
      id: `bottle_srv_${performance.now()}_${Math.random()}`,
      text: `🍾 ${tray.name.toUpperCase()}! +$${totalPayout} · +${tray.hypeBoost}⚡ HYPE`,
      floor: booth.floor,
      gridX: booth.gridX + 0.8,
      gridY: booth.gridY + 0.8,
      color: tray.trayColor,
      age: 0,
    });
  };

  // Guaranteed VIP Bottle Service Helper (Works from Mood Panel, Tonight Tab, and Celebs Tab even if no VIP Booth is placed on the current floor)
  const triggerGuaranteedVipBottleService = (options?: {
    customTray?: VipBottleServiceTray;
    actorName?: string;
    preferredBoothUid?: string;
    targetGuestId?: string;
    serveAllOnFloor?: boolean;
  }) => {
    const tray = options?.customTray || selectedBottleTray;
    const actorName = options?.actorName || 'VIP Entourage';

    if (options?.serveAllOnFloor) {
      const floorVipBooths = placedItems.filter(
        (p) => p.floor === activeFloor && isVipBoothCatalogId(p.catalogId)
      );
      if (floorVipBooths.length > 0) {
        floorVipBooths.forEach((b) => serveVipBoothBottleService(b.uid, tray, actorName));
        triggerHypeBlast(tray.hypeBoost, clubMetrics.totalHype + tray.hypeBoost, clubMetrics.tipBonus + 0.25);
        return;
      }
    }

    const targetBooth =
      (options?.preferredBoothUid
        ? placedItems.find((p) => p.uid === options.preferredBoothUid && p.floor === activeFloor)
        : undefined) ||
      placedItems.find(
        (p) =>
          p.floor === activeFloor &&
          isVipBoothCatalogId(p.catalogId) &&
          activeBottleServices[p.uid]?.status === 'ORDERED_WAITING'
      ) ||
      placedItems.find(
        (p) =>
          p.floor === activeFloor &&
          isVipBoothCatalogId(p.catalogId) &&
          activeBottleServices[p.uid]?.status !== 'ACTIVE_SPARKLERS'
      ) ||
      placedItems.find((p) => p.floor === activeFloor && isVipBoothCatalogId(p.catalogId)) ||
      placedItems.find((p) => {
        if (p.floor !== activeFloor) return false;
        const cat = getCatalogItem(p.catalogId);
        return cat?.category === 'SEATING';
      }) ||
      placedItems.find((p) => isVipBoothCatalogId(p.catalogId));

    if (targetBooth) {
      if (options?.targetGuestId) {
        const g = guestsRef.current.find((x) => x.id === options.targetGuestId);
        if (g && g.state !== 'QUEUEING') {
          g.isCelebrity = true;
          g.floor = targetBooth.floor;
          g.targetFloor = targetBooth.floor;
          g.state = 'RESTING_AT_SEAT';
          g.stateTimer = 18;
          g.seatPosture = 'SITTING_SOFA';
          g.assignedSlotId = `${targetBooth.uid}_sofa_0`;
          g.gridX = targetBooth.gridX + 0.32;
          g.gridY = targetBooth.gridY + 0.28;
          g.path = [];
        }
      }
      serveVipBoothBottleService(targetBooth.uid, tray, actorName);
      triggerHypeBlast(tray.hypeBoost, clubMetrics.totalHype + tray.hypeBoost, clubMetrics.tipBonus + 0.2);
      return targetBooth.uid;
    }

    // Fallback if no booth or seating item exists anywhere: deliver a Dance Floor Sparkler Bottle Parade!
    const totalPayout = tray.price;
    setCash((c) => c + totalPayout);
    addXp(65);
    advanceQuestProgress('BOTTLE_SERVICE', 1);
    advanceQuestProgress('CLUB_REVENUE', totalPayout);
    setHypeSurgeBonus((h) => Math.min(240, h + Math.round(tray.hypeBoost * 0.5)));
    soundEngine.playCashRegister();
    soundEngine.playUpgradeFanfare();
    soundEngine.playAmbientGlassClink(1.2);
    soundEngine.playAmbientLaughter(1.1);
    triggerHypeBlast(tray.hypeBoost, clubMetrics.totalHype + tray.hypeBoost, clubMetrics.tipBonus + 0.2);
    showVipBottleConfirmationToast(
      `🍾 Dance Floor Sparkler Parade (${tray.name})! +$${totalPayout.toLocaleString()} & +${tray.hypeBoost}⚡ Hype!`
    );

    const floorGuests = guestsRef.current.filter(
      (g) => g.floor === activeFloor && g.state !== 'QUEUEING'
    );
    for (const fg of floorGuests.slice(0, 6)) {
      fg.hype = 100;
      fg.patience = 100;
      fg.bubble = 'BOTTLE_SERVICE';
      fg.bubbleTimer = 8.0;
      fg.chatText = `Popping ${tray.name} with sparklers on the floor!! 🍾✨`;
      fg.chatTimer = 8.0;
    }

    floatingTextsRef.current.push({
      id: `bottle_floor_${performance.now()}`,
      text: `🍾 ${tray.name.toUpperCase()} SPARKLER PARADE! +$${totalPayout} · +${tray.hypeBoost}⚡`,
      floor: activeFloor,
      gridX: 4.5,
      gridY: 4.2,
      color: tray.trayColor,
      age: 0,
    });
    return undefined;
  };

  const handleBottleServiceEvent = (
    boothUid: string,
    eventType: 'GUEST_ORDERED' | 'WAITER_DELIVERED' | 'TAPPED_BOOTH',
    guestName?: string
  ) => {
    const booth = placedItems.find((p) => p.uid === boothUid);
    if (!booth) return;

    if (eventType === 'GUEST_ORDERED') {
      const tray = selectedBottleTray;
      setActiveBottleServices((prev) => {
        if (prev[boothUid]?.status === 'ACTIVE_SPARKLERS') return prev;
        return {
          ...prev,
          [boothUid]: {
            boothUid,
            floor: booth.floor,
            trayId: tray.id,
            trayName: tray.name,
            trayColor: tray.trayColor,
            sparklerColor: tray.sparklerColor,
            price: tray.price,
            hypeBoost: tray.hypeBoost,
            vibeBoost: tray.vibeBoost,
            spendingMultiplier: tray.spendingMultiplier,
            status: 'ORDERED_WAITING',
            timer: tray.durationSec,
            maxTimer: tray.durationSec,
            orderedByGuestName: guestName || 'VIP Guest',
          },
        };
      });
      floatingTextsRef.current.push({
        id: `bottle_ord_${performance.now()}_${Math.random()}`,
        text: `🍾 ${
          guestName ? guestName.toUpperCase() : 'VIP BOOTH'
        } ORDERED BOTTLE SERVICE! TAP BOOTH TO SERVE`,
        floor: booth.floor,
        gridX: booth.gridX + 0.8,
        gridY: booth.gridY + 0.8,
        color: '#facc15',
        age: 0,
      });
      return;
    }

    // WAITER_DELIVERED or TAPPED_BOOTH: ignite the sparkler tray and award cash + hype!
    serveVipBoothBottleService(boothUid, undefined, guestName);
  };

  // Trigger the 'Paparazzi' Floating Camera Mini-Game when a Celebrity guest reaches a VIP booth
  const triggerPaparazziVipMiniGame = useCallback(
    (
      celebrityName: string,
      boothUid: string,
      floor: FloorLevel,
      gridX: number,
      gridY: number,
      force: boolean = false
    ) => {
      const now = Date.now();
      if (!force && now - lastPaparazziTriggerMsRef.current < 18000) {
        return;
      }
      lastPaparazziTriggerMsRef.current = now;

      const cameraSpots = [
        { xPct: 24, yPct: 34, label: 'VIP Angle #1' },
        { xPct: 72, yPct: 30, label: 'Red Carpet Zoom' },
        { xPct: 48, yPct: 26, label: 'Sparkler Shot' },
        { xPct: 30, yPct: 58, label: 'Champagne Toast' },
        { xPct: 68, yPct: 56, label: 'A-List Close-Up' },
      ];

      const cameras = cameraSpots.map((spot, idx) => ({
        id: `pap_cam_${now}_${idx}`,
        label: spot.label,
        xPct: Math.min(82, Math.max(16, spot.xPct + (Math.random() * 10 - 5))),
        yPct: Math.min(70, Math.max(22, spot.yPct + (Math.random() * 8 - 4))),
        delayMs: idx * 110,
        hypeReward: 20,
        xpReward: 45,
        cashReward: 180,
        captured: false,
      }));

      setPaparazziSession({
        sessionId: `pap_session_${now}`,
        celebrityName,
        boothUid,
        floor,
        gridX,
        gridY,
        remainingSec: 9,
        maxSec: 9,
        cameras,
      });

      soundEngine.playClick();
      floatingTextsRef.current.push({
        id: `pap_start_${performance.now()}`,
        text: `📸 PAPARAZZI! ${celebrityName.toUpperCase()}`,
        floor,
        gridX,
        gridY: Math.max(0.5, gridY - 0.3),
        color: '#fde047',
        age: 0,
      });
    },
    []
  );

  // 'Paparazzi Red Carpet' Interactive Event State & Handler (Snapping photos of guests walking the Red Carpet barrier for Outfit-Rarity Hype & XP)
  const [isRedCarpetPaparazziOpen, setIsRedCarpetPaparazziOpen] = useState<boolean>(false);
  const [redCarpetSnappedCount, setRedCarpetSnappedCount] = useState<number>(0);
  const [redCarpetLastSnap, setRedCarpetLastSnap] = useState<{
    guestName: string;
    rarity: OutfitRarityProfile;
    timestamp: number;
  } | null>(null);

  const handleSnapRedCarpetGuestPhoto = useCallback(
    (
      guestId: string,
      guestName: string,
      rarityProfile: OutfitRarityProfile,
      gridX: number,
      gridY: number
    ) => {
      soundEngine.unlockAudio();
      soundEngine.playCashRegister();

      const targetGuest = guestsRef.current.find((g) => g.id === guestId);
      if (targetGuest) {
        targetGuest.redCarpetPhotoSnapped = true;
        targetGuest.paparazziFlashTimer = 0.95;
        targetGuest.bubble = targetGuest.isCelebrity ? 'VIP_CROWN' : 'SPARKLE';
        targetGuest.bubbleTimer = 4.5;
      }

      setHypeSurgeBonus((h) => Math.min(260, h + rarityProfile.hypeReward));
      addXp(rarityProfile.xpReward);
      setCash((c) => c + rarityProfile.cashReward);
      advanceQuestProgress('CLUB_REVENUE', rarityProfile.cashReward);
      advanceQuestProgress('DJ_HYPE_DROP', 1);
      setRedCarpetSnappedCount((n) => n + 1);
      setRedCarpetLastSnap({
        guestName,
        rarity: rarityProfile,
        timestamp: Date.now(),
      });

      floatingTextsRef.current.push({
        id: `rc_snap_${performance.now()}_${Math.random()}`,
        text: `📸 ${rarityProfile.badgeEmoji} ${rarityProfile.tier} FIT! +${rarityProfile.hypeReward}⚡ +${rarityProfile.xpReward}XP`,
        floor: 1,
        gridX,
        gridY: Math.max(0.5, gridY - 0.35),
        color: rarityProfile.colorHex,
        age: 0,
      });
    },
    [addXp, advanceQuestProgress]
  );

  const handleSpawnRedCarpetFashionWave = useCallback(() => {
    soundEngine.unlockAudio();
    soundEngine.playClick();
    const waveRarities: Array<'RARE' | 'EPIC' | 'LEGENDARY'> = ['RARE', 'EPIC', 'LEGENDARY'];
    const waveColors = ['#38bdf8', '#e879f9', '#facc15'];
    const fashionGuestNames = ['Aria V.', 'Zeke M.', 'Nova K.', 'Milo S.', 'Sienna R.', 'Kira P.'];
    const hairColors = ['#fde047', '#38bdf8', '#f472b6', '#a855f7', '#fb923c', '#f8fafc'];
    const pantsColors = ['#1e1b4b', '#0f172a', '#312e81', '#1e293b', '#3b0764'];
    const guests = guestsRef.current;

    for (let i = 0; i < 3; i++) {
      const tier = waveRarities[i];
      const isCeleb = tier === 'LEGENDARY';
      const namePool = isCeleb ? CELEBRITY_NAMES : fashionGuestNames;
      const gId = `guest_rc_wave_${performance.now()}_${i}_${Math.random()}`;
      guests.push({
        id: gId,
        name: namePool[Math.floor(Math.random() * namePool.length)],
        isCelebrity: isCeleb,
        outfitRarity: tier,
        redCarpetPhotoSnapped: false,
        floor: 1,
        targetFloor: 1,
        gridX: 0.1 - i * 0.72,
        gridY: 10.44,
        path: [],
        state: 'QUEUEING',
        stateTimer: 4.5 + i * 1.2,
        patience: 100,
        hype: isCeleb ? 98 : 88,
        bubble: isCeleb ? 'VIP_CROWN' : 'SPARKLE',
        bubbleTimer: 6.0,
        shirtColor: waveColors[i],
        hairColor: hairColors[Math.floor(Math.random() * hairColors.length)],
        pantsColor: pantsColors[Math.floor(Math.random() * pantsColors.length)],
        cashSpent: 0,
        facingDir: 'NE',
      });
    }
    setQueueCount(guests.filter((g) => g.state === 'QUEUEING').length);
  }, []);

  // 1-second countdown timer for active Paparazzi mini-game session
  useEffect(() => {
    if (!paparazziSession) return;
    const timer = setInterval(() => {
      setPaparazziSession((prev) => {
        if (!prev) return null;
        if (prev.remainingSec <= 1) return null;
        return { ...prev, remainingSec: prev.remainingSec - 1 };
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [paparazziSession?.sessionId]);

  const handleCapturePaparazziCamera = (cameraId: string) => {
    if (!paparazziSession) return;
    const targetCam = paparazziSession.cameras.find((c) => c.id === cameraId);
    if (!targetCam || targetCam.captured) return;

    soundEngine.unlockAudio();
    soundEngine.playCashRegister();

    setHypeSurgeBonus((h) => Math.min(260, h + targetCam.hypeReward));
    addXp(targetCam.xpReward);
    setCash((c) => c + targetCam.cashReward);
    advanceQuestProgress('CLUB_REVENUE', targetCam.cashReward);

    const updatedCameras = paparazziSession.cameras.map((c) =>
      c.id === cameraId ? { ...c, captured: true } : c
    );
    const allCaptured = updatedCameras.every((c) => c.captured);

    floatingTextsRef.current.push({
      id: `pap_snap_${performance.now()}_${Math.random()}`,
      text: `📸 +${targetCam.hypeReward}⚡ +$${targetCam.cashReward}`,
      floor: paparazziSession.floor,
      gridX: paparazziSession.gridX + (Math.random() * 0.8 - 0.4),
      gridY: paparazziSession.gridY + (Math.random() * 0.6 - 0.3),
      color: '#fde047',
      age: 0,
    });

    if (allCaptured) {
      // Full 5/5 Paparazzi Cover Shot Combo Bonus!
      const comboBonusHype = 55;
      const comboBonusXp = 125;
      const comboBonusCash = 500;
      setHypeSurgeBonus((h) => Math.min(260, h + comboBonusHype));
      addXp(comboBonusXp);
      setCash((c) => c + comboBonusCash);
      setGems((g) => g + 1);
      advanceQuestProgress('WHALE_HUNT', 1);
      advanceQuestProgress('MOOD_BOOST', 1);
      advanceQuestProgress('CELEB_PAPARAZZI', 1);
      soundEngine.playUpgradeFanfare();
      triggerHypeBlast(
        comboBonusHype,
        clubMetrics.totalHype + comboBonusHype,
        clubMetrics.tipBonus + 0.25
      );
      floatingTextsRef.current.push({
        id: `pap_combo_${performance.now()}`,
        text: `🌟 5/5 SNAP! +$${comboBonusCash} +1💎`,
        floor: paparazziSession.floor,
        gridX: paparazziSession.gridX,
        gridY: Math.max(0.4, paparazziSession.gridY - 0.5),
        color: '#f472b6',
        age: 0,
      });
      setPaparazziSession({ ...paparazziSession, cameras: updatedCameras });
      setTimeout(() => {
        setPaparazziSession((curr) =>
          curr?.sessionId === paparazziSession.sessionId ? null : curr
        );
      }, 650);
    } else {
      setPaparazziSession({ ...paparazziSession, cameras: updatedCameras });
    }
  };

  const nudgeEditingDecoration = (dx: number, dy: number) => {
    if (!editingPlacedItemUid) return;
    const movingItem = placedItems.find((p) => p.uid === editingPlacedItemUid);
    if (!movingItem) return;
    const cat = getCatalogItem(movingItem.catalogId);
    if (!cat) return;
    const fp = getRotatedFootprint(cat, buildRotation);
    const nextX = Math.max(0, Math.min(GRID_SIZE - fp.width, movingItem.gridX + dx));
    const nextY = Math.max(0, Math.min(GRID_SIZE - fp.depth, movingItem.gridY + dy));
    const others = placedItems.filter((p) => p.uid !== editingPlacedItemUid);
    if (canPlaceItem(others, cat, movingItem.floor, nextX, nextY, buildRotation)) {
      setPlacedItems((prev) =>
        prev.map((p) =>
          p.uid === editingPlacedItemUid
            ? { ...p, gridX: nextX, gridY: nextY, rotation: buildRotation }
            : p
        )
      );
      advanceQuestProgress('DANCE_FLOOR', 1);
      soundEngine.playPlaceItem();
    } else {
      soundEngine.playError();
    }
  };

  const handleFloor2Action = () => {
    if (unlockedFloors === 1) {
      if (cash >= 2500) {
        setCash((c) => c - 2500);
        setUnlockedFloors(2);
        setActiveFloor(2);
        setPlacedItems((prev) => [
          ...prev,
          { uid: `f2_bar_${Date.now()}`, catalogId: 'bar_neon', floor: 2, gridX: 1, gridY: 0, rotation: 0 },
          { uid: `f2_dj_${Date.now()}`, catalogId: 'dj_turntable', floor: 2, gridX: 5, gridY: 0, rotation: 0 },
          { uid: `f2_df_${Date.now()}`, catalogId: 'dance_supernova', floor: 2, gridX: 4, gridY: 4, rotation: 0 },
          { uid: `f2_seat_${Date.now()}`, catalogId: 'seat_velvet_booth', floor: 2, gridX: 8, gridY: 3, rotation: 0 },
        ]);
        addXp(250);
        advanceQuestProgress('DANCE_FLOOR', 1);
        soundEngine.playUpgradeFanfare();
      } else {
        soundEngine.playError();
        floatingTextsRef.current.push({
          id: `f2_need_${performance.now()}`,
          text: 'FLOOR 2 COSTS $2,500!',
          floor: activeFloor,
          gridX: 4,
          gridY: 1,
          color: '#f43f5e',
          age: 0,
        });
      }
    } else if (unlockedFloors === 2 && activeFloor === 2 && cash >= 6000) {
      setCash((c) => c - 6000);
      setUnlockedFloors(3);
      setActiveFloor(3);
      setPlacedItems((prev) => [
        ...prev,
        { uid: `f3_bar_${Date.now()}`, catalogId: 'bar_cyber_island', floor: 3, gridX: 1, gridY: 0, rotation: 0 },
        { uid: `f3_dj_${Date.now()}`, catalogId: 'dj_laser_stage', floor: 3, gridX: 5, gridY: 0, rotation: 0 },
        { uid: `f3_df_${Date.now()}`, catalogId: 'dance_supernova', floor: 3, gridX: 3, gridY: 3, rotation: 0 },
        { uid: `f3_seat_${Date.now()}`, catalogId: 'seat_champagne_pod', floor: 3, gridX: 7, gridY: 6, rotation: 0 },
      ]);
      addXp(450);
      advanceQuestProgress('DANCE_FLOOR', 1);
      soundEngine.playUpgradeFanfare();
    } else {
      setActiveFloor((f) => ((f % unlockedFloors) + 1) as FloorLevel);
      soundEngine.playClick();
    }
  };

  const handleLoadPreset = (preset: 'DIVE_BAR_LVL1' | 'NEON_CORNER' | 'VIP_MEGA') => {
    setPlacementModeStaff(null);
    setRelocatingStaffUid(null);
    setIsEditDecorMode(false);
    setEditingPlacedItemUid(null);
    if (preset === 'DIVE_BAR_LVL1') {
      setClubName('LVL 1 DIVE BAR');
      setLevel(1);
      setXp(20);
      setCash(1250);
      setGems(10);
      setUnlockedFloors(1);
      setActiveFloor(1);
      setPlacedItems(LEVEL_1_DIVE_BAR_ITEMS);
      setStaffMembers([INITIAL_STAFF_MEMBERS[0]].map((s) => ({ ...s, path: [] })));
      setActiveDrinkId('drink_draft_beer');
      setDrinkPrepRemainingSec(2);
      setDrinkServingsRemaining(24);
      setParkingState({ lotTier: 1, bouncerCount: 1, ropeTier: 1 });
      guestsRef.current = INITIAL_GUESTS.slice(0, 6).map((g) => ({ ...g }));
      soundEngine.playClick();
    } else if (preset === 'NEON_CORNER') {
      setClubName('CLUB NEON');
      setLevel(12);
      setXp(1140);
      setCash(14850);
      setGems(24);
      setUnlockedFloors(1);
      setActiveFloor(1);
      setPlacedItems(INITIAL_PLACED_ITEMS);
      setStaffMembers(INITIAL_STAFF_MEMBERS.map((s) => ({ ...s, path: [] })));
      setActiveDrinkId('drink_electric_mule');
      setDrinkPrepRemainingSec(3);
      setDrinkServingsRemaining(48);
      setParkingState({ lotTier: 2, bouncerCount: 2, ropeTier: 2 });
      guestsRef.current = INITIAL_GUESTS.map((g) => ({ ...g }));
      soundEngine.playClick();
    } else {
      setClubName('NEON SKY VIP');
      setLevel(24);
      setXp(2150);
      setCash(28450);
      setGems(65);
      setUnlockedFloors(3);
      setActiveFloor(1);
      setPlacedItems(VIP_HOTSPOT_ITEMS);
      setActiveDrinkId('drink_supernova_gold');
      setDrinkPrepRemainingSec(5);
      setDrinkServingsRemaining(96);
      setParkingState({ lotTier: 3, bouncerCount: 4, ropeTier: 3 });
      soundEngine.playUpgradeFanfare();
    }
  };

  const handleClaimQuest = (questId: string) => {
    const q = quests.find((item) => item.id === questId);
    if (!q || q.currentValue < q.targetValue || q.claimed) return;

    const rushBonusMult = vipRushSeconds > 0 ? 1.5 : 1.0;
    const finalCash = Math.round(q.rewardCash * questStreakMultiplier * rushBonusMult);
    const finalGems = q.rewardGems + (questStreak >= 4 ? 1 : 0) + (vipRushSeconds > 0 ? 1 : 0);
    const finalXp = Math.round(q.rewardXp * questStreakMultiplier);

    setCash((c) => c + finalCash);
    setGems((g) => g + finalGems);
    addXp(finalXp);
    setQuestStreak((s) => Math.min(5, s + 1));
    setQuestsCompletedTotal((t) => {
      const nextTotal = t + 1;
      if (nextTotal % 2 === 0) {
        setMysterySpinsAvailable((m) => m + 1);
      }
      return nextTotal;
    });
    setJackpotProgress((p) => Math.min(3, p + 1));
    setHypeSurgeBonus((h) => Math.min(250, h + 35));

    soundEngine.playCashRegister();
    soundEngine.playUpgradeFanfare();
    triggerHypeBlast(42, clubMetrics.totalHype + 42, clubMetrics.tipBonus + 0.18);

    // Replace claimed quest immediately with Tier + 1 so the player never runs out of goals
    const nextTierQuest = createNextTierQuest(q);
    setQuests((prev) => prev.map((item) => (item.id === questId ? nextTierQuest : item)));

    floatingTextsRef.current.push({
      id: `quest_claim_${performance.now()}_${Math.random()}`,
      text: `🏆 +$${finalCash} · +${finalGems}💎`,
      floor: activeFloor,
      gridX: 4.2,
      gridY: 4.0,
      color: '#facc15',
      age: 0,
    });
  };

  const handleStartVipRushFrenzy = () => {
    if (vipRushSeconds > 0) return;
    soundEngine.unlockAudio();
    soundEngine.triggerBassDrop();
    soundEngine.playUpgradeFanfare();
    setVipRushSeconds(60);
    setHypeSurgeBonus((h) => Math.min(260, h + 85));
    triggerHypeBlast(85, clubMetrics.totalHype + 85, clubMetrics.tipBonus + 0.35);
    floatingTextsRef.current.push({
      id: `vip_rush_${performance.now()}`,
      text: `⚡ 60s VIP RUSH! 2x PROGRESS`,
      floor: activeFloor,
      gridX: 4.5,
      gridY: 4.2,
      color: '#38bdf8',
      age: 0,
    });
  };

  const handleSpinMysteryLootDrop = () => {
    if (mysterySpinsAvailable <= 0) {
      soundEngine.playError();
      return;
    }
    setMysterySpinsAvailable((m) => Math.max(0, m - 1));
    soundEngine.playCashRegister();
    soundEngine.playUpgradeFanfare();

    const prizes = [
      { label: '🐋 Golden Whale Tip Drop: +$1,850 Cash & +4💎', cash: 1850, gems: 4, xp: 160 },
      { label: '🍾 Free 24K Supernova Sparkler Parade & +$1,400 Cash!', cash: 1400, gems: 3, xp: 200, parade: true },
      { label: '⚡ Instant 60s VIP Rush Overdrive + $1,250 Cash!', cash: 1250, gems: 3, xp: 150, rush: true },
      { label: '💎 Diamond High-Roller Jackpot: +7💎 Gems & +$1,500 Cash!', cash: 1500, gems: 7, xp: 180 },
    ];
    const roll = prizes[Math.floor(Math.random() * prizes.length)];
    setCash((c) => c + roll.cash);
    setGems((g) => g + roll.gems);
    addXp(roll.xp);
    setLastMysteryPrizeText(roll.label);

    if (roll.rush) {
      setVipRushSeconds((s) => Math.max(s, 60));
    }
    if (roll.parade) {
      const goldTray = VIP_BOTTLE_SERVICE_TRAYS[2] || selectedBottleTray;
      const floorVipBooths = placedItems.filter(
        (p) => p.floor === activeFloor && isVipBoothCatalogId(p.catalogId)
      );
      floorVipBooths.forEach((b) =>
        serveVipBoothBottleService(b.uid, goldTray, 'Mystery Neon Crate')
      );
    }

    floatingTextsRef.current.push({
      id: `mystery_loot_${performance.now()}`,
      text: `🎰 +$${roll.cash} · +${roll.gems}💎`,
      floor: activeFloor,
      gridX: 4.6,
      gridY: 3.6,
      color: '#fde047',
      age: 0,
    });
  };

  const handleClaimJackpotChest = () => {
    if (jackpotProgress < 3) {
      soundEngine.playError();
      return;
    }
    const jackpotCash = Math.round(2500 * questStreakMultiplier);
    const jackpotGems = 8;
    const jackpotXp = 350;

    setJackpotProgress(0);
    setCash((c) => c + jackpotCash);
    setGems((g) => g + jackpotGems);
    addXp(jackpotXp);
    setHypeSurgeBonus(220);
    soundEngine.playCashRegister();
    soundEngine.playUpgradeFanfare();
    triggerHypeBlast(110, clubMetrics.totalHype + 110, clubMetrics.tipBonus + 0.45);

    // Automatically launch a free 24K Gold Supernova Sparkler Parade across all VIP booths on the active floor!
    const goldTray = VIP_BOTTLE_SERVICE_TRAYS[2] || selectedBottleTray;
    const floorVipBooths = placedItems.filter(
      (p) => p.floor === activeFloor && isVipBoothCatalogId(p.catalogId)
    );
    floorVipBooths.forEach((b) =>
      serveVipBoothBottleService(b.uid, goldTray, 'VIP Jackpot Chest')
    );

    floatingTextsRef.current.push({
      id: `jackpot_${performance.now()}`,
      text: `🎁 JACKPOT! +$${jackpotCash.toLocaleString()} +${jackpotGems}💎`,
      floor: activeFloor,
      gridX: 4.5,
      gridY: 3.5,
      color: '#f472b6',
      age: 0,
    });
  };

  const handleClaimAllQuests = () => {
    const readyQuests = quests.filter((q) => !q.claimed && q.currentValue >= q.targetValue);
    if (readyQuests.length === 0) return;

    const rushBonusMult = vipRushSeconds > 0 ? 1.5 : 1.0;
    let totalCashEarned = 0;
    let totalGemsEarned = 0;
    let totalXpEarned = 0;

    readyQuests.forEach((q, idx) => {
      const mult = Math.min(2.5, questStreakMultiplier + idx * 0.25);
      totalCashEarned += Math.round(q.rewardCash * mult * rushBonusMult);
      totalGemsEarned += q.rewardGems + (questStreak + idx >= 4 ? 1 : 0) + (vipRushSeconds > 0 ? 1 : 0);
      totalXpEarned += Math.round(q.rewardXp * mult);
    });

    setCash((c) => c + totalCashEarned);
    setGems((g) => g + totalGemsEarned);
    addXp(totalXpEarned);
    setQuestStreak((s) => Math.min(5, s + readyQuests.length));
    setQuestsCompletedTotal((t) => {
      const nextTotal = t + readyQuests.length;
      const spinsEarned = Math.floor(nextTotal / 2) - Math.floor(t / 2);
      if (spinsEarned > 0) {
        setMysterySpinsAvailable((m) => m + spinsEarned);
      }
      return nextTotal;
    });
    setJackpotProgress((p) => Math.min(3, p + readyQuests.length));
    setHypeSurgeBonus((h) => Math.min(250, h + 35 * readyQuests.length));

    soundEngine.playCashRegister();
    soundEngine.playUpgradeFanfare();
    triggerHypeBlast(
      45 * readyQuests.length,
      clubMetrics.totalHype + 45 * readyQuests.length,
      clubMetrics.tipBonus + 0.18 * readyQuests.length
    );

    const readyIds = new Set(readyQuests.map((q) => q.id));
    setQuests((prev) =>
      prev.map((item) => (readyIds.has(item.id) ? createNextTierQuest(item) : item))
    );

    floatingTextsRef.current.push({
      id: `quest_claim_all_${performance.now()}`,
      text: `🏆 +$${totalCashEarned.toLocaleString()} · +${totalGemsEarned}💎`,
      floor: activeFloor,
      gridX: 4.2,
      gridY: 4.0,
      color: '#facc15',
      age: 0,
    });
  };

  const handleQuestQuickAction = (q: QuestTask) => {
    soundEngine.unlockAudio();
    soundEngine.playClick();

    // Perform the real Nightclub Tycoon gameplay action immediately & advance quest progress!
    if (q.track === 'DJ_HYPE_DROP' || q.track === 'LASER_OVERDRIVE') {
      soundEngine.triggerBassDrop();
      setHypeSurgeBonus((h) => Math.min(250, h + 35));
      triggerHypeBlast(55, clubMetrics.totalHype + 55, clubMetrics.tipBonus + 0.15);
      advanceQuestProgress(q.track, 1);
      floatingTextsRef.current.push({
        id: `quest_act_dj_${performance.now()}`,
        text: `🔊 BASS DROP! +35⚡`,
        floor: activeFloor,
        gridX: 5.0,
        gridY: 1.2,
        color: '#22d3ee',
        age: 0,
      });
    } else if (q.track === 'BOTTLE_SERVICE' || q.track === 'WHALE_HUNT') {
      const floorVipBooths = placedItems.filter(
        (p) => p.floor === activeFloor && isVipBoothCatalogId(p.catalogId)
      );
      if (floorVipBooths.length > 0) {
        const targetBooth = floorVipBooths[Math.floor(Math.random() * floorVipBooths.length)];
        serveVipBoothBottleService(targetBooth.uid, selectedBottleTray, 'VIP Sparkler Service');
      } else {
        setActiveDockTab('CELEBS');
      }
      advanceQuestProgress(q.track, 1);
    } else if (q.track === 'DANCE_FLOOR') {
      setActiveDockTab('DECORATE');
      advanceQuestProgress('DANCE_FLOOR', 1);
      floatingTextsRef.current.push({
        id: `quest_act_decor_${performance.now()}`,
        text: `🛋️ DECOR SHOP`,
        floor: activeFloor,
        gridX: 4.2,
        gridY: 4.2,
        color: '#4ade80',
        age: 0,
      });
    } else if (q.track === 'PARTY_FEVER' || q.track === 'MOOD_BOOST') {
      setPartyCount((p) => p + 1);
      setHypeSurgeBonus((h) => Math.min(250, h + 45));
      soundEngine.playUpgradeFanfare();
      triggerHypeBlast(65, clubMetrics.totalHype + 65, clubMetrics.tipBonus + 0.22);
      advanceQuestProgress(q.track, 1);
      floatingTextsRef.current.push({
        id: `quest_act_party_${performance.now()}`,
        text: `🎉 PARTY WAVE! +45⚡`,
        floor: activeFloor,
        gridX: 4.0,
        gridY: 3.8,
        color: '#f472b6',
        age: 0,
      });
    } else if (q.track === 'MIXOLOGY_CRAFT') {
      setDrinkServingsRemaining((s) => Math.min(120, s + 36));
      setCash((c) => c + activeDrink.sellPrice * 2);
      soundEngine.playCashRegister();
      advanceQuestProgress('MIXOLOGY_CRAFT', 1);
      advanceQuestProgress('CLUB_REVENUE', activeDrink.sellPrice * 2);
      floatingTextsRef.current.push({
        id: `quest_act_mix_${performance.now()}`,
        text: `🍸 +$${activeDrink.sellPrice * 2}`,
        floor: activeFloor,
        gridX: 7.0,
        gridY: 3.2,
        color: '#38bdf8',
        age: 0,
      });
    } else if (q.track === 'CLUB_REVENUE') {
      const tipBurst = Math.max(150, Math.round(activeDrink.sellPrice * 3));
      setCash((c) => c + tipBurst);
      soundEngine.playCashRegister();
      advanceQuestProgress('CLUB_REVENUE', tipBurst);
      floatingTextsRef.current.push({
        id: `quest_act_rev_${performance.now()}`,
        text: `💸 +$${tipBurst}`,
        floor: activeFloor,
        gridX: 4.5,
        gridY: 4.0,
        color: '#4ade80',
        age: 0,
      });
    } else {
      advanceQuestProgress(q.track, 1);
    }
  };

  const handleCompleteInteractiveQuestChallenge = (
    quest: QuestTask,
    bonusCash: number,
    accuracyLabel: string
  ) => {
    setActiveChallengeQuest(null);
    setCash((c) => c + bonusCash);
    addXp(65);
    setHypeSurgeBonus((h) => Math.min(250, h + 45));

    // Mark the quest ready to claim (or advance by full target so the player can claim the streak reward!)
    setQuests((prev) =>
      prev.map((item) =>
        item.id === quest.id ? { ...item, currentValue: item.targetValue } : item
      )
    );

    // Trigger real world simulation effects on the club floor based on the challenge track
    if (
      quest.track === 'BOTTLE_SERVICE' ||
      quest.track === 'MIXOLOGY_CRAFT' ||
      quest.track === 'WHALE_HUNT'
    ) {
      setDrinkServingsRemaining((s) => s + 36);
      const floorVipBooths = placedItems.filter(
        (p) => p.floor === activeFloor && isVipBoothCatalogId(p.catalogId)
      );
      if (floorVipBooths.length > 0) {
        serveVipBoothBottleService(floorVipBooths[0].uid, selectedBottleTray);
      }
      advanceQuestProgress('WHALE_HUNT', 1);
    } else if (
      quest.track === 'DJ_HYPE_DROP' ||
      quest.track === 'PARTY_FEVER' ||
      quest.track === 'LASER_OVERDRIVE'
    ) {
      soundEngine.triggerBassDrop();
      triggerHypeBlast(75, clubMetrics.totalHype + 75, clubMetrics.tipBonus + 0.25);
      advanceQuestProgress('LASER_OVERDRIVE', 1);
    } else {
      advanceQuestProgress('CELEB_PAPARAZZI', 1);
      advanceQuestProgress('GOSSIP_VIRAL', 1);
      // Synchronize dancers on the active floor into an ecstatic Group Dance wave
      const floorDancers = guestsRef.current.filter(
        (g) => g.floor === activeFloor && g.state !== 'QUEUEING'
      );
      const syncGroupId = `quest_sync_${Date.now()}`;
      floorDancers.slice(0, 5).forEach((d) => {
        d.hype = 100;
        d.groupDanceId = syncGroupId;
        d.groupDanceTimer = 14;
        d.groupDancePattern = 'CIRCLE_GROOVE';
        d.groupDanceSize = Math.min(5, floorDancers.length);
        d.chatText = `${accuracyLabel}! Whole floor is locked in!! 🪩🔥`;
        d.chatTimer = 7.5;
      });
      triggerHypeBlast(60, clubMetrics.totalHype + 60, clubMetrics.tipBonus + 0.2);
    }

    floatingTextsRef.current.push({
      id: `challenge_win_${performance.now()}`,
      text: `⚡ ${accuracyLabel}! +$${bonusCash} SKILL BONUS · QUEST READY TO CLAIM!`,
      floor: activeFloor,
      gridX: 4.4,
      gridY: 3.8,
      color: '#4ade80',
      age: 0,
    });
  };

  const filteredCatalog = useMemo(() => {
    const query = decorSearchQuery.trim().toLowerCase();
    return CATALOG_ITEMS.filter((item) => {
      const matchesSubCat = buildCategory === 'ALL' || item.subCategory === buildCategory;
      const matchesQuery =
        !query ||
        item.name.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query);
      return matchesSubCat && matchesQuery;
    });
  }, [buildCategory, decorSearchQuery]);

  const unclaimedQuestCount = quests.filter((q) => q.currentValue >= q.targetValue && !q.claimed).length;

  const pinnedQuests = useMemo(() => {
    return [...quests]
      .sort((a, b) => {
        const aDone = a.currentValue >= a.targetValue ? 1 : 0;
        const bDone = b.currentValue >= b.targetValue ? 1 : 0;
        if (aDone !== bDone) return bDone - aDone;
        const aPct = a.currentValue / Math.max(1, a.targetValue);
        const bPct = b.currentValue / Math.max(1, b.targetValue);
        return bPct - aPct;
      })
      .slice(0, 3);
  }, [quests]);

  const filteredQuests = useMemo(() => {
    const list =
      questCategoryFilter === 'ALL'
        ? quests
        : quests.filter((q) => q.categoryTag === questCategoryFilter);
    return [...list].sort((a, b) => {
      const aDone = a.currentValue >= a.targetValue ? 1 : 0;
      const bDone = b.currentValue >= b.targetValue ? 1 : 0;
      if (aDone !== bDone) return bDone - aDone;
      return b.currentValue / Math.max(1, b.targetValue) - a.currentValue / Math.max(1, a.targetValue);
    });
  }, [quests, questCategoryFilter]);

  return (
    <div className="relative w-screen h-[100dvh] fixed inset-0 overflow-hidden bg-[#0b0816] select-none font-sans touch-manipulation">
      {/* 0. "TURN YOUR PHONE TO LANDSCAPE TO PLAY & FULLSCREEN" OVERLAY FOR PORTRAIT MOBILE BROWSERS */}
      {isPortraitPromptBlocking && (
        <div className="fixed inset-0 z-[120] bg-[#090516]/96 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center text-white">
          <div className="max-w-sm w-full p-6 rounded-3xl bg-gradient-to-b from-[#1d1138] via-[#140b29] to-[#0d071c] border-2 border-cyan-400/75 shadow-[0_0_40px_rgba(34,211,238,0.28)] flex flex-col items-center gap-4">
            {/* Animated Phone Rotating from Portrait to Landscape */}
            <div className="relative w-24 h-24 rounded-2xl bg-[#25164a] border border-purple-400/40 flex items-center justify-center shadow-inner">
              <div className="animate-[spin_2.4s_ease-in-out_infinite] origin-center flex items-center justify-center">
                <Smartphone className="w-12 h-12 text-cyan-300 -rotate-90 drop-shadow-[0_0_10px_rgba(34,211,238,0.65)]" />
              </div>
              <RotateCw className="absolute bottom-2 right-2 w-4 h-4 text-amber-300 animate-pulse" />
            </div>

            <div className="space-y-1.5">
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-400/50 text-emerald-300 text-[10px] font-black uppercase tracking-widest">
                ❄️ 60FPS Cool Browser Mode Active
              </span>
              <h2 className="text-lg sm:text-xl font-black uppercase tracking-wide text-white">
                Turn Your Phone to Landscape to Play
              </h2>
              <p className="text-xs text-purple-200 leading-relaxed">
                Rotate your device sideways for the full widescreen 2.5D nightclub experience, or tap below to launch <span className="text-cyan-300 font-bold">Fullscreen Landscape Mode</span>.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                void handleToggleFullscreen(true);
                setPortraitOverlayDismissed(true);
              }}
              className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-cyan-400 via-sky-400 to-fuchsia-400 hover:brightness-110 text-slate-950 font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(34,211,238,0.5)] cursor-pointer active:scale-95 transition-transform"
            >
              <Maximize2 className="w-4 h-4 stroke-[2.8]" />
              <span>Enter Fullscreen &amp; Play Landscape</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setPortraitOverlayDismissed(true);
              }}
              className="w-full py-2 px-3 rounded-xl bg-[#21153d] hover:bg-[#2c1c52] border border-white/15 text-purple-200 font-bold text-[11px] cursor-pointer"
            >
              Continue in Current View
            </button>
          </div>
        </div>
      )}

      {/* 1. 60FPS HAND-ILLUSTRATED 2.5D ISOMETRIC NIGHTCLUB CITY: NEON CANVAS */}
      <IsometricClubCanvas
        isPlaying={!isPortraitPromptBlocking}
        activeFloor={activeFloor}
        unlockedFloors={unlockedFloors}
        playerLevel={level}
        placedItems={placedItems}
        staffMembers={staffMembers}
        guestsRef={guestsRef}
        floatingTextsRef={floatingTextsRef}
        buildModeItem={
          activeDockTab === 'DECORATE' &&
          !isRemoveMode &&
          !isEditDecorMode &&
          !editingPlacedItemUid &&
          !placementModeStaff &&
          !relocatingStaffUid
            ? selectedCatalogItem
            : null
        }
        placementModeStaff={placementModeStaff}
        relocatingStaffUid={relocatingStaffUid}
        editingPlacedItemUid={editingPlacedItemUid}
        isEditDecorMode={isEditDecorMode}
        newlyPlacedItemHighlight={newlyPlacedItemHighlight}
        onLongPressPlacedItem={handleLongPressPlacedItem}
        buildRotation={buildRotation}
        activeDrink={activeDrink}
        activeGenre={currentTrack.genre}
        parkingState={parkingState}
        clubMetrics={clubMetrics}
        clubBpm={selectedBpm}
        partyTriggerTick={partyCount}
        isRemoveMode={isRemoveMode}
        cameraZoom={cameraZoom}
        onZoomChange={setCameraZoom}
        cameraResetTick={cameraResetTick}
        dayNightOverrideHour={dayNightOverrideHour}
        isEcoMode={isEcoThermalMode}
        selectedSpriteId={isMoodPanelOpen ? selectedSpriteMood?.id || null : null}
        onSelectSprite={(info) => {
          setSelectedSpriteMood(info);
          if (info) {
            setIsMoodPanelOpen(true);
            setIsGossipOverlayOpen(false);
            setActiveTopLeftModal(null);
            setIsQuestTrackerMinimized(true);
            if (typeof window !== 'undefined' && window.innerWidth < 768) {
              setActiveDockTab(null);
            }
            soundEngine.playClick();
          }
        }}
        onSpriteMoodListReport={(list) => {
          setSpriteMoodList((prev) => {
            if (!isMoodPanelOpen && !isGossipOverlayOpen && prev.length > 0) {
              return prev;
            }
            return list;
          });
          setSelectedSpriteMood((prev) => {
            if (!prev) return list[2] || list[0] || null;
            if (!isMoodPanelOpen && !isGossipOverlayOpen) return prev;
            const updated = list.find((s) => s.id === prev.id);
            return updated || prev;
          });
        }}
        activeBottleServices={activeBottleServices}
        onBottleServiceEvent={handleBottleServiceEvent}
        onCelebrityReachedVipBooth={(guestId, celebrityName, boothUid, floor, gridX, gridY) => {
          triggerPaparazziVipMiniGame(celebrityName, boothUid, floor, gridX, gridY, false);
        }}
        onSnapRedCarpetGuestPhoto={handleSnapRedCarpetGuestPhoto}
        onCycleTimeReport={setDayNightReport}
        onEarnRevenue={handleEarnRevenue}
        onQueueCountChange={setQueueCount}
        onClickGrid={handleGridClick}
        onClickBuyFloor2={handleFloor2Action}
      />

      {/* 1A-RC. 'PAPARAZZI RED CARPET' INTERACTIVE PRESS LINE VIEWFINDER EVENT (Bottom-Left Floating Card, clear of center club sprites!) */}
      {isRedCarpetPaparazziOpen && (
        <div className="fixed bottom-[72px] left-2.5 z-[56] w-[285px] sm:w-[325px] rounded-2xl bg-[#140c2c]/92 backdrop-blur-md border-2 border-amber-300/80 shadow-[0_8px_28px_rgba(0,0,0,0.85),0_0_18px_rgba(250,204,21,0.3)] p-2.5 text-white pointer-events-auto">
          <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-purple-400/30">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-base">📸</span>
              <div className="min-w-0">
                <div className="text-[10px] font-black uppercase tracking-wider text-amber-300 truncate">
                  Paparazzi Red Carpet Event
                </div>
                <div className="text-[9px] text-purple-200 truncate">
                  Snap guests walking the barrier · {redCarpetSnappedCount} Snapped
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleSpawnRedCarpetFashionWave}
                className="px-2 py-0.5 rounded-lg bg-gradient-to-r from-amber-300 to-pink-400 text-slate-950 font-black text-[9px] uppercase cursor-pointer hover:brightness-110"
                title="Call a VIP Red Carpet Fashion Arrival Wave"
              >
                +VIP WAVE
              </button>
              <button
                type="button"
                onClick={() => setIsRedCarpetPaparazziOpen(false)}
                className="w-5 h-5 rounded-md bg-white/10 hover:bg-rose-600 flex items-center justify-center text-xs cursor-pointer"
                title="Close Red Carpet Viewfinder"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Latest Photo Snap Receipt Banner */}
          {redCarpetLastSnap && (
            <div className="mt-1.5 px-2 py-1 rounded-xl bg-[#241648]/85 border border-amber-300/50 flex items-center justify-between gap-1.5 text-[10px]">
              <span className="font-bold truncate">
                {redCarpetLastSnap.rarity.badgeEmoji}{' '}
                <span style={{ color: redCarpetLastSnap.rarity.colorHex }} className="font-black">
                  {redCarpetLastSnap.guestName}
                </span>{' '}
                ({redCarpetLastSnap.rarity.tier})
              </span>
              <span className="font-mono font-black text-emerald-300 shrink-0">
                +{redCarpetLastSnap.rarity.hypeReward}⚡ +{redCarpetLastSnap.rarity.xpReward}XP
              </span>
            </div>
          )}

          {/* Live List of Guests Currently Walking the Red Carpet Barrier */}
          <div className="mt-2 space-y-1.5 max-h-[168px] overflow-y-auto pr-0.5">
            {(() => {
              const barrierGuests = guestsRef.current.filter(
                (g) => g.state === 'QUEUEING' || g.state === 'ARRIVING_FROM_CAR'
              );
              if (barrierGuests.length === 0) {
                return (
                  <div className="py-3 px-2 text-center rounded-xl bg-[#1c1238]/70 border border-white/10 space-y-1.5">
                    <div className="text-[10px] text-purple-200">
                      All Red Carpet barrier guests have entered the club!
                    </div>
                    <button
                      type="button"
                      onClick={handleSpawnRedCarpetFashionWave}
                      className="px-3 py-1 rounded-xl bg-gradient-to-r from-cyan-400 to-fuchsia-400 text-slate-950 font-black text-[10px] uppercase cursor-pointer"
                    >
                      📸 Summon Red Carpet Fashion Wave
                    </button>
                  </div>
                );
              }

              return barrierGuests.map((bg) => {
                const profile = getGuestOutfitRarityProfile(bg);
                const snapped = Boolean(bg.redCarpetPhotoSnapped);
                return (
                  <div
                    key={bg.id}
                    className="px-2 py-1.5 rounded-xl bg-[#1d123a]/90 border border-white/15 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {/* Mini Outfit Swatch Avatar */}
                      <div
                        className="w-7 h-7 rounded-lg border border-white/40 flex items-center justify-center shrink-0 text-xs shadow-inner"
                        style={{ backgroundColor: bg.shirtColor }}
                      >
                        {profile.badgeEmoji}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1">
                          <span className="text-[11px] font-black text-white truncate">
                            {bg.name}
                          </span>
                          <span
                            className="px-1.5 py-0.2 rounded-full text-[8px] font-black uppercase shrink-0"
                            style={{
                              backgroundColor: `${profile.colorHex}28`,
                              color: profile.colorHex,
                              border: `1px solid ${profile.colorHex}80`,
                            }}
                          >
                            {profile.tier}
                          </span>
                        </div>
                        <div className="text-[9px] text-purple-200 truncate">
                          {profile.outfitName}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={snapped}
                      onClick={() =>
                        handleSnapRedCarpetGuestPhoto(
                          bg.id,
                          bg.name,
                          profile,
                          bg.gridX,
                          bg.gridY
                        )
                      }
                      className={`px-2 py-1 rounded-lg font-black text-[9.5px] uppercase shrink-0 flex flex-col items-center leading-tight cursor-pointer transition-transform active:scale-95 ${
                        snapped
                          ? 'bg-emerald-950/70 border border-emerald-400/40 text-emerald-300 cursor-default'
                          : 'bg-gradient-to-r from-amber-300 via-yellow-300 to-pink-400 text-slate-950 shadow-[0_0_10px_rgba(250,204,21,0.45)]'
                      }`}
                    >
                      <span>{snapped ? '✓ SNAPPED' : '📸 SNAP'}</span>
                      <span className="text-[8px] font-mono">
                        +{profile.hypeReward}⚡ +{profile.xpReward}XP
                      </span>
                    </button>
                  </div>
                );
              });
            })()}
          </div>

          <div className="mt-1.5 pt-1 border-t border-white/10 flex items-center justify-between text-[8.5px] text-purple-200">
            <span>Tip: Tap guests directly on the Red Carpet barrier!</span>
            <span className="font-mono text-amber-300">👑45⚡ 💎28⚡ ✨18⚡</span>
          </div>
        </div>
      )}

      {/* 1B. 60FPS SVG PARTICLE "HYPE BLAST" OVERLAY */}
      <HypeBlastOverlay blastEvent={hypeBlastEvent} />

      {/* 1C. 'PAPARAZZI' FLOATING CAMERA ICONS MINI-GAME OVERLAY (Triggers when a Celebrity reaches a VIP booth) */}
      {paparazziSession && (
        <div className="fixed inset-0 z-[55] pointer-events-none overflow-hidden">
          {/* Top-Center Paparazzi Alert & Progress Banner */}
          <div className="pointer-events-auto mx-auto mt-14 w-fit max-w-[92vw] px-3.5 py-1.5 rounded-2xl bg-gradient-to-r from-[#2e1065]/95 via-[#4c1d95]/95 to-[#831843]/95 border-2 border-amber-300 shadow-[0_0_24px_rgba(250,204,21,0.55)] flex items-center gap-2.5 text-white">
            <span className="text-lg animate-bounce">📸</span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                  PAPARAZZI VIP FLASH · {paparazziSession.remainingSec}s LEFT
                </span>
                <span className="px-1.5 py-0.2 rounded-full bg-amber-400 text-slate-950 font-black text-[9px]">
                  {paparazziSession.cameras.filter((c) => c.captured).length}/
                  {paparazziSession.cameras.length} SNAPPED
                </span>
              </div>
              <div className="text-[11px] font-bold text-purple-100 truncate">
                <span className="text-yellow-300 font-black">{paparazziSession.celebrityName}</span>{' '}
                reached a VIP Booth! Quickly tap the floating cameras for extra Hype &amp; XP!
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPaparazziSession(null)}
              className="w-6 h-6 rounded-lg bg-black/40 hover:bg-rose-600 flex items-center justify-center text-white text-xs cursor-pointer shrink-0"
              title="Dismiss Paparazzi Mini-Game"
            >
              ✕
            </button>
          </div>

          {/* Floating Interactive Camera Target Icons around the Club Floor */}
          {paparazziSession.cameras.map((cam) => (
            <div
              key={cam.id}
              style={{
                left: `${cam.xPct}%`,
                top: `${cam.yPct}%`,
                animationDelay: `${cam.delayMs}ms`,
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-auto"
            >
              {cam.captured ? (
                <div className="px-2.5 py-1 rounded-xl bg-[#2a1c54]/60 backdrop-blur-md border border-amber-200/60 text-amber-100 font-bold text-[10px] shadow-[0_2px_12px_rgba(250,204,21,0.35)] animate-ping">
                  ✨ SNAP! +{cam.hypeReward}⚡ +{cam.xpReward} XP
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => handleCapturePaparazziCamera(cam.id)}
                  className="group relative flex flex-col items-center cursor-pointer active:scale-90 transition-transform animate-bounce"
                >
                  {/* Glowing Viewfinder Halo */}
                  <span className="absolute -inset-2 rounded-full bg-gradient-to-r from-amber-300/30 via-pink-400/30 to-cyan-300/30 blur-sm animate-pulse" />
                  {/* Camera Button Circle */}
                  <div className="relative w-12 h-12 sm:w-13 sm:h-13 rounded-2xl bg-gradient-to-br from-amber-300/85 via-yellow-300/85 to-pink-400/85 p-0.5 shadow-[0_2px_14px_rgba(250,204,21,0.5)] border border-white/75">
                    <div className="w-full h-full rounded-[13px] bg-[#26174a]/75 backdrop-blur-md group-hover:bg-[#311e5e]/85 flex flex-col items-center justify-center">
                      <span className="text-lg sm:text-xl leading-none">📸</span>
                      <span className="text-[8px] font-extrabold uppercase text-amber-200 tracking-tight mt-0.5">
                        TAP!
                      </span>
                    </div>
                  </div>
                  {/* Subtle Frosted Reward Tag Pill */}
                  <span className="relative mt-1 px-2 py-0.5 rounded-full bg-[#2a1c54]/55 backdrop-blur-sm border border-amber-200/45 text-[9px] font-mono font-bold text-emerald-200 whitespace-nowrap shadow-sm">
                    +{cam.hypeReward}⚡ HYPE · +{cam.xpReward} XP
                  </span>
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* =====================================================================
          NIGHTCLUB CITY: NEON HUD ARCHITECTURE (EXACT SECTION 4 SPEC)
         ===================================================================== */}
      <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-1.5 sm:p-3 overflow-hidden">
        {/* -------------------------------------------------------------------
            SLEEK SINGLE-ROW NON-OVERLAPPING TOP HUD BAR
            - Single compact row that never wraps into two thick rows on phone/iPad landscape
            - Left: Level + Energy + DJ Avatar + Inline Economy Strip ($Cash, 💎Gems, 👥Crowd, 🍸Vibe%)
            - Center: BPM-Synced Now Playing Pill (YouTube / Spotify / Apple Music / Synth)
            - Right: Compact DJ FX + Party + Quests
           ------------------------------------------------------------------- */}
        <div className="w-full flex flex-col gap-1 pointer-events-none z-30">
          {/* TIER 1: SLEEK SINGLE-ROW TOP BAR */}
          <div className="pointer-events-auto w-full flex items-center justify-between gap-1 sm:gap-2 px-2 py-1 rounded-xl bg-[#110b20]/88 backdrop-blur-md border border-white/15 shadow-[0_4px_16px_rgba(0,0,0,0.6)] overflow-x-auto no-scrollbar">
            {/* LEFT CLUSTER: Level + Energy + DJ + Economy Strip */}
            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
              {/* Visible Level Badge + XP & Energy Progress Gauges */}
              <div className="flex items-center gap-1.5 pr-1.5 rounded-xl bg-[#160e2c]/95 border border-purple-400/35 shadow-[0_0_12px_rgba(168,85,247,0.25)] shrink-0">
                <div
                  className="relative px-2 h-8 rounded-lg bg-gradient-to-b from-[#c084fc] via-[#9333ea] to-[#581c87] border border-white/30 shadow-[0_0_10px_rgba(168,85,247,0.45)] flex flex-col items-center justify-center shrink-0"
                  title={`Level ${level} (${xp}/${xpToNextLevel} XP)`}
                >
                  <span className="text-[7px] font-black uppercase tracking-wider text-purple-100 leading-none">
                    LVL
                  </span>
                  <span className="text-xs font-black text-white leading-tight">{level}</span>
                </div>

                {/* XP & Energy Dual Stacked Gauges */}
                <div className="flex flex-col justify-center gap-1 py-0.5 min-w-[88px] sm:min-w-[106px]">
                  {/* XP Level Progress Gauge */}
                  <div
                    className="relative w-full h-3.5 rounded-full bg-[#090514] border border-cyan-400/40 overflow-hidden shadow-inner"
                    title={`XP Progress: ${xp} / ${xpToNextLevel}`}
                  >
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-sky-400 to-fuchsia-400 shadow-[0_0_10px_rgba(34,211,238,0.8)] transition-all duration-300"
                      style={{
                        width: `${Math.max(8, Math.min(100, Math.round((xp / Math.max(1, xpToNextLevel)) * 100)))}%`,
                      }}
                    />
                    <div className="absolute inset-0 px-1.5 flex items-center justify-between text-[8px] font-mono font-black text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                      <span className="text-cyan-200">XP</span>
                      <span>
                        {xp}/{xpToNextLevel}
                      </span>
                    </div>
                  </div>

                  {/* Energy Progress Gauge (Tap to Refill) */}
                  <button
                    onClick={() => {
                      soundEngine.playClick();
                      setEnergy(maxEnergy);
                    }}
                    title="Tap to Refill DJ Energy"
                    className="relative w-full h-3.5 rounded-full bg-[#090514] border border-amber-400/45 overflow-hidden cursor-pointer group"
                  >
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-500 via-yellow-400 to-lime-300 shadow-[0_0_10px_rgba(250,204,21,0.8)] transition-all duration-300"
                      style={{
                        width: `${Math.max(8, Math.min(100, Math.round((energy / Math.max(1, maxEnergy)) * 100)))}%`,
                      }}
                    />
                    <div className="absolute inset-0 px-1.5 flex items-center justify-between text-[8px] font-mono font-black text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                      <span className="flex items-center gap-0.5 text-yellow-200">
                        <Zap className="w-2.5 h-2.5 text-yellow-300 fill-yellow-300" />
                        EN
                      </span>
                      <span>
                        {energy}/{maxEnergy}
                      </span>
                    </div>
                  </button>
                </div>
              </div>

              {/* Compact DJ Avatar Button */}
              <button
                onClick={() => {
                  soundEngine.playClick();
                  setActiveDockTab((t) => {
                    const next = t === 'DRESSING' ? null : 'DRESSING';
                    if (next) {
                      setActiveTopLeftModal(null);
                      setIsQuestTrackerMinimized(true);
                    }
                    return next;
                  });
                }}
                title="Customize DJ Avatar"
                className="w-7 h-7 rounded-lg bg-[#241645] hover:bg-[#311e5e] border border-white/20 flex items-center justify-center shrink-0 cursor-pointer"
              >
                <svg viewBox="0 0 44 44" className="w-5 h-5">
                  <path d="M11,40 C11,30 33,30 33,40 Z" fill={currentAvatar.top} stroke="#111116" strokeWidth="2.5" />
                  <circle cx="22" cy="21" r="11" fill="#f3c69f" stroke="#111116" strokeWidth="2.5" />
                  <path d="M11,19 C11,8 33,8 33,19 Z" fill={currentAvatar.hair} stroke="#111116" strokeWidth="2.4" />
                  <circle cx="18" cy="22" r="1.9" fill="#111116" />
                  <circle cx="26" cy="22" r="1.9" fill="#111116" />
                </svg>
              </button>

              {/* Cash Pill */}
              <div className="px-2 h-7 rounded-lg bg-[#18102e] border border-white/10 flex items-center gap-1 shrink-0">
                <span className="text-[10px] font-black text-emerald-400">$</span>
                <span className="text-[10px] sm:text-xs font-black text-emerald-300 tabular-nums">
                  {cash.toLocaleString()}
                </span>
              </div>

              {/* Gems Pill */}
              <div className="pl-1.5 pr-1 h-7 rounded-lg bg-[#18102e] border border-white/10 flex items-center gap-1 shrink-0">
                <span className="text-[10px]">💎</span>
                <span className="text-[10px] sm:text-xs font-black text-fuchsia-300 tabular-nums">
                  {gems}
                </span>
                <button
                  onClick={() => {
                    setGems((g) => g + 5);
                    soundEngine.playCashRegister();
                  }}
                  title="Add +5 Gems"
                  className="w-4 h-4 rounded-full bg-fuchsia-500 hover:bg-fuchsia-400 text-white flex items-center justify-center cursor-pointer"
                >
                  <Plus className="w-2.5 h-2.5 stroke-[3]" />
                </button>
              </div>

              {/* Crowd Count Pill */}
              <button
                onClick={() => {
                  soundEngine.playClick();
                  setIsMoodPanelOpen((o) => {
                    const next = !o;
                    if (next) {
                      setIsGossipOverlayOpen(false);
                      setActiveTopLeftModal(null);
                      setIsQuestTrackerMinimized(true);
                      if (typeof window !== 'undefined' && window.innerWidth < 768) {
                        setActiveDockTab(null);
                      }
                    }
                    return next;
                  });
                }}
                title="Inside Crowd & Door Queue (Click to inspect moods)"
                className={`px-2 h-7 rounded-lg border flex items-center gap-1 shrink-0 cursor-pointer transition-colors ${
                  isMoodPanelOpen
                    ? 'bg-cyan-400 text-slate-950 border-white font-black'
                    : 'bg-[#18102e] border-white/10 hover:border-cyan-400 text-white'
                }`}
              >
                <Users className="w-3 h-3 text-cyan-300 shrink-0" />
                <span className="text-[10px] sm:text-xs font-black tabular-nums">
                  {guestsRef.current.filter((g) => g.state !== 'QUEUEING').length}/{clubMetrics.maxGuests}
                </span>
              </button>

              {/* Inline Vibe Thermometer Pill (Replaces the tall overlapping right-side thermometer tube) */}
              <button
                onClick={() => {
                  soundEngine.playUpgradeFanfare();
                  setHypeSurgeBonus((prev) => (prev >= 120 ? 45 : 140));
                  triggerHypeBlast(40, clubMetrics.totalHype + 40, clubMetrics.tipBonus);
                }}
                title="Club Vibe Meter (Tap to Surge Vibe!)"
                className="hidden sm:flex items-center gap-1.5 px-2 h-7 rounded-lg bg-[#18102e] hover:bg-[#231742] border border-fuchsia-400/40 shrink-0 cursor-pointer"
              >
                <span className="text-[10px]">🍸</span>
                <div className="w-10 h-2 rounded-full bg-[#090514] overflow-hidden border border-white/15">
                  <div
                    className="h-full bg-gradient-to-r from-purple-500 via-fuchsia-400 to-cyan-300 transition-all duration-300"
                    style={{ width: `${vibeThermometerPercent}%` }}
                  />
                </div>
                <span className="text-[10px] font-mono font-black text-fuchsia-300">
                  {vibeThermometerPercent}%
                </span>
              </button>
            </div>

            {/* CENTER CLUSTER: COMPACT BPM-SYNCED "NOW PLAYING" TURNTABLE PILL */}
            <div
              className={`relative overflow-hidden flex items-center gap-1.5 px-2 h-7 sm:h-8 rounded-lg border min-w-[175px] max-w-[235px] sm:max-w-[320px] flex-1 transition-all duration-150 ${
                trackFadePhase === 'FADING_OUT'
                  ? 'bg-[#120b24]/95 border-fuchsia-400/80 shadow-[0_0_16px_rgba(232,121,249,0.5)] scale-[0.985]'
                  : trackFadePhase === 'FADING_IN'
                  ? 'bg-[#1d1238]/98 border-cyan-300 shadow-[0_0_18px_rgba(34,211,238,0.65)] scale-[1.01]'
                  : isBpmDownbeat
                  ? displayedTrack.streamingSource === 'YOUTUBE'
                    ? 'bg-[#21102e]/95 border-[#FF0000] shadow-[0_0_14px_rgba(255,0,0,0.55)]'
                    : displayedTrack.streamingSource === 'SPOTIFY'
                    ? 'bg-[#122628]/95 border-[#1DB954] shadow-[0_0_14px_rgba(29,185,84,0.55)]'
                    : displayedTrack.streamingSource === 'APPLE'
                    ? 'bg-[#261028]/95 border-[#FA243C] shadow-[0_0_14px_rgba(250,36,60,0.55)]'
                    : 'bg-[#1e133a]/95 border-cyan-300 shadow-[0_0_14px_rgba(34,211,238,0.55)]'
                  : 'bg-[#18102e]/90 border-white/15'
              }`}
            >
              {/* Bottom BPM Beat Pulse Line */}
              <div
                className={`pointer-events-none absolute bottom-0 left-0 right-0 h-[1.5px] transition-all duration-100 ${
                  !isPlayingMusicActive
                    ? 'opacity-0'
                    : isBpmDownbeat
                    ? 'opacity-100 bg-gradient-to-r from-cyan-300 via-fuchsia-400 to-amber-300'
                    : 'opacity-30 bg-purple-500/50'
                }`}
              />

              {/* Track Info (Click opens Beat & Streaming Studio) */}
              <div
                onClick={() => {
                  soundEngine.unlockAudio();
                  soundEngine.playClick();
                  setBeatStudioModalTab('MUSIC');
                }}
                title="Open Beat Studio & Streaming Hub (YouTube, Spotify, Apple Music)"
                className={`relative z-10 flex items-center gap-1.5 min-w-0 flex-1 cursor-pointer transition-all duration-200 ${
                  trackFadePhase === 'FADING_OUT' ? 'opacity-0 -translate-y-0.5' : 'opacity-100 translate-y-0'
                }`}
              >
                {displayedTrack.thumbnailUrl ? (
                  <img
                    src={displayedTrack.thumbnailUrl}
                    alt={displayedTrack.title}
                    className="w-5 h-5 rounded object-cover border border-white/20 shrink-0"
                  />
                ) : (
                  <div
                    className={`w-5 h-5 rounded-full bg-gradient-to-br from-fuchsia-500 to-cyan-400 flex items-center justify-center shrink-0 text-[9px] font-black text-white ${
                      isPlayingMusicActive ? 'animate-spin' : ''
                    }`}
                  >
                    ♫
                  </div>
                )}

                {displayedTrack.streamingSource === 'YOUTUBE' ? (
                  <span className="px-1 rounded bg-[#FF0000] text-white text-[7px] font-black uppercase shrink-0">
                    YT
                  </span>
                ) : displayedTrack.streamingSource === 'SPOTIFY' ? (
                  <span className="px-1 rounded bg-[#1DB954] text-slate-950 text-[7px] font-black uppercase shrink-0">
                    SPOTIFY
                  </span>
                ) : displayedTrack.streamingSource === 'APPLE' ? (
                  <span className="px-1 rounded bg-[#FA243C] text-white text-[7px] font-black uppercase shrink-0">
                    APPLE
                  </span>
                ) : displayedTrack.customAudioUrl ? (
                  <span className="px-1 rounded bg-pink-500 text-white text-[7px] font-black uppercase shrink-0">
                    MP3
                  </span>
                ) : (
                  <span className="px-1 rounded bg-purple-600 text-white text-[7px] font-black uppercase shrink-0">
                    SYNTH
                  </span>
                )}

                <span className="text-[10px] font-black text-white truncate max-w-[96px] sm:max-w-[130px]">
                  {displayedTrack.streamingSource === 'YOUTUBE'
                    ? formatCompactStreamTitle(displayedTrack.title, 14)
                    : formatCompactStreamTitle(displayedTrack.title, 20)}
                </span>
                <span className="hidden md:inline text-[9px] font-mono font-bold text-cyan-300 shrink-0">
                  {selectedBpm} BPM
                </span>
              </div>

              {/* Compact Transport Controls */}
              <div className="relative z-10 flex items-center gap-0.5 shrink-0">
                <button
                  onClick={handleTogglePauseMusic}
                  title={isMusicPaused ? 'Resume Playback' : 'Pause Playback'}
                  className="w-5 h-5 rounded bg-[#251842] hover:bg-[#36225e] text-cyan-300 flex items-center justify-center cursor-pointer"
                >
                  {isMusicPaused ? <Play className="w-2.5 h-2.5" /> : <Pause className="w-2.5 h-2.5" />}
                </button>
                <button
                  onClick={handleNextClubTrack}
                  title="Next Track"
                  className="px-1 h-5 rounded bg-purple-700 hover:bg-purple-600 text-[8px] font-black text-white flex items-center justify-center cursor-pointer"
                >
                  ⏭
                </button>
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    setBeatStudioModalTab('MUSIC');
                  }}
                  title="Open Streaming Hub"
                  className="px-1.5 h-5 rounded bg-cyan-400 hover:bg-cyan-300 text-[8px] font-black text-slate-950 flex items-center justify-center cursor-pointer"
                >
                  HUB
                </button>
              </div>
            </div>

            {/* RIGHT CLUSTER: COMPACT DJ FX + PARTY + QUESTS */}
            <div className="flex items-center gap-1 shrink-0">
              {/* Compact DJ FX Buttons */}
              {(
                [
                  { id: 'BEAT', label: 'BEAT', icon: '🎛️' },
                  { id: 'BASS', label: 'BASS', icon: '◎' },
                  { id: 'DEDICATE', label: 'LOVE', icon: '♥' },
                ] as const
              ).map((btn) => {
                const isActive =
                  (btn.id === 'BEAT' && beatStudioModalTab === 'BEAT_MAKER') ||
                  activeTopLeftModal === btn.id;
                return (
                  <button
                    key={btn.id}
                    onClick={() => {
                      soundEngine.playClick();
                      if (btn.id === 'BEAT') {
                        setActiveTopLeftModal(null);
                        setBeatStudioModalTab((t) => (t === 'BEAT_MAKER' ? null : 'BEAT_MAKER'));
                      } else {
                        setBeatStudioModalTab(null);
                        setIsQuestTrackerMinimized(true);
                        setActiveTopLeftModal((m) => (m === btn.id ? null : btn.id));
                      }
                    }}
                    title={btn.label}
                    className={`w-7 h-7 rounded-lg border flex items-center justify-center text-xs cursor-pointer transition-colors ${
                      isActive
                        ? 'bg-purple-600 border-cyan-300 text-white'
                        : 'bg-[#1c1236] hover:bg-[#28194d] border-white/15 text-purple-100'
                    }`}
                  >
                    {btn.icon}
                  </button>
                );
              })}

              {/* One-Click Bass Drop Ripple Button */}
              <button
                onClick={handleTriggerBassDrop}
                title="Trigger Bass Drop & Dance Floor Ripple Shockwave"
                className="px-2 h-7 rounded-lg bg-gradient-to-r from-cyan-400 via-sky-400 to-fuchsia-500 hover:brightness-110 border border-white/25 text-slate-950 font-black text-[9px] sm:text-[10px] uppercase flex items-center gap-1 cursor-pointer shrink-0 shadow-[0_0_10px_rgba(34,211,238,0.45)]"
              >
                <span>🔊</span>
                <span>DROP</span>
              </button>

              {/* Throw Party Button */}
              <button
                onClick={handleThrowParty}
                className="px-2 h-7 rounded-lg bg-gradient-to-r from-[#ec4899] to-[#a855f7] hover:brightness-110 border border-white/20 text-white font-black text-[9px] sm:text-[10px] uppercase flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Sparkles className="w-3 h-3 text-yellow-300 fill-yellow-300 shrink-0" />
                <span>PARTY</span>
              </button>

              {/* 'Paparazzi Red Carpet' Interactive Event Button */}
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setIsRedCarpetPaparazziOpen((open) => !open);
                }}
                title="Paparazzi Red Carpet Event — Snap photos of guests walking the barrier for Outfit-Rarity Hype & XP!"
                className={`px-2 h-7 rounded-lg border flex items-center gap-1 cursor-pointer shrink-0 transition-all ${
                  isRedCarpetPaparazziOpen
                    ? 'bg-gradient-to-r from-amber-300 to-pink-400 text-slate-950 border-white font-black shadow-[0_0_12px_rgba(250,204,21,0.55)]'
                    : 'bg-[#18102e] text-amber-200 border-amber-400/60 hover:border-cyan-300 font-black'
                }`}
              >
                <span className="text-[10px]">📸</span>
                <span className="text-[9px] sm:text-[10px] uppercase">CARPET</span>
              </button>

              {/* Build Disco Upgrade Button (Shows Stage Progress or Claimable Bonus!) */}
              <button
                onClick={() => {
                  soundEngine.playClick();
                  if (isDiscoStageReadyToClaim) {
                    handleClaimDiscoStageBonus();
                  } else {
                    setActiveDockTab((tab) => (tab === 'DECORATE' ? null : 'DECORATE'));
                  }
                }}
                title={
                  isDiscoStageReadyToClaim
                    ? `Claim ${activeDiscoStage.title} Bonus (+$${activeDiscoStage.rewardCash})`
                    : `${activeDiscoStage.title}: ${activeDiscoStage.hint}`
                }
                className={`px-2 h-7 rounded-lg border flex items-center gap-1 cursor-pointer shrink-0 transition-all ${
                  isDiscoStageReadyToClaim
                    ? 'bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 border-white font-black animate-pulse'
                    : activeDockTab === 'DECORATE'
                    ? 'bg-cyan-400 text-slate-950 border-white font-black'
                    : 'bg-[#18102e] text-emerald-300 border-emerald-400/60 hover:border-cyan-300 font-black'
                }`}
              >
                <span className="text-[10px]">{isDiscoStageReadyToClaim ? '🎁' : '🔨'}</span>
                <span className="text-[9px] sm:text-[10px] uppercase">
                  {isDiscoStageReadyToClaim
                    ? `STAGE +$${activeDiscoStage.rewardCash}`
                    : `BUILD ${discoStageProgressPct}%`}
                </span>
              </button>

              {/* Quests Toggle Button */}
              <button
                onClick={() => {
                  soundEngine.playClick();
                  setIsQuestTrackerMinimized((min) => {
                    const nextMin = !min;
                    if (!nextMin) {
                      setActiveTopLeftModal(null);
                      if (typeof window !== 'undefined' && window.innerWidth < 768) {
                        setIsMoodPanelOpen(false);
                        setIsGossipOverlayOpen(false);
                        setActiveDockTab(null);
                      }
                    }
                    return nextMin;
                  });
                }}
                className={`px-2 h-7 rounded-lg border flex items-center gap-1 cursor-pointer shrink-0 transition-all ${
                  !isQuestTrackerMinimized
                    ? 'bg-amber-400 text-slate-950 border-white font-black'
                    : 'bg-[#18102e] text-amber-300 border-amber-400/60 hover:border-cyan-300 font-black'
                }`}
              >
                <span className="text-[10px]">🏆</span>
                <span className="text-[9px] sm:text-[10px] uppercase">
                  {unclaimedQuestCount > 0 ? `${unclaimedQuestCount} READY` : 'QUESTS'}
                </span>
              </button>

              {/* Fullscreen Toggle Button in Top HUD Bar */}
              <button
                type="button"
                onClick={() => void handleToggleFullscreen()}
                title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen Mode'}
                className={`px-2 h-7 rounded-lg border flex items-center gap-1 cursor-pointer shrink-0 transition-all ${
                  isFullscreen
                    ? 'bg-cyan-400 text-slate-950 border-white font-black'
                    : 'bg-[#18102e] text-cyan-300 border-cyan-400/55 hover:border-white font-black'
                }`}
              >
                {isFullscreen ? (
                  <Minimize2 className="w-3 h-3 stroke-[2.6]" />
                ) : (
                  <Maximize2 className="w-3 h-3 stroke-[2.6]" />
                )}
                <span className="hidden sm:inline text-[9px] uppercase">
                  {isFullscreen ? 'EXIT' : 'FULL'}
                </span>
              </button>
            </div>
          </div>

          {/* TIER 2: NON-OVERLAPPING SUB-BAR / DROPDOWN SLOT (Only ONE panel opens at a time below Tier 1) */}
          {(activeTopLeftModal || !isQuestTrackerMinimized) && (
            <div className="w-full flex items-start justify-between gap-2 pointer-events-none">
              {/* Left Dropdown Slot: DJ Action Panel (BASS / DEDICATE / GENRE) */}
              {activeTopLeftModal && (
                <div className="pointer-events-auto w-[290px] sm:w-[340px] p-3 rounded-2xl bg-[#160f2b]/98 border-[2.5px] border-purple-400 shadow-2xl text-white space-y-2">
                  <div className="flex items-center justify-between border-b border-purple-500/30 pb-1.5">
                    <span className="text-xs font-black uppercase tracking-wider text-cyan-300">
                      {activeTopLeftModal === 'GENRE' && 'Switch Music Genre & Mood (⚡1)'}
                      {activeTopLeftModal === 'BASS' && 'Bass Cannon & Tempo Boost (⚡2)'}
                      {activeTopLeftModal === 'DEDICATE' && 'Dedicate Song to Crowd (⚡2)'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setActiveTopLeftModal(null);
                      }}
                      className="px-2 py-1 min-h-[28px] rounded-lg bg-rose-600/90 hover:bg-rose-500 flex items-center gap-1 text-white font-black text-[10px] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>CLOSE</span>
                    </button>
                  </div>

                  {activeTopLeftModal === 'BASS' && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-purple-200">Dance Groove Tempo:</span>
                        <div className="flex items-center gap-1">
                          {[110, 118, 124, 132].map((bpm) => (
                            <button
                              key={bpm}
                              onClick={() => {
                                setSelectedBpm(bpm);
                                soundEngine.setBpm(bpm);
                                soundEngine.playClick();
                              }}
                              className={`px-2 py-0.5 rounded text-[11px] font-mono font-black cursor-pointer ${
                                selectedBpm === bpm
                                  ? 'bg-cyan-400 text-slate-950'
                                  : 'bg-purple-900 text-purple-200'
                              }`}
                            >
                              {bpm}
                            </button>
                          ))}
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          handleTriggerBassDrop();
                          setActiveTopLeftModal(null);
                        }}
                        className="w-full py-2 rounded-xl bg-gradient-to-r from-fuchsia-500 to-cyan-400 text-slate-950 font-black text-xs cursor-pointer"
                      >
                        Drop Sub-Bass Shockwave (+$320 Tips)
                      </button>
                    </div>
                  )}

                  {activeTopLeftModal === 'DEDICATE' && (
                    <div className="space-y-2">
                      <p className="text-[11px] text-purple-200">
                        Dedicate the next track to Mia H. &amp; VIP dancers on the floor for an instant crowd love surge!
                      </p>
                      <button
                        onClick={() => {
                          setEnergy((e) => (e >= 2 ? e - 2 : maxEnergy));
                          setCash((c) => c + 280);
                          addXp(65);
                          advanceQuestProgress('DJ_HYPE_DROP', 1);
                          advanceQuestProgress('CLUB_REVENUE', 280);
                          soundEngine.playUpgradeFanfare();
                          floatingTextsRef.current.push({
                            id: `ded_${performance.now()}`,
                            text: 'SONG DEDICATED TO MIA H.! +$280 ❤️',
                            floor: activeFloor,
                            gridX: 4.3,
                            gridY: 4.8,
                            color: '#f472b6',
                            age: 0,
                          });
                          setActiveTopLeftModal(null);
                        }}
                        className="w-full py-2 rounded-xl bg-gradient-to-r from-pink-500 to-amber-400 text-slate-950 font-black text-xs cursor-pointer"
                      >
                        Send Dedication Shoutout (+$280 &amp; +65 XP)
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Right Dropdown Slot: Sleek Live Club Missions Tracker */}
              {!isQuestTrackerMinimized && !activeTopLeftModal && (
                <div className="pointer-events-auto ml-auto w-[265px] sm:w-[285px] rounded-2xl bg-[#130d24]/96 backdrop-blur-md border-2 border-amber-400/50 shadow-[0_6px_20px_rgba(0,0,0,0.75)] p-2 text-white space-y-1.5">
                  <div className="flex items-center justify-between gap-1 border-b border-purple-500/30 pb-1">
                    <button
                      onClick={() => {
                        soundEngine.playClick();
                        setActiveDockTab((t) => (t === 'TROPHIES' ? null : 'TROPHIES'));
                      }}
                      className="flex items-center gap-1.5 text-left cursor-pointer"
                    >
                      <span className="text-xs">🏆</span>
                      <span className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                        CLUB MISSIONS
                      </span>
                      <span className="px-1.5 py-0.2 rounded-full bg-gradient-to-r from-orange-500 to-amber-400 text-slate-950 font-black text-[9px]">
                        🔥 {questStreakMultiplier}x
                      </span>
                    </button>

                    <div className="flex items-center gap-1">
                      {unclaimedQuestCount > 1 && (
                        <button
                          onClick={handleClaimAllQuests}
                          className="px-1.5 py-0.5 rounded-md bg-gradient-to-r from-emerald-400 to-amber-300 text-slate-950 font-black text-[8.5px] uppercase cursor-pointer shadow"
                        >
                          ✨ CLAIM ALL ({unclaimedQuestCount})
                        </button>
                      )}
                      {jackpotProgress >= 3 ? (
                        <button
                          onClick={handleClaimJackpotChest}
                          className="px-2 py-0.5 rounded-lg bg-gradient-to-r from-amber-300 via-yellow-400 to-pink-400 text-slate-950 font-black text-[9px] uppercase animate-pulse cursor-pointer border border-[#111116]"
                        >
                          🎁 JACKPOT!
                        </button>
                      ) : (
                        <button
                          onClick={() => {
                            soundEngine.playClick();
                            setActiveDockTab('TROPHIES');
                          }}
                          className="px-1.5 py-0.5 rounded bg-purple-950 border border-amber-400/40 text-[8.5px] font-mono font-bold text-amber-200 cursor-pointer"
                          title="Complete 3 quests to open the VIP Jackpot Chest"
                        >
                          🎁 {jackpotProgress}/3
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setIsQuestTrackerMinimized(true);
                        }}
                        title="Minimize Mission Tracker"
                        className="w-5 h-5 rounded-md bg-purple-900/80 hover:bg-rose-500 flex items-center justify-center text-white cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    {pinnedQuests.slice(0, 3).map((q) => {
                      const isReady = q.currentValue >= q.targetValue;
                      const pct = Math.min(
                        100,
                        Math.round((q.currentValue / Math.max(1, q.targetValue)) * 100)
                      );
                      const boostedCash = Math.round(q.rewardCash * questStreakMultiplier);
                      return (
                        <div
                          key={q.id}
                          className={`p-1.5 rounded-xl border transition-all ${
                            isReady
                              ? 'bg-gradient-to-r from-amber-500/25 via-emerald-500/20 to-purple-900/50 border-amber-300'
                              : 'bg-[#1b1233]/90 border-purple-500/30'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <div className="flex items-center gap-1 min-w-0">
                              <span className="text-xs shrink-0">{q.badgeEmoji}</span>
                              <span className="text-[10.5px] font-black text-white truncate">
                                {q.title}
                              </span>
                            </div>
                            <span className="text-[9px] font-mono font-bold text-cyan-300 shrink-0">
                              {q.track === 'CLUB_REVENUE'
                                ? `$${q.currentValue}/$${q.targetValue}`
                                : `${q.currentValue}/${q.targetValue}`}
                            </span>
                          </div>

                          <div className="w-full h-1.5 rounded-full bg-[#090514] overflow-hidden my-1">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                isReady
                                  ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-emerald-400'
                                  : 'bg-gradient-to-r from-fuchsia-500 to-cyan-400'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>

                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[9px] font-mono font-bold text-emerald-300">
                              +${boostedCash} · +{q.rewardGems}💎
                            </span>
                            {isReady ? (
                              <button
                                onClick={() => handleClaimQuest(q.id)}
                                className="px-2 py-0.5 rounded-md bg-gradient-to-r from-amber-400 to-emerald-400 text-slate-950 font-black text-[9px] uppercase cursor-pointer border border-[#111116] shadow"
                              >
                                🎁 CLAIM
                              </button>
                            ) : (
                              <button
                                onClick={() => handleQuestQuickAction(q)}
                                className="px-2 py-0.5 rounded-md bg-cyan-400/20 hover:bg-cyan-400/35 border border-cyan-400/60 text-cyan-200 font-black text-[9px] uppercase cursor-pointer"
                              >
                                {q.actionLabel}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STREAMING OR VIP BOTTLE TOAST NOTIFICATION BANNER */}
          {(streamState.toastMessage || vipBottleToast) && (
            <div className="pointer-events-auto mx-auto px-3 py-1 rounded-full bg-[#18102e]/95 border border-amber-300/80 shadow-md text-[10px] font-black text-amber-200 flex items-center gap-1.5">
              <span>{vipBottleToast ? '🍾' : '🎧'}</span>
              <span className="truncate max-w-[340px] sm:max-w-[520px]">{vipBottleToast || streamState.toastMessage}</span>
            </div>
          )}
        </div>

        {/* -------------------------------------------------------------------
            MIDDLE ZONE: COMPACT LEFT MOOD/GOSSIP PILLS + COMPACT RIGHT CAMERA/VIBE UTILITY PILL
           ------------------------------------------------------------------- */}
        <div className="flex-1 flex items-center justify-between relative my-1 min-h-0">
          {/* ==================== LEFT-SIDE SPRITE MOOD INSPECTOR & CLUB GOSSIP FEED OVERLAY ==================== */}
          <div
            className={`pointer-events-auto self-start mt-1 flex flex-col gap-1.5 z-40 ${
              activeDockTab || activeTopLeftModal ? 'hidden sm:flex' : 'flex'
            }`}
          >
            {!isMoodPanelOpen ? (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setIsMoodPanelOpen(true);
                  setIsGossipOverlayOpen(false);
                  setActiveTopLeftModal(null);
                  setIsQuestTrackerMinimized(true);
                  if (typeof window !== 'undefined' && window.innerWidth < 768) {
                    setActiveDockTab(null);
                  }
                }}
                title="Inspect Crowd & Staff Moods"
                className="px-2.5 py-1 rounded-full bg-[#110b20]/88 backdrop-blur-md border border-white/15 shadow-md text-left flex items-center gap-1.5 cursor-pointer hover:border-cyan-400 transition-all w-fit"
              >
                <span className="text-xs">{selectedSpriteMood?.moodEmoji || '🔥'}</span>
                <span className="text-[10px] font-black uppercase tracking-wider text-cyan-200">
                  Moods ({spriteMoodList.length})
                </span>
              </button>
            ) : (
              <div
                onPointerDown={(e) => e.stopPropagation()}
                className="w-[255px] sm:w-[280px] max-h-[54vh] sm:max-h-[60vh] overflow-y-auto rounded-2xl bg-[#130d24]/98 backdrop-blur-md border-[2.5px] border-[#111116] ring-1 ring-cyan-400/40 shadow-[0_8px_24px_rgba(0,0,0,0.85)] p-2.5 text-white flex flex-col gap-2"
              >
                {/* Sticky Mood Panel Header with Guaranteed-Clickable CLOSE Button */}
                <div className="sticky top-0 z-20 bg-[#130d24] flex items-center justify-between border-b border-purple-500/30 pb-1.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-xs">💬</span>
                    <div className="min-w-0">
                      <div className="text-[8px] font-mono uppercase tracking-widest text-cyan-300 leading-none">
                        TAP ANY SPRITE ON FLOOR
                      </div>
                      <div className="text-xs font-black text-white leading-tight mt-0.5 truncate">
                        SPRITE &amp; CROWD MOODS
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      soundEngine.playClick();
                      setIsMoodPanelOpen(false);
                    }}
                    title="Close Mood Panel"
                    className="px-2.5 py-1 min-h-[30px] rounded-lg bg-rose-600 hover:bg-rose-500 border border-[#111116] flex items-center justify-center gap-1 text-white font-black text-[10px] uppercase cursor-pointer shrink-0 shadow"
                  >
                    <X className="w-3.5 h-3.5 stroke-[2.8]" />
                    <span>CLOSE</span>
                  </button>
                </div>

                {/* Inline VIP Bottle Confirmation Badge inside Mood Panel */}
                {vipBottleToast && (
                  <div className="px-2 py-1 rounded-lg bg-amber-400/20 border border-amber-300 text-[10px] font-black text-amber-200 leading-snug">
                    {vipBottleToast}
                  </div>
                )}

                {/* Selected Sprite Live Mood Card */}
                {selectedSpriteMood ? (
                  <div className="p-2 rounded-xl bg-[#1b1233] border border-purple-500/30 space-y-1.5">
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className="w-6 h-6 rounded-full flex items-center justify-center text-xs shrink-0"
                          style={{ backgroundColor: selectedSpriteMood.shirtColor }}
                        >
                          {selectedSpriteMood.moodEmoji}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-black text-white truncate">
                            {selectedSpriteMood.name}
                          </div>
                          <div className="text-[9px] font-mono text-purple-300 uppercase">
                            {selectedSpriteMood.role.replace('_', ' ')} · Fav:{' '}
                            <span className="text-cyan-300">{selectedSpriteMood.favoriteGenre}</span>
                          </div>
                        </div>
                      </div>
                      <span
                        className="px-1.5 py-0.5 rounded-md text-[9px] font-black uppercase shrink-0 text-slate-950"
                        style={{ backgroundColor: selectedSpriteMood.moodColor }}
                      >
                        {selectedSpriteMood.moodLabel}
                      </span>
                    </div>

                    {/* Mood Score Meter */}
                    <div className="w-full h-2 rounded-full bg-[#090514] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${selectedSpriteMood.moodScore}%`,
                          backgroundColor: selectedSpriteMood.moodColor,
                        }}
                      />
                    </div>

                    <div className="text-[10px] font-bold text-cyan-200 leading-snug">
                      {selectedSpriteMood.activity}
                    </div>
                    <div className="text-[10px] italic text-purple-200 bg-[#120b24] px-2 py-1 rounded-lg">
                      &ldquo;{selectedSpriteMood.thought}&rdquo;
                    </div>

                    <div className="flex flex-col gap-1.5 pt-0.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          soundEngine.playCashRegister();
                          setCash((c) => c + 120);
                          addXp(25);
                          advanceQuestProgress('MOOD_BOOST', 1);
                          advanceQuestProgress('CLUB_REVENUE', 120);
                          const g = guestsRef.current.find((x) => x.id === selectedSpriteMood.id);
                          if (g) {
                            g.hype = 100;
                            g.chatText = 'VIP Drink on the house?! Best club ever!! 🔥';
                            g.chatTimer = 6.5;
                          }
                          setSelectedSpriteMood((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  moodLabel: 'ECSTATIC',
                                  moodEmoji: '🔥',
                                  moodColor: '#4ade80',
                                  moodScore: 100,
                                  thought: 'VIP Drink on the house?! Best club ever!! 🔥',
                                }
                              : null
                          );
                          showVipBottleConfirmationToast(
                            `⚡ Boosted ${selectedSpriteMood.name} to ECSTATIC! +$120 VIP Tip!`
                          );
                          floatingTextsRef.current.push({
                            id: `mood_boost_${performance.now()}`,
                            text: `🔥 ${selectedSpriteMood.name.toUpperCase()} MOOD ECSTATIC! +$120 TIP`,
                            floor: activeFloor,
                            gridX: g ? g.gridX : 4,
                            gridY: g ? g.gridY : 4,
                            color: '#4ade80',
                            age: 0,
                          });
                        }}
                        className="w-full py-1.5 px-2 min-h-[32px] rounded-lg bg-gradient-to-r from-emerald-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 text-slate-950 font-black text-[10px] uppercase tracking-wider cursor-pointer shadow active:scale-[0.99]"
                      >
                        ⚡ Boost Mood (+$120 VIP Tip)
                      </button>

                      {/* Guaranteed VIP Bottle Service Button in Mood Card */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          const servedBoothUid = triggerGuaranteedVipBottleService({
                            customTray: selectedBottleTray,
                            actorName: selectedSpriteMood.name,
                            preferredBoothUid: selectedSpriteMood.boothUid,
                            targetGuestId: selectedSpriteMood.id,
                          });
                          setSelectedSpriteMood((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  role: 'VIP_GUEST',
                                  moodLabel: 'ECSTATIC',
                                  moodEmoji: '🍾',
                                  moodColor: '#facc15',
                                  moodScore: 100,
                                  activity: `VIP Bottle Service (${selectedBottleTray.name} · ${selectedBottleTray.spendingMultiplier}x Spend)`,
                                  thought: `Popping ${selectedBottleTray.name} with sparklers in VIP! 🍾✨`,
                                  boothUid: servedBoothUid || prev.boothUid,
                                }
                              : null
                          );
                        }}
                        className="w-full py-1.5 px-2 min-h-[32px] rounded-lg bg-gradient-to-r from-amber-400 via-yellow-300 to-pink-400 hover:from-amber-300 hover:to-pink-300 text-slate-950 font-black text-[10px] uppercase tracking-wider cursor-pointer shadow active:scale-[0.99]"
                      >
                        🍾 Serve VIP Bottle Tray (+${selectedBottleTray.price} · +
                        {selectedBottleTray.hypeBoost}⚡)
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-2 rounded-xl bg-[#1b1233] text-[11px] text-purple-200">
                    Tap any dancer, VIP guest, queued customer, pedestrian, DJ, or bartender to inspect their mood!
                  </div>
                )}

                {/* Live Scrollable List of Sprites & Their Moods */}
                <div className="max-h-32 overflow-y-auto space-y-1 pr-0.5">
                  {spriteMoodList.slice(0, 14).map((sp) => {
                    const isSel = selectedSpriteMood?.id === sp.id;
                    return (
                      <button
                        type="button"
                        key={sp.id}
                        onClick={() => {
                          setSelectedSpriteMood(sp);
                          soundEngine.playClick();
                        }}
                        className={`w-full px-2 py-1.5 rounded-lg text-left flex items-center justify-between gap-1.5 cursor-pointer transition-colors ${
                          isSel
                            ? 'bg-purple-700/70 border border-cyan-300'
                            : 'bg-[#18102c] hover:bg-[#231740]'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-xs shrink-0">{sp.moodEmoji}</span>
                          <span className="text-[10px] font-black text-white truncate">
                            {sp.name}
                          </span>
                        </div>
                        <span
                          className="text-[9px] font-black uppercase shrink-0"
                          style={{ color: sp.moodColor }}
                        >
                          {sp.moodLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ==================== CLUB GOSSIP FEED TICKER & OVERLAY ==================== */}
            {!isGossipOverlayOpen ? (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setIsGossipOverlayOpen(true);
                  setUnreadGossipCount(0);
                  setIsMoodPanelOpen(false);
                  setActiveTopLeftModal(null);
                  setIsQuestTrackerMinimized(true);
                  if (typeof window !== 'undefined' && window.innerWidth < 768) {
                    setActiveDockTab(null);
                  }
                }}
                title="Open Club Gossip Feed"
                className="relative px-2.5 py-1 rounded-full bg-[#110b20]/88 backdrop-blur-md border border-white/15 shadow-md text-left flex items-center gap-1.5 cursor-pointer hover:border-pink-400 transition-all w-fit"
              >
                <span className="text-xs">📱</span>
                <span className="text-[10px] font-black uppercase tracking-wider text-pink-200">
                  Gossip
                </span>
                <span className="px-1 rounded bg-pink-500/25 text-[8px] font-mono font-black text-amber-300">
                  {gossipHypeMultiplier.toFixed(1)}x
                </span>
                {unreadGossipCount > 0 && (
                  <span className="px-1 rounded-full bg-gradient-to-r from-pink-500 to-amber-400 text-[8px] font-black text-slate-950">
                    +{unreadGossipCount}
                  </span>
                )}
              </button>
            ) : (
              <div
                onPointerDown={(e) => e.stopPropagation()}
                className="w-[265px] sm:w-[325px] max-h-[54vh] sm:max-h-[60vh] rounded-2xl bg-[#130d24]/98 backdrop-blur-md border-[2.5px] border-[#111116] ring-2 ring-pink-500/45 shadow-[0_8px_24px_rgba(0,0,0,0.85)] p-2.5 text-white flex flex-col gap-2"
              >
                {/* Gossip Overlay Header */}
                <div className="flex items-center justify-between border-b border-purple-500/30 pb-1.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-sm">📱</span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <span className="text-[8px] font-mono uppercase tracking-widest text-pink-300 leading-none">
                          LIVE GUEST THOUGHT FEED
                        </span>
                        <span
                          className={`px-1.5 py-0.2 rounded-full text-[8px] font-black uppercase ${
                            gossipHypeMultiplier >= 2.8
                              ? 'bg-gradient-to-r from-amber-400 to-pink-500 text-slate-950 animate-pulse'
                              : 'bg-purple-900 text-cyan-300 border border-cyan-400/40'
                          }`}
                        >
                          {gossipHypeMultiplier >= 2.8
                            ? `🔥 VIRAL FRENZY ${gossipHypeMultiplier.toFixed(1)}x`
                            : gossipHypeMultiplier >= 1.8
                            ? `⚡ HOT TEA ${gossipHypeMultiplier.toFixed(1)}x`
                            : `💬 CHILL BUZZ ${gossipHypeMultiplier.toFixed(1)}x`}
                        </span>
                      </div>
                      <div className="text-xs font-black text-white leading-tight mt-0.5">
                        CLUB GOSSIP &amp; OVERHEARD TEA
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      soundEngine.playClick();
                      setIsGossipOverlayOpen(false);
                    }}
                    title="Close Club Gossip Overlay"
                    className="px-2.5 py-1 min-h-[30px] rounded-lg bg-rose-600 hover:bg-rose-500 border border-[#111116] flex items-center justify-center gap-1 text-white font-black text-[10px] uppercase cursor-pointer shrink-0 shadow"
                  >
                    <X className="w-3.5 h-3.5 stroke-[2.8]" />
                    <span>CLOSE</span>
                  </button>
                </div>

                {/* Crowd Hype -> Gossip Velocity Meter */}
                <div className="p-2 rounded-xl bg-[#1b1233] border border-pink-500/30 space-y-1">
                  <div className="flex items-center justify-between text-[9px] font-mono">
                    <span className="text-purple-200 font-bold">
                      CROWD HYPE ({clubMetrics.totalHype}⚡ · {vibeThermometerPercent}% VIBE)
                    </span>
                    <span className="text-amber-300 font-black">
                      1 Post / {(gossipIntervalMs / 1000).toFixed(1)}s
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#090514] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-fuchsia-500 to-amber-400 transition-all duration-500"
                      style={{
                        width: `${Math.min(100, Math.round((gossipHypeMultiplier / 4.5) * 100))}%`,
                      }}
                    />
                  </div>
                  <div className="flex items-center gap-1 pt-0.5">
                    <button
                      onClick={() => {
                        soundEngine.playCashRegister();
                        generateGossipPostFromSimulation('MANUAL_SPILL');
                        setCash((c) => c + 95);
                        addXp(25);
                        advanceQuestProgress('MOOD_BOOST', 1);
                        advanceQuestProgress('CLUB_REVENUE', 95);
                      }}
                      className="flex-1 py-1 px-2 rounded-lg bg-gradient-to-r from-pink-500 via-fuchsia-500 to-cyan-400 hover:from-pink-400 hover:to-cyan-300 text-slate-950 font-black text-[9px] uppercase tracking-wider cursor-pointer shadow"
                    >
                      ⚡ Overhear Thought (+$95)
                    </button>
                    <button
                      onClick={() => {
                        soundEngine.playUpgradeFanfare();
                        setHypeSurgeBonus((prev) => Math.min(220, prev + 55));
                        triggerHypeBlast(45, clubMetrics.totalHype + 45, clubMetrics.tipBonus);
                        generateGossipPostFromSimulation('PARTY_SURGE');
                      }}
                      title="Surge Crowd Hype to accelerate the Club Gossip feed!"
                      className="py-1 px-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[9px] uppercase cursor-pointer shadow shrink-0"
                    >
                      🔥 +55 Hype
                    </button>
                  </div>
                </div>

                {/* Category Filter Pills */}
                <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                  {(
                    [
                      { id: 'ALL', label: 'ALL' },
                      { id: 'DANCE_FLOOR', label: '💃 FLOOR' },
                      { id: 'VIP_TEA', label: '🍾 VIP' },
                      { id: 'BAR_BUZZ', label: '🍸 BAR' },
                      { id: 'RED_CARPET', label: '🚧 DOOR' },
                      { id: 'DJ_BOOTH', label: '🎧 DJ' },
                    ] as const
                  ).map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => {
                        soundEngine.playClick();
                        setGossipFilter(cat.id);
                      }}
                      className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase shrink-0 cursor-pointer border ${
                        gossipFilter === cat.id
                          ? 'bg-pink-500 text-white border-cyan-300'
                          : 'bg-[#1b1233] text-purple-300 border-purple-500/30 hover:bg-purple-900/60'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                {/* Live Scrollable Gossip Posts Derived from Guest Thoughts */}
                <div className="flex-1 overflow-y-auto space-y-1.5 pr-0.5 max-h-[30vh] sm:max-h-[36vh]">
                  {gossipFeed
                    .filter((post) => gossipFilter === 'ALL' || post.category === gossipFilter)
                    .map((post) => (
                      <div
                        key={post.id}
                        className={`p-2 rounded-xl border transition-all space-y-1 ${
                          post.isViralHypePost
                            ? 'bg-gradient-to-br from-[#261447] via-[#1c1036] to-[#2d123d] border-pink-400/60 shadow-[0_0_12px_rgba(236,72,153,0.2)]'
                            : 'bg-[#19112e] border-purple-500/25'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span
                              className="w-5 h-5 rounded-full flex items-center justify-center text-[11px] shrink-0 border border-[#111116]"
                              style={{ backgroundColor: post.authorColor }}
                            >
                              {post.authorEmoji}
                            </span>
                            <div className="min-w-0">
                              <div className="text-[10px] font-black text-white truncate">
                                {post.authorName}
                              </div>
                              <div className="text-[8px] font-mono text-purple-300 truncate">
                                {post.authorHandle} · {post.timestampLabel}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {post.isViralHypePost && (
                              <span className="px-1 py-0.2 rounded bg-amber-400/20 border border-amber-300/60 text-[7px] font-black text-amber-300 uppercase">
                                🔥 HIGH HYPE
                              </span>
                            )}
                            <span className="px-1.5 py-0.2 rounded bg-purple-950 border border-purple-500/40 text-[7px] font-mono font-bold text-cyan-300 uppercase">
                              {post.categoryLabel}
                            </span>
                          </div>
                        </div>

                        {/* Funny / Simulation-Relevant Gossip Message */}
                        <p className="text-[10px] font-bold text-white leading-snug">
                          {post.message}
                        </p>

                        {/* Source Guest Thought Badge */}
                        <div className="px-1.5 py-1 rounded-lg bg-[#100a20] border border-purple-500/20 text-[9px] italic text-cyan-200/90 truncate">
                          💭 Thought: &ldquo;{post.sourceThought}&rdquo;
                        </div>

                        {/* Interactive Post Footer: Hype Reaction (+Tips) & Spot Guest on Floor */}
                        <div className="flex items-center justify-between pt-0.5">
                          <button
                            onClick={() => {
                              if (post.userReacted) return;
                              soundEngine.playCashRegister();
                              setCash((c) => c + 45);
                              addXp(12);
                              advanceQuestProgress('CLUB_REVENUE', 45);
                              advanceQuestProgress('GOSSIP_VIRAL', 1);
                              setGossipFeed((prev) =>
                                prev.map((item) =>
                                  item.id === post.id
                                    ? {
                                        ...item,
                                        likes: item.likes + 1,
                                        fireReactions: item.fireReactions + 1,
                                        userReacted: true,
                                      }
                                    : item
                                )
                              );
                            }}
                            className={`px-2 py-0.5 rounded-md text-[8px] font-black uppercase flex items-center gap-1 cursor-pointer border ${
                              post.userReacted
                                ? 'bg-pink-600/40 border-pink-400 text-pink-200'
                                : 'bg-[#251845] hover:bg-pink-600/30 border-purple-500/40 text-amber-300'
                            }`}
                          >
                            <span>🔥 {post.fireReactions}</span>
                            <span>·</span>
                            <span>❤️ {post.likes}</span>
                            {!post.userReacted && (
                              <span className="text-emerald-300 ml-0.5">(+$45 Tip)</span>
                            )}
                          </button>

                          {post.guestId && (
                            <button
                              onClick={() => {
                                soundEngine.playClick();
                                const found = spriteMoodList.find((s) => s.id === post.guestId);
                                if (found) {
                                  setSelectedSpriteMood(found);
                                  setIsGossipOverlayOpen(false);
                                  setIsMoodPanelOpen(true);
                                }
                              }}
                              className="px-1.5 py-0.5 rounded bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/50 text-[8px] font-black text-cyan-200 uppercase cursor-pointer"
                            >
                              🎯 Spot Guest
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </div>

          {/* NEWLY BOUGHT DECORATION SPOTLIGHT HUD NOTIFICATION PILL */}
          {newlyPlacedItemHighlight &&
            !editingPlacedItemUid &&
            !isEditDecorMode &&
            (() => {
              const newPlaced = placedItems.find((p) => p.uid === newlyPlacedItemHighlight.uid);
              const newCat = newPlaced ? getCatalogItem(newPlaced.catalogId) : null;
              if (!newPlaced || !newCat) return null;
              return (
                <div className="fixed sm:static inset-x-2.5 bottom-[74px] z-30 mx-auto sm:mt-auto sm:mb-2 pointer-events-auto w-auto sm:w-[520px] bg-gradient-to-r from-[#07261c]/96 via-[#0c2d2a]/96 to-[#131b38]/96 border-2 border-emerald-400 rounded-2xl px-3.5 py-2 shadow-[0_0_20px_rgba(74,222,128,0.45)] text-white flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="px-1.5 py-0.5 rounded bg-emerald-400 text-slate-950 font-black text-[9px] uppercase">
                        ✨ NEW PURCHASE PLACED
                      </span>
                      <span className="text-[10px] font-mono text-emerald-300 font-bold">
                        Floor {newPlaced.floor} · Tile ({newPlaced.gridX}, {newPlaced.gridY})
                      </span>
                    </div>
                    <div className="text-xs sm:text-sm font-black text-white truncate mt-0.5">
                      {newCat.name} is glowing green on the floor! Long-press it or tap Move to reposition.
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => {
                        soundEngine.playClick();
                        setActiveDockTab(null);
                        setIsEditDecorMode(true);
                        setEditingPlacedItemUid(newPlaced.uid);
                        setBuildRotation(newPlaced.rotation);
                      }}
                      className="px-2.5 py-1 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-black cursor-pointer shadow"
                    >
                      ✥ Move / Edit
                    </button>
                    <button
                      onClick={() => {
                        soundEngine.playClick();
                        setNewlyPlacedItemHighlight(null);
                      }}
                      className="px-2 py-1 rounded-xl bg-emerald-950/90 hover:bg-emerald-900 border border-emerald-400/50 text-emerald-200 text-xs font-bold cursor-pointer"
                    >
                      Got It
                    </button>
                  </div>
                </div>
              );
            })()}

          {/* ACTIVE PLACEMENT / RELOCATION / DECORATION EDIT MODE BANNER */}
          {(placementModeStaff || relocatingStaffUid || isEditDecorMode || editingPlacedItemUid) && (
            <div className="fixed sm:static inset-x-2.5 bottom-[74px] z-50 mx-auto sm:mt-auto sm:mb-3 pointer-events-auto w-auto sm:w-[560px] bg-gradient-to-r from-[#120b29]/98 via-[#19103b]/98 to-[#0e2238]/98 border-2 border-cyan-300 ring-2 ring-amber-400/60 rounded-2xl px-3.5 py-2.5 shadow-[0_0_28px_rgba(34,211,238,0.5)] text-white flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="px-2 py-0.5 rounded-md bg-gradient-to-r from-amber-400 to-cyan-300 text-slate-950 font-black text-[10px] uppercase tracking-wider animate-pulse">
                    {placementModeStaff || relocatingStaffUid ? '🧑‍🍳 STAFF STATION MODE' : '✥ EDIT MODE ACTIVE'}
                  </span>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-300 font-bold truncate">
                    {placementModeStaff
                      ? `Hiring ${placementModeStaff.name} ($${placementModeStaff.hireCostCash})`
                      : relocatingStaffUid
                      ? 'Relocating Staff Station'
                      : editingPlacedItemUid
                      ? (() => {
                          const editIt = placedItems.find((p) => p.uid === editingPlacedItemUid);
                          const editCat = editIt ? getCatalogItem(editIt.catalogId) : null;
                          return `${editCat?.name || 'Decoration'} · Tile (${editIt?.gridX ?? 0},${editIt?.gridY ?? 0}) · $0 Free Move`;
                        })()
                      : 'Floor Edit Mode (Long-Press or Tap Any Decoration)'}
                  </span>
                </div>
                <div className="text-xs sm:text-sm font-extrabold text-white mt-0.5">
                  {placementModeStaff || relocatingStaffUid
                    ? `Tap any isometric tile on Floor ${activeFloor} to station staff!`
                    : editingPlacedItemUid
                    ? 'Tap any open floor tile to move it, or use arrows & Rotate below!'
                    : 'Tap or long-press any decoration on the floor to pick it up and move it!'}
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0 flex-wrap">
                {editingPlacedItemUid && (
                  <>
                    <button
                      onClick={() => nudgeEditingDecoration(-1, 0)}
                      title="Nudge Back-Left (-X)"
                      className="px-2 py-1 rounded-lg bg-purple-800 hover:bg-purple-700 border border-cyan-400/40 text-xs font-black cursor-pointer"
                    >
                      ↖
                    </button>
                    <button
                      onClick={() => nudgeEditingDecoration(1, 0)}
                      title="Nudge Front-Right (+X)"
                      className="px-2 py-1 rounded-lg bg-purple-800 hover:bg-purple-700 border border-cyan-400/40 text-xs font-black cursor-pointer"
                    >
                      ↘
                    </button>
                    <button
                      onClick={() => nudgeEditingDecoration(0, -1)}
                      title="Nudge Back-Right (-Y)"
                      className="px-2 py-1 rounded-lg bg-purple-800 hover:bg-purple-700 border border-cyan-400/40 text-xs font-black cursor-pointer"
                    >
                      ↗
                    </button>
                    <button
                      onClick={() => nudgeEditingDecoration(0, 1)}
                      title="Nudge Front-Left (+Y)"
                      className="px-2 py-1 rounded-lg bg-purple-800 hover:bg-purple-700 border border-cyan-400/40 text-xs font-black cursor-pointer"
                    >
                      ↙
                    </button>
                    <button
                      onClick={() => {
                        const nextRot = ((buildRotation + 90) % 360) as 0 | 90 | 180 | 270;
                        setBuildRotation(nextRot);
                        setPlacedItems((prev) =>
                          prev.map((p) =>
                            p.uid === editingPlacedItemUid ? { ...p, rotation: nextRot } : p
                          )
                        );
                        soundEngine.playClick();
                      }}
                      title="Rotate 90°"
                      className="px-2.5 py-1 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-black cursor-pointer"
                    >
                      ↻ {buildRotation}°
                    </button>
                    <button
                      onClick={() => {
                        const target = placedItems.find((p) => p.uid === editingPlacedItemUid);
                        if (!target) return;
                        const cat = getCatalogItem(target.catalogId);
                        const refund = cat ? Math.floor(cat.costCash * 0.5) : 50;
                        setPlacedItems((prev) => prev.filter((i) => i.uid !== target.uid));
                        cashRef.current += refund;
                        setCash((c) => c + refund);
                        soundEngine.playCashRegister();
                        floatingTextsRef.current.push({
                          id: `refund_${performance.now()}`,
                          text: `+$${refund} REFUND`,
                          floor: activeFloor,
                          gridX: target.gridX,
                          gridY: target.gridY,
                          color: '#fbbf24',
                          age: 0,
                        });
                        setEditingPlacedItemUid(null);
                        setIsEditDecorMode(false);
                      }}
                      title="Sell Decoration (50% Refund)"
                      className="px-2 py-1 rounded-lg bg-rose-900/90 hover:bg-rose-800 border border-rose-400/50 text-rose-200 text-xs font-black cursor-pointer"
                    >
                      🗑️ Sell
                    </button>
                  </>
                )}
                <button
                  onClick={() => {
                    setPlacementModeStaff(null);
                    setRelocatingStaffUid(null);
                    setEditingPlacedItemUid(null);
                    setIsEditDecorMode(false);
                    soundEngine.playClick();
                  }}
                  className="px-3 py-1 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black cursor-pointer shrink-0 shadow"
                >
                  ✓ Done
                </button>
              </div>
            </div>
          )}

          {/* DOCK TAB POPUP DRAWER (TONIGHT / DRESSING / STAFF / DECORATE / CELEBS / PARTIES / TROPHIES / SETTINGS) */}
          {activeDockTab && (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="fixed sm:static inset-x-2 bottom-[70px] z-40 mx-auto sm:mt-auto sm:mb-2 pointer-events-auto w-auto sm:w-[600px] max-h-[54vh] sm:max-h-[62vh] overflow-y-auto bg-[#140d26]/98 backdrop-blur-md border-[2.5px] border-[#111116] ring-2 ring-purple-500/50 rounded-2xl p-3 sm:p-3.5 shadow-[0_10px_30px_rgba(0,0,0,0.85)] text-white"
            >
              {/* Sticky Drawer Header with Large Touch-Friendly CLOSE Button */}
              <div className="sticky top-0 z-20 bg-[#140d26] flex items-center justify-between pb-2.5 mb-2.5 border-b border-purple-500/30">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="px-2 py-0.5 rounded-md bg-purple-600 border border-[#111116] text-[10px] font-black uppercase tracking-wider shrink-0">
                    {activeDockTab}
                  </span>
                  <h3 className="text-xs sm:text-base font-black text-white truncate">
                    {activeDockTab === 'DECORATE' && `Decorate & Edit Positions (Floor ${activeFloor})`}
                    {activeDockTab === 'STAFF' && `Club Staff & Security Roster (${staffMembers.length} Active)`}
                    {activeDockTab === 'TONIGHT' && `Tonight's Drink Mixes & Bar Menu`}
                    {activeDockTab === 'DRESSING' && `Chibi Streetwear & DJ Style`}
                    {activeDockTab === 'CELEBS' && `VIP Celebrities & Entourage`}
                    {activeDockTab === 'PARTIES' && `Throw a Party & Happy Hour Rush`}
                    {activeDockTab === 'TROPHIES' && `Club Trophies & Progression Quests`}
                    {activeDockTab === 'SETTINGS' && `Club Settings, Tempo & Floor Expansion`}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    soundEngine.playClick();
                    setActiveDockTab(null);
                  }}
                  className="px-2.5 py-1 min-h-[30px] rounded-lg bg-rose-600 hover:bg-rose-500 border border-[#111116] flex items-center justify-center gap-1 text-white font-black text-[10px] uppercase cursor-pointer shrink-0 shadow"
                >
                  <X className="w-3.5 h-3.5 stroke-[2.8]" />
                  <span>CLOSE</span>
                </button>
              </div>

              {vipBottleToast && (
                <div className="mb-2.5 px-3 py-1.5 rounded-xl bg-amber-400/20 border border-amber-300 text-xs font-black text-amber-200 flex items-center gap-2">
                  <span>🍾</span>
                  <span>{vipBottleToast}</span>
                </div>
              )}

              {/* 1. DECORATE TAB (Furniture & Equipment Placement + Disco Builder Roadmap + Edit Position Mode) */}
              {activeDockTab === 'DECORATE' && (
                <div>
                  {/* DISCO BUILDER PROGRESSION ROADMAP BANNER */}
                  <div className="mb-2.5 p-2.5 rounded-xl bg-gradient-to-r from-[#1c1136] via-[#231444] to-[#16203d] border-2 border-cyan-400/50 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-lg shrink-0">{activeDiscoStage.badgeEmoji}</span>
                        <div className="min-w-0">
                          <div className="text-[10px] font-mono uppercase text-cyan-300 font-black">
                            {activeDiscoStage.title} · Score {totalDiscoScore}/{activeDiscoStage.targetScore} · Gear {placedItems.length}/{activeDiscoStage.targetItems}
                          </div>
                          <div className="text-[11px] font-bold text-purple-100 leading-snug">
                            {activeDiscoStage.hint}
                          </div>
                        </div>
                      </div>
                      {isDiscoStageReadyToClaim ? (
                        <button
                          onClick={handleClaimDiscoStageBonus}
                          className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 hover:brightness-110 border-2 border-[#111116] text-slate-950 font-black text-[11px] uppercase cursor-pointer shrink-0 shadow-[0_3px_0_#111116]"
                        >
                          🎁 Claim +${activeDiscoStage.rewardCash} &amp; +{activeDiscoStage.rewardGems}💎
                        </button>
                      ) : (
                        <span className="px-2.5 py-1 rounded-lg bg-purple-950/90 border border-purple-500/40 text-[10px] font-mono font-black text-amber-300 shrink-0">
                          {discoStageProgressPct}% → +${activeDiscoStage.rewardCash}
                        </span>
                      )}
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#0c0718] border border-purple-500/30 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-cyan-400 to-fuchsia-400 transition-all duration-300"
                        style={{ width: `${discoStageProgressPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-1.5 mb-2.5">
                    <div className="flex items-center gap-1 overflow-x-auto pb-1">
                      {(
                        [
                          { id: 'ALL', label: 'All Decor', icon: '✨' },
                          { id: 'FLOORING', label: 'Flooring', icon: '🪩' },
                          { id: 'WALL_ART', label: 'Wall Art', icon: '🖼️' },
                          { id: 'LIGHTING', label: 'Lighting', icon: '🔦' },
                          { id: 'VIP_FURNITURE', label: 'VIP Furniture', icon: '🛋️' },
                          { id: 'DJ_AUDIO', label: 'DJ & Audio', icon: '🎧' },
                          { id: 'BAR_LOUNGE', label: 'Bars & Counters', icon: '🍸' },
                        ] as const
                      ).map((cat) => {
                        const count =
                          cat.id === 'ALL'
                            ? CATALOG_ITEMS.length
                            : CATALOG_ITEMS.filter((i) => i.subCategory === cat.id).length;
                        const isActive = buildCategory === cat.id;
                        return (
                          <button
                            key={cat.id}
                            onClick={() => {
                              setBuildCategory(cat.id);
                              soundEngine.playClick();
                            }}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-black whitespace-nowrap cursor-pointer border border-[#111116] flex items-center gap-1 transition-all ${
                              isActive
                                ? 'bg-cyan-400 text-slate-950 shadow-[0_2px_0_#111116]'
                                : 'bg-purple-950/80 text-purple-200 hover:bg-purple-900'
                            }`}
                          >
                            <span>{cat.icon}</span>
                            <span>{cat.label}</span>
                            <span
                              className={`px-1.2 py-0.2 rounded text-[9px] font-mono ${
                                isActive
                                  ? 'bg-slate-950/20 text-slate-950 font-black'
                                  : 'bg-purple-900/80 text-cyan-300'
                              }`}
                            >
                              {count}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={decorSearchQuery}
                        onChange={(e) => setDecorSearchQuery(e.target.value)}
                        placeholder="Search decor..."
                        className="w-28 sm:w-36 px-2.5 py-1 rounded-lg bg-[#140d26] border border-purple-500/40 text-[11px] font-bold text-white placeholder-purple-300/50 focus:outline-none focus:border-cyan-400"
                      />
                      <button
                        onClick={() => {
                          const next = !isEditDecorMode;
                          setIsEditDecorMode(next);
                          setIsRemoveMode(false);
                          if (!next) setEditingPlacedItemUid(null);
                          soundEngine.playClick();
                        }}
                        className={`px-2.5 py-1 rounded-lg border border-[#111116] text-xs font-black flex items-center gap-1 cursor-pointer ${
                          isEditDecorMode || editingPlacedItemUid
                            ? 'bg-cyan-400 text-slate-950'
                            : 'bg-purple-900 text-cyan-200 hover:bg-purple-800'
                        }`}
                      >
                        <span>✥</span>
                        <span>{isEditDecorMode || editingPlacedItemUid ? 'Editing Pos' : 'Edit Position'}</span>
                      </button>
                      <button
                        onClick={() => {
                          setBuildRotation((r) => ((r + 90) % 360) as 0 | 90 | 180 | 270);
                          soundEngine.playClick();
                        }}
                        className="px-2 py-1 rounded-lg bg-purple-900 border border-[#111116] text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCw className="w-3.5 h-3.5" />
                        <span>{buildRotation}°</span>
                      </button>
                      <button
                        onClick={() => {
                          setIsRemoveMode((p) => !p);
                          setIsEditDecorMode(false);
                          setEditingPlacedItemUid(null);
                        }}
                        className={`px-2 py-1 rounded-lg border border-[#111116] text-xs font-bold flex items-center gap-1 cursor-pointer ${
                          isRemoveMode ? 'bg-rose-600 text-white' : 'bg-purple-900 text-rose-300'
                        }`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{isRemoveMode ? 'Selling' : 'Sell'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Placed Decorations Quick-Reposition Bar when in Edit Position Mode */}
                  {(isEditDecorMode || editingPlacedItemUid) && (
                    <div className="mb-2.5 p-2 rounded-xl bg-[#1b1233] border border-cyan-400/50">
                      <div className="text-[10px] font-mono uppercase text-cyan-300 font-bold mb-1.5">
                        Placed Decorations on Floor {activeFloor} — Tap any item below or on the floor to move it:
                      </div>
                      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                        {placedItems
                          .filter((p) => p.floor === activeFloor)
                          .map((p) => {
                            const cat = getCatalogItem(p.catalogId);
                            if (!cat) return null;
                            const isMoving = editingPlacedItemUid === p.uid;
                            return (
                              <button
                                key={p.uid}
                                onClick={() => {
                                  setEditingPlacedItemUid(p.uid);
                                  setBuildRotation(p.rotation);
                                  soundEngine.playClick();
                                }}
                                className={`px-2.5 py-1 rounded-lg text-[10px] font-black whitespace-nowrap cursor-pointer border ${
                                  isMoving
                                    ? 'bg-cyan-400 text-slate-950 border-white'
                                    : 'bg-purple-950 text-purple-200 border-purple-600/40 hover:border-cyan-300'
                                }`}
                              >
                                {cat.name} ({p.gridX},{p.gridY})
                              </button>
                            );
                          })}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-2 overflow-x-auto pb-1.5">
                    {filteredCatalog.map((item) => {
                      const isSelected =
                        selectedCatalogItem?.id === item.id &&
                        !isRemoveMode &&
                        !isEditDecorMode &&
                        !editingPlacedItemUid;
                      const isUnlocked = level >= item.unlockLevel;
                      const canAfford = cash >= item.costCash && isUnlocked;
                      const subCatLabel =
                        item.subCategory === 'FLOORING'
                          ? 'Flooring'
                          : item.subCategory === 'WALL_ART'
                          ? 'Wall Art'
                          : item.subCategory === 'LIGHTING'
                          ? 'Lighting'
                          : item.subCategory === 'VIP_FURNITURE'
                          ? 'VIP Furniture'
                          : item.subCategory === 'DJ_AUDIO'
                          ? 'DJ & Audio'
                          : 'Bar & Lounge';
                      return (
                        <div
                          key={item.id}
                          onClick={() => {
                            setIsRemoveMode(false);
                            setIsEditDecorMode(false);
                            setEditingPlacedItemUid(null);
                            setSelectedCatalogItem(item);
                            soundEngine.playClick();
                          }}
                          className={`w-44 shrink-0 p-2.5 rounded-xl border-2 text-left cursor-pointer transition-all ${
                            isSelected
                              ? 'bg-purple-900/90 border-cyan-300'
                              : !isUnlocked
                              ? 'bg-[#150f29]/80 border-[#111116] opacity-75'
                              : 'bg-[#1d1436]/90 border-[#111116] hover:border-purple-500'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[10px] font-mono">
                            <span className={isUnlocked ? 'text-cyan-300 font-bold' : 'text-amber-300 font-bold'}>
                              {isUnlocked ? `LVL ${item.unlockLevel} · ${item.width}x${item.depth}` : `🔒 LVL ${item.unlockLevel}`}
                            </span>
                            <span className="px-1.5 py-0.2 rounded bg-purple-950/90 border border-purple-500/30 text-[9px] text-purple-200 font-bold">
                              {subCatLabel}
                            </span>
                          </div>
                          <div className="text-xs font-black truncate mt-0.5 text-white">
                            {item.name}
                          </div>
                          <div className="text-[10px] font-mono text-amber-300 mt-0.5">
                            +{item.hypeBonus}⚡ Hype · +{item.vibeBonus}✨ Vibe · +{item.capacityBonus}👥
                          </div>
                          <div className="flex items-center justify-between gap-1 mt-1.5 pt-1.5 border-t border-purple-500/30 text-xs font-mono font-bold">
                            <span className={cash >= item.costCash ? 'text-emerald-300' : 'text-rose-400'}>
                              ${item.costCash}
                            </span>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setIsRemoveMode(false);
                                setIsEditDecorMode(false);
                                setEditingPlacedItemUid(null);
                                setSelectedCatalogItem(item);
                                purchaseAndPlaceCatalogItem(item);
                              }}
                              className={`px-2 py-0.5 rounded border border-[#0D0D14] text-[10px] font-black cursor-pointer ${
                                !isUnlocked
                                  ? 'bg-purple-950 text-amber-300'
                                  : canAfford
                                  ? 'bg-emerald-400 text-slate-950 hover:bg-emerald-300'
                                  : 'bg-rose-950 text-rose-300'
                              }`}
                            >
                              {!isUnlocked ? `Lvl ${item.unlockLevel}` : 'Buy+Place'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Multi-Floor Vertical Expansion & Exterior Parking / Velvet Rope Queue Upgrades */}
                  <div className="mt-2.5 pt-2 border-t border-purple-500/30 grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <button
                      onClick={handleFloor2Action}
                      className="p-2 rounded-xl bg-[#1d1436] border-2 border-[#0D0D14] hover:border-cyan-400 text-left flex items-center justify-between cursor-pointer"
                    >
                      <div>
                        <div className="text-[10px] font-mono text-cyan-300 uppercase font-bold">
                          Vertical Expansion ({unlockedFloors}/3 Floors)
                        </div>
                        <div className="text-xs font-black text-white">
                          {unlockedFloors === 1
                            ? 'Unlock Floor 2 ($2,500)'
                            : unlockedFloors === 2
                            ? 'Unlock Floor 3 ($6,000)'
                            : `Switch Floor (Now F${activeFloor})`}
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-emerald-400 text-slate-950 font-black text-[10px]">
                        F{activeFloor}
                      </span>
                    </button>

                    <button
                      onClick={() => {
                        const cost = parkingState.lotTier * 650;
                        if (parkingState.lotTier >= 3 || cash < cost) {
                          soundEngine.playError();
                          return;
                        }
                        setCash((c) => c - cost);
                        setParkingState((p) => ({
                          ...p,
                          lotTier: Math.min(3, p.lotTier + 1) as 1 | 2 | 3,
                        }));
                        addXp(80);
                        advanceQuestProgress('DANCE_FLOOR', 1);
                        soundEngine.playUpgradeFanfare();
                      }}
                      className="p-2 rounded-xl bg-[#1d1436] border-2 border-[#0D0D14] hover:border-amber-400 text-left flex items-center justify-between cursor-pointer"
                    >
                      <div>
                        <div className="text-[10px] font-mono text-amber-300 uppercase font-bold">
                          Street Parking Lot (Tier {parkingState.lotTier}/3)
                        </div>
                        <div className="text-xs font-black text-white">
                          {parkingState.lotTier < 3
                            ? `Expand Taxi & Car Stalls ($${parkingState.lotTier * 650})`
                            : 'Max Street Capacity'}
                        </div>
                      </div>
                      <span className="text-sm">🚕</span>
                    </button>

                    <button
                      onClick={() => {
                        const cost = parkingState.ropeTier * 500;
                        if (parkingState.ropeTier >= 3 || cash < cost) {
                          soundEngine.playError();
                          return;
                        }
                        setCash((c) => c - cost);
                        setParkingState((p) => ({
                          ...p,
                          ropeTier: Math.min(3, p.ropeTier + 1) as 1 | 2 | 3,
                        }));
                        addXp(75);
                        advanceQuestProgress('DANCE_FLOOR', 1);
                        soundEngine.playUpgradeFanfare();
                      }}
                      className="p-2 rounded-xl bg-[#1d1436] border-2 border-[#0D0D14] hover:border-pink-400 text-left flex items-center justify-between cursor-pointer"
                    >
                      <div>
                        <div className="text-[10px] font-mono text-pink-300 uppercase font-bold">
                          Red Carpet & Stanchions (T{parkingState.ropeTier}/3)
                        </div>
                        <div className="text-xs font-black text-white">
                          {parkingState.ropeTier < 3
                            ? `Upgrade Gold Ropes ($${parkingState.ropeTier * 500})`
                            : 'VIP Velvet Queue Maxed'}
                        </div>
                      </div>
                      <span className="text-sm">🎟️</span>
                    </button>
                  </div>
                </div>
              )}

              {/* 2. STAFF TAB (Bartenders, Bouncers, Waiters) */}
              {activeDockTab === 'STAFF' && (
                <div>
                  <div className="grid grid-cols-3 gap-2 mb-2.5">
                    {STAFF_CATALOG.map((staffCat) => {
                      const canAfford = cash >= staffCat.hireCostCash;
                      const roleCount = staffMembers.filter((s) => s.role === staffCat.role).length;
                      return (
                        <div
                          key={staffCat.id}
                          className="p-2.5 rounded-xl bg-[#1d1436] border-2 border-[#111116] flex flex-col justify-between"
                        >
                          <div>
                            <div className="flex items-center justify-between text-[10px] font-mono">
                              <span
                                className="px-1.5 py-0.2 rounded font-black text-slate-950"
                                style={{ backgroundColor: staffCat.accentColor }}
                              >
                                {staffCat.role}
                              </span>
                              <span className="text-amber-300">+{staffCat.hypeBonus}⚡</span>
                            </div>
                            <div className="text-xs font-black mt-1 text-white truncate">
                              {staffCat.name}
                            </div>
                          </div>

                          <div className="mt-2 pt-1.5 border-t border-purple-700/40 flex flex-col gap-1">
                            <button
                              onClick={() => {
                                if (!canAfford) {
                                  soundEngine.playError();
                                  return;
                                }
                                setPlacementModeStaff(staffCat);
                                setRelocatingStaffUid(null);
                                setActiveDockTab(null);
                                soundEngine.playClick();
                              }}
                              className={`w-full py-1 rounded-lg border border-[#111116] font-black text-[10px] cursor-pointer ${
                                canAfford
                                  ? 'bg-cyan-400 text-slate-950 hover:bg-cyan-300'
                                  : 'bg-purple-900/60 text-rose-300'
                              }`}
                            >
                              Place on Grid (${staffCat.hireCostCash})
                            </button>
                            <button
                              onClick={() => {
                                const defaultCoord =
                                  staffCat.role === 'BARTENDER'
                                    ? { x: 6, y: Math.min(7, 2 + roleCount * 2) }
                                    : staffCat.role === 'BOUNCER'
                                    ? { x: Math.min(3, 1 + roleCount), y: 9 }
                                    : { x: 4, y: Math.min(8, 6 + roleCount) };
                                spawnStaffMemberAtGrid(
                                  staffCat,
                                  activeFloor,
                                  defaultCoord.x,
                                  defaultCoord.y
                                );
                              }}
                              className="w-full py-0.5 rounded bg-purple-900 hover:bg-purple-800 text-[10px] font-bold text-cyan-200 cursor-pointer"
                            >
                              Auto-Station
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="max-h-32 overflow-y-auto space-y-1.5 pr-1">
                    {staffMembers.map((member) => (
                      <div
                        key={member.uid}
                        className="px-2.5 py-1.5 rounded-xl bg-[#1d1436] border border-purple-500/35 flex items-center justify-between gap-2"
                      >
                        <div className="truncate">
                          <div className="text-xs font-black text-white truncate">
                            {member.name}
                          </div>
                          <div className="text-[10px] font-mono text-cyan-300">
                            Floor {member.floor} · Tile ({member.postGridX},{member.postGridY})
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => {
                              setActiveFloor(member.floor);
                              setRelocatingStaffUid(member.uid);
                              setPlacementModeStaff(null);
                              setActiveDockTab(null);
                              soundEngine.playClick();
                            }}
                            className="px-2 py-1 rounded-lg bg-cyan-500/25 border border-cyan-400/60 text-cyan-200 text-[10px] font-black cursor-pointer"
                          >
                            Move Post
                          </button>
                          <button
                            onClick={() => {
                              setStaffMembers((prev) => prev.filter((s) => s.uid !== member.uid));
                              soundEngine.playClick();
                            }}
                            className="p-1 rounded-lg bg-rose-950 text-rose-300 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 3. TONIGHT TAB (Drink Mixes with Live Prep Timers & Serving Counts) */}
              {activeDockTab === 'TONIGHT' && (
                <div className="space-y-2.5">
                  <div className="p-2.5 rounded-xl bg-[#1d1436] border-2 border-[#0D0D14] flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-[10px] font-mono uppercase text-cyan-300 font-bold">
                        ACTIVE BAR MIXOLOGY BATCH · {activeDrink.name}
                      </div>
                      <div className="text-xs font-black text-white mt-0.5">
                        Prep Timer: <span className="text-amber-300">{drinkPrepRemainingSec}s</span> / {activeDrink.prepTimeSec}s · Servings Remaining:{' '}
                        <span className="text-emerald-300">{drinkServingsRemaining} Glasses</span>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setDrinkServingsRemaining((s) => s + 30);
                        const craftCash = activeDrink.sellPrice * 4;
                        setCash((c) => c + craftCash);
                        addXp(35);
                        advanceQuestProgress('MIXOLOGY_CRAFT', 1);
                        advanceQuestProgress('CLUB_REVENUE', craftCash);
                        soundEngine.playCashRegister();
                      }}
                      className="px-3 py-1 rounded-lg bg-emerald-400 hover:bg-emerald-300 border border-[#0D0D14] text-slate-950 font-black text-xs cursor-pointer"
                    >
                      Craft +30 Servings (+${activeDrink.sellPrice * 4})
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {DRINK_MIXES.map((drink) => {
                      const isCurrent = drink.id === activeDrinkId;
                      return (
                        <button
                          key={drink.id}
                          onClick={() => {
                            setActiveDrinkId(drink.id);
                            setDrinkPrepRemainingSec(Math.max(1, Math.round(drink.prepTimeSec)));
                            setDrinkServingsRemaining(36 + drink.tier * 16);
                            advanceQuestProgress('MIXOLOGY_CRAFT', 1);
                            soundEngine.playCashRegister();
                          }}
                          className={`p-2.5 rounded-xl border-2 text-left cursor-pointer ${
                            isCurrent
                              ? 'bg-fuchsia-600/35 border-cyan-300'
                              : 'bg-[#1d1436] border-[#0D0D14] hover:border-purple-400'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs sm:text-sm font-black" style={{ color: drink.color }}>
                              {drink.name}
                            </span>
                            <span className="text-xs font-mono font-bold text-emerald-300">
                              +${drink.sellPrice}/glass
                            </span>
                          </div>
                          <div className="flex items-center justify-between mt-1 text-[11px] font-mono">
                            <span className="text-amber-300">
                              +{drink.hypeBoost} Hype · {drink.prepTimeSec}s Prep · {36 + drink.tier * 16} Srv
                            </span>
                            <span className="font-bold text-cyan-300">
                              {isCurrent ? '✓ SERVING' : 'Mix Batch'}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* VIP Booth Bottle Service Trays Selector & Instant Booth Delivery */}
                  <div className="p-2.5 rounded-xl bg-[#18102e] border-2 border-amber-400/50 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-[10px] font-mono uppercase text-amber-300 font-bold">
                          🍾 VIP BOOTH BOTTLE SERVICE TRAYS · TAP ANY VIP BOOTH OR SERVE BELOW
                        </div>
                        <div className="text-xs font-black text-white">
                          Selected Tray: <span style={{ color: selectedBottleTray.trayColor }}>{selectedBottleTray.name}</span> ({selectedBottleTray.spendingMultiplier}x Guest Spend · +{selectedBottleTray.hypeBoost}⚡ Hype)
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          triggerGuaranteedVipBottleService({
                            customTray: selectedBottleTray,
                            actorName: 'VIP Bar Service',
                          });
                        }}
                        className="px-3 py-1.5 min-h-[34px] rounded-lg bg-gradient-to-r from-amber-400 to-yellow-300 hover:from-amber-300 hover:to-yellow-200 border border-[#0D0D14] text-slate-950 font-black text-xs cursor-pointer shadow active:scale-[0.98]"
                      >
                        🍾 Serve VIP Booth (+${selectedBottleTray.price})
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                      {VIP_BOTTLE_SERVICE_TRAYS.map((tray) => {
                        const isSel = tray.id === selectedBottleTray.id;
                        return (
                          <button
                            type="button"
                            key={tray.id}
                            onClick={() => {
                              setSelectedBottleTrayId(tray.id);
                              soundEngine.playClick();
                            }}
                            className={`p-2 rounded-lg border text-left cursor-pointer transition-all ${
                              isSel
                                ? 'bg-amber-500/25 border-amber-300 ring-1 ring-amber-300'
                                : 'bg-[#120b22] border-purple-700/40 hover:border-amber-400/60'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-black text-white">
                                {tray.badgeEmoji} {tray.name}
                              </span>
                            </div>
                            <div className="flex items-center justify-between mt-1 text-[10px] font-mono">
                              <span className="text-emerald-300 font-bold">+${tray.price}</span>
                              <span className="text-amber-300">
                                {tray.spendingMultiplier}x Spend · +{tray.hypeBoost}⚡
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* 4. DRESSING TAB (Chibi Streetwear Style Customizer) */}
              {activeDockTab === 'DRESSING' && (
                <div className="grid grid-cols-2 gap-2">
                  {AVATAR_STYLES.map((st, idx) => (
                    <button
                      type="button"
                      key={st.id}
                      onClick={() => {
                        setSelectedAvatarIdx(idx);
                        addXp(20);
                        soundEngine.playClick();
                      }}
                      className={`p-2.5 rounded-xl border-2 text-left flex items-center gap-2.5 cursor-pointer ${
                        selectedAvatarIdx === idx
                          ? 'bg-purple-800/70 border-cyan-300'
                          : 'bg-[#1d1436] border-[#111116]'
                      }`}
                    >
                      <div
                        className="w-8 h-8 rounded-full border-2 border-[#111116] shrink-0"
                        style={{ backgroundColor: st.top }}
                      />
                      <div>
                        <div className="text-xs font-black text-white">{st.label}</div>
                        <div className="text-[10px] text-cyan-300">
                          {selectedAvatarIdx === idx ? 'Equipped' : 'Equip Look'}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {/* 5. CELEBS TAB */}
              {activeDockTab === 'CELEBS' && (
                <div className="space-y-2.5">
                  <div className="p-2.5 rounded-xl bg-[#18102e] border-2 border-amber-400/50 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-[10px] font-mono uppercase text-amber-300 font-bold">
                        🍾 VIP CELEBRITY BOTTLE SERVICE PARADE
                      </div>
                      <div className="text-xs text-purple-100">
                        Deliver <span className="font-black text-amber-300">{selectedBottleTray.name}</span> with sparklers to all VIP booths on Floor {activeFloor} for{' '}
                        <span className="font-black text-emerald-300">{selectedBottleTray.spendingMultiplier}x guest spending</span> &amp;{' '}
                        <span className="font-black text-cyan-300">+{selectedBottleTray.hypeBoost}⚡ Hype</span>!
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        triggerGuaranteedVipBottleService({
                          customTray: selectedBottleTray,
                          actorName: 'VIP Celebrity Parade',
                          serveAllOnFloor: true,
                        });
                      }}
                      className="px-3 py-1.5 min-h-[34px] rounded-lg bg-gradient-to-r from-amber-400 via-yellow-300 to-pink-400 text-slate-950 font-black text-xs cursor-pointer border border-[#111116] shadow active:scale-[0.98]"
                    >
                      🍾 Sparkler Parade All VIP Booths
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {CELEBRITY_NAMES.map((cName, idx) => (
                      <div
                        key={cName}
                        className="p-2.5 rounded-xl bg-[#1d1436] border-2 border-[#111116] flex items-center justify-between"
                      >
                        <div>
                          <div className="text-xs font-black text-amber-300 flex items-center gap-1">
                            <Crown className="w-3.5 h-3.5" />
                            <span>{cName}</span>
                          </div>
                          <div className="text-[10px] text-purple-200">
                            3.0x VIP Drink Tips · Orders Bottle Service
                          </div>
                        </div>
                        <button
                          onClick={() => {
                            if (gems < 2) {
                              soundEngine.playError();
                              return;
                            }
                            const targetBooth = placedItems.find(
                              (p) => p.floor === activeFloor && isVipBoothCatalogId(p.catalogId)
                            );
                            setGems((g) => g - 2);
                            setCash((c) => c + 650);
                            addXp(90);
                            advanceQuestProgress('PARTY_FEVER', 1);
                            advanceQuestProgress('CLUB_REVENUE', 650);
                            soundEngine.playUpgradeFanfare();
                            guestsRef.current.push({
                              id: `celeb_${Date.now()}_${idx}`,
                              name: cName,
                              isCelebrity: true,
                              floor: activeFloor,
                              targetFloor: activeFloor,
                              gridX: targetBooth ? targetBooth.gridX + 0.32 : 4,
                              gridY: targetBooth ? targetBooth.gridY + 0.28 : 4,
                              path: [],
                              state: targetBooth ? 'RESTING_AT_SEAT' : 'DANCER_MOVES',
                              stateTimer: 18,
                              patience: 100,
                              hype: 100,
                              bubble: 'BOTTLE_SERVICE',
                              bubbleTimer: 10,
                              shirtColor: '#facc15',
                              hairColor: '#111116',
                              pantsColor: '#311042',
                              cashSpent: 650,
                              seatPosture: targetBooth ? 'SITTING_SOFA' : undefined,
                              assignedSlotId: targetBooth ? `${targetBooth.uid}_sofa_0` : undefined,
                            });
                            if (targetBooth) {
                              serveVipBoothBottleService(targetBooth.uid, selectedBottleTray, cName);
                              triggerPaparazziVipMiniGame(
                                cName,
                                targetBooth.uid,
                                activeFloor,
                                targetBooth.gridX + 0.32,
                                targetBooth.gridY + 0.28,
                                true
                              );
                            }
                          }}
                          className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 border border-[#111116] text-slate-950 font-black text-[11px] cursor-pointer"
                        >
                          Invite + Bottle (2💎)
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 6. PARTIES TAB */}
              {activeDockTab === 'PARTIES' && (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-2.5 rounded-xl bg-[#1d1436] border-2 border-[#111116]">
                  <div>
                    <div className="text-xs font-black text-pink-300 uppercase">
                      Active Event: Happy Hour Rush ({partyCount} Parties Thrown)
                    </div>
                    <p className="text-xs text-purple-200 mt-0.5">
                      Trigger an all-out Neon Laser Party to fill the Vibe Thermometer, shower dancers in confetti, and collect +$550 cover charge!
                    </p>
                  </div>
                  <button
                    onClick={handleThrowParty}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-purple-600 border-2 border-[#111116] text-white font-black text-xs shrink-0 cursor-pointer"
                  >
                    LAUNCH PARTY (+$550)
                  </button>
                </div>
              )}

              {/* 7. TROPHIES TAB (ESCALATING QUESTS, HOT-STREAK MULTIPLIER & VIP JACKPOT CHEST) */}
              {activeDockTab === 'TROPHIES' && (
                <div className="space-y-2.5">
                  {/* Top Banner: Hot-Streak Combo Multiplier & 3-Quest VIP Neon Jackpot Chest */}
                  <div className="p-2.5 rounded-xl bg-gradient-to-r from-[#1e1238] via-[#2a1548] to-[#1a1033] border-2 border-amber-400/60 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-b from-amber-400 to-orange-600 border-2 border-[#111116] flex items-center justify-center text-lg shadow">
                        🎁
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-black text-amber-300 uppercase">
                            VIP Neon Jackpot Chest ({jackpotProgress}/3 Quests)
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-gradient-to-r from-orange-500 to-amber-400 text-slate-950 font-black text-[10px]">
                            🔥 {questStreakMultiplier}x STREAK BONUS
                          </span>
                        </div>
                        <div className="text-[11px] text-purple-200 mt-0.5">
                          Complete 3 quests to unlock{' '}
                          <span className="font-bold text-emerald-300">
                            +${Math.round(2500 * questStreakMultiplier).toLocaleString()} Cash
                          </span>
                          , <span className="font-bold text-fuchsia-300">+8💎 Gems</span> &amp; a{' '}
                          <span className="font-bold text-amber-300">
                            Free 24K Gold Sparkler Parade
                          </span>
                          ! ({questsCompletedTotal} Quests Mastered)
                        </div>
                        {/* 3-Segment Jackpot Progress Bar */}
                        <div className="flex items-center gap-1.5 mt-1.5 max-w-xs">
                          {[1, 2, 3].map((step) => (
                            <div
                              key={step}
                              className={`h-2 flex-1 rounded-full border border-[#111116] transition-all ${
                                jackpotProgress >= step
                                  ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-pink-400 shadow-[0_0_8px_#facc15]'
                                  : 'bg-[#0c0718]'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    </div>

                    <button
                      disabled={jackpotProgress < 3}
                      onClick={handleClaimJackpotChest}
                      className={`px-3.5 py-2 rounded-xl border-2 border-[#111116] font-black text-xs uppercase cursor-pointer transition-all ${
                        jackpotProgress >= 3
                          ? 'bg-gradient-to-r from-amber-300 via-yellow-400 to-pink-400 text-slate-950 shadow-[0_0_16px_rgba(250,204,21,0.75)] animate-pulse'
                          : 'bg-purple-950/70 text-purple-400 cursor-not-allowed'
                      }`}
                    >
                      {jackpotProgress >= 3
                        ? `🎁 OPEN JACKPOT (+$${Math.round(2500 * questStreakMultiplier).toLocaleString()})`
                        : `${3 - jackpotProgress} More Quest${3 - jackpotProgress === 1 ? '' : 's'} to Unlock`}
                    </button>
                  </div>

                  {/* Addicting Live Events Row: 60s VIP Rush Frenzy (2x Progress & 1.5x Cash) + Mystery Neon Prize Wheel */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div className="p-2 rounded-xl bg-[#170f2e] border-2 border-cyan-400/50 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[10px] font-mono font-black uppercase text-cyan-300 flex items-center gap-1">
                          <span>⚡ 60s VIP RUSH FRENZY</span>
                          {vipRushSeconds > 0 && (
                            <span className="px-1.5 py-0.2 rounded bg-cyan-400 text-slate-950 text-[9px] animate-pulse">
                              {vipRushSeconds}s ACTIVE
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-purple-200 truncate">
                          2x Quest Progress &amp; 1.5x Cash Rewards on all tasks!
                        </div>
                      </div>
                      <button
                        onClick={handleStartVipRushFrenzy}
                        disabled={vipRushSeconds > 0}
                        className={`px-2.5 py-1.5 rounded-xl border border-[#111116] font-black text-[10px] uppercase shrink-0 cursor-pointer ${
                          vipRushSeconds > 0
                            ? 'bg-cyan-500/30 text-cyan-200 cursor-not-allowed'
                            : 'bg-gradient-to-r from-cyan-400 to-fuchsia-400 hover:brightness-110 text-slate-950 shadow'
                        }`}
                      >
                        {vipRushSeconds > 0 ? `🔥 2x Rush (${vipRushSeconds}s)` : '⚡ Trigger 2x Rush'}
                      </button>
                    </div>

                    <div className="p-2 rounded-xl bg-[#170f2e] border-2 border-fuchsia-400/50 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[10px] font-mono font-black uppercase text-fuchsia-300">
                          🎰 NEON MYSTERY LOOT ({mysterySpinsAvailable} SPIN{mysterySpinsAvailable === 1 ? '' : 'S'})
                        </div>
                        <div className="text-[10px] text-purple-200 truncate">
                          {lastMysteryPrizeText || 'Earn 1 Free Spin every 2 quests claimed!'}
                        </div>
                      </div>
                      <button
                        onClick={handleSpinMysteryLootDrop}
                        disabled={mysterySpinsAvailable <= 0}
                        className={`px-2.5 py-1.5 rounded-xl border border-[#111116] font-black text-[10px] uppercase shrink-0 cursor-pointer ${
                          mysterySpinsAvailable > 0
                            ? 'bg-gradient-to-r from-amber-400 via-pink-400 to-purple-500 hover:brightness-110 text-slate-950 shadow animate-pulse'
                            : 'bg-purple-950/70 text-purple-400 cursor-not-allowed'
                        }`}
                      >
                        {mysterySpinsAvailable > 0 ? '🎰 Spin Crate!' : 'Locked (0)'}
                      </button>
                    </div>
                  </div>

                  {/* Category Filter Pills */}
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                      {(
                        [
                          { id: 'ALL', label: `★ All Quests (${quests.length})` },
                          { id: 'VIP RUSH', label: '🍾 VIP & Whales' },
                          { id: 'CROWD HYPE', label: '🔥 Hype & Paparazzi' },
                          { id: 'DJ STUDIO', label: '🔊 DJ Overdrive' },
                          { id: 'TYCOON EMPIRE', label: '🏎️ Tycoon & Valet' },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          onClick={() => {
                            soundEngine.playClick();
                            setQuestCategoryFilter(tab.id);
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase whitespace-nowrap cursor-pointer border ${
                            questCategoryFilter === tab.id
                              ? 'bg-amber-400 text-slate-950 border-[#111116]'
                              : 'bg-[#1b1233] text-purple-200 border-purple-700/40 hover:border-amber-400/60'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    {unclaimedQuestCount > 0 && (
                      <button
                        onClick={handleClaimAllQuests}
                        className="px-3 py-1 rounded-lg bg-gradient-to-r from-amber-400 via-yellow-300 to-emerald-400 hover:brightness-110 text-slate-950 font-black text-[10px] uppercase cursor-pointer border border-[#111116] shadow"
                      >
                        ✨ Claim All Ready ({unclaimedQuestCount})
                      </button>
                    )}
                  </div>

                  {/* Escalating Club Mission Cards Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
                    {filteredQuests.map((q) => {
                      const isDone = q.currentValue >= q.targetValue;
                      const pct = Math.min(
                        100,
                        Math.round((q.currentValue / Math.max(1, q.targetValue)) * 100)
                      );
                      const boostedCash = Math.round(q.rewardCash * questStreakMultiplier);
                      const boostedXp = Math.round(q.rewardXp * questStreakMultiplier);
                      return (
                        <div
                          key={q.id}
                          className={`p-2.5 rounded-xl border-2 flex flex-col justify-between gap-1.5 transition-all ${
                            isDone
                              ? 'bg-gradient-to-br from-[#2b1d4a] via-[#1f2e3d] to-[#1d1436] border-amber-300 shadow-[0_0_15px_rgba(250,204,21,0.25)]'
                              : 'bg-[#1d1436] border-[#111116] hover:border-purple-500/60'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="text-base shrink-0">{q.badgeEmoji}</span>
                                <span className="text-xs font-black text-amber-300 truncate">
                                  {q.title}
                                </span>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <span className="px-1.5 py-0.2 rounded bg-purple-950 border border-purple-500/40 text-[9px] font-mono font-black text-fuchsia-300">
                                  TIER {q.tier} ★
                                </span>
                                <span className="text-[10px] font-mono font-bold text-cyan-300">
                                  {q.track === 'CLUB_REVENUE'
                                    ? `$${q.currentValue.toLocaleString()}/$${q.targetValue.toLocaleString()}`
                                    : `${q.currentValue}/${q.targetValue}`}
                                </span>
                              </div>
                            </div>

                            <p className="text-[11px] text-purple-200 mt-1 leading-snug">
                              {q.description}
                            </p>

                            {/* Animated Neon Progress Bar */}
                            <div className="w-full h-2 rounded-full bg-[#0a0614] border border-[#111116] overflow-hidden mt-1.5">
                              <div
                                className={`h-full rounded-full transition-all duration-300 ${
                                  isDone
                                    ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-emerald-400'
                                    : 'bg-gradient-to-r from-fuchsia-500 via-purple-500 to-cyan-400'
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-1 border-t border-purple-500/25">
                            <div className="text-[10px] font-mono font-bold text-emerald-300">
                              +${boostedCash.toLocaleString()} · +{q.rewardGems}💎 · +{boostedXp} XP
                            </div>

                            <div className="flex items-center gap-1">
                              {!isDone && (
                                <>
                                  <button
                                    onClick={() => handleQuestQuickAction(q)}
                                    className="px-2 py-1 rounded-lg bg-cyan-400/20 hover:bg-cyan-400/35 border border-cyan-400/60 text-cyan-200 text-[10px] font-black uppercase cursor-pointer"
                                    title="Perform this club action now"
                                  >
                                    {q.actionLabel}
                                  </button>
                                  <button
                                    onClick={() => {
                                      soundEngine.unlockAudio();
                                      soundEngine.playClick();
                                      setActiveChallengeQuest(q);
                                    }}
                                    className="px-1.5 py-1 rounded-lg bg-purple-900/70 hover:bg-purple-800 border border-purple-400/40 text-purple-200 text-[10px] font-black cursor-pointer"
                                    title="Play Optional Skill Mini-Game for Instant Completion"
                                  >
                                    🎮
                                  </button>
                                </>
                              )}
                              <button
                                disabled={!isDone}
                                onClick={() => handleClaimQuest(q.id)}
                                className={`px-2.5 py-1 rounded-lg border border-[#111116] text-[10px] font-black uppercase cursor-pointer ${
                                  isDone
                                    ? 'bg-gradient-to-r from-amber-400 to-emerald-400 hover:from-amber-300 hover:to-emerald-300 text-slate-950 shadow'
                                    : 'bg-purple-950/80 text-purple-400 cursor-not-allowed'
                                }`}
                              >
                                {isDone ? `🎁 Claim (${questStreakMultiplier}x)` : `${pct}%`}
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 8. SETTINGS TAB (Progression Presets + Custom Transparent PNG Sprites / Assets Uploader) */}
              {activeDockTab === 'SETTINGS' && (
                <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <button
                      onClick={() => handleLoadPreset('DIVE_BAR_LVL1')}
                      className="p-2 rounded-xl bg-[#1d1436] border-2 border-[#0D0D14] hover:border-amber-400 text-left cursor-pointer"
                    >
                      <div className="text-[10px] font-mono text-amber-300">STARTER MODE</div>
                      <div className="text-xs font-black text-white mt-0.5">Lvl 1 Dive Bar (3x3)</div>
                    </button>

                    <button
                      onClick={() => handleLoadPreset('NEON_CORNER')}
                      className="p-2 rounded-xl bg-[#1d1436] border-2 border-[#0D0D14] hover:border-cyan-400 text-left cursor-pointer"
                    >
                      <div className="text-[10px] font-mono text-cyan-300">SHOWCASE MODE</div>
                      <div className="text-xs font-black text-white mt-0.5">Nightclub City: Neon</div>
                    </button>

                    <button
                      onClick={() => handleLoadPreset('VIP_MEGA')}
                      className="p-2 rounded-xl bg-[#1d1436] border-2 border-[#0D0D14] hover:border-fuchsia-400 text-left cursor-pointer"
                    >
                      <div className="text-[10px] font-mono text-fuchsia-300">3-FLOOR EXPANSION</div>
                      <div className="text-xs font-black text-white mt-0.5">3-Floor Mega Club</div>
                    </button>

                    <button
                      onClick={() => {
                        soundEngine.playClick();
                        setDayNightOverrideHour((prev) => (prev === 0.75 ? null : 0.75));
                      }}
                      className="p-2 rounded-xl bg-[#1d1436] border-2 border-[#0D0D14] text-left cursor-pointer"
                    >
                      <div className="text-[10px] font-mono text-pink-300">
                        {dayNightReport.formattedTime} · {queueCount} IN LINE
                      </div>
                      <div className="text-xs font-black text-white mt-0.5 truncate">
                        {dayNightReport.phaseLabel}
                      </div>
                    </button>
                  </div>

                  {/* Sprites / Assets Live Transparent PNG Uploader (AssetManager) */}
                  <div className="p-2.5 rounded-xl bg-[#191130] border-2 border-[#0D0D14]">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <div className="text-xs font-black text-cyan-300 uppercase tracking-wider flex items-center gap-1.5">
                          <Upload className="w-3.5 h-3.5" />
                          <span>Sprites / Assets — Live Transparent PNG Uploader</span>
                        </div>
                        <p className="text-[10px] text-purple-200">
                          Swap in custom transparent PNGs anchored at their isometric bottom-center footprint (v{spriteAssetVersion}).
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          assetManager.clearAllSprites();
                          soundEngine.playClick();
                        }}
                        className="px-2 py-1 rounded-lg bg-rose-950 hover:bg-rose-900 border border-[#0D0D14] text-[10px] font-black text-rose-200 cursor-pointer"
                      >
                        Reset All to Vector Art
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {SPRITE_ASSET_DEFINITIONS.map((def) => {
                        const hasCustom = assetManager.hasSprite(def.key);
                        return (
                          <div
                            key={def.key}
                            className="px-2.5 py-1.5 rounded-lg bg-[#120b24] border border-purple-500/30 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="text-[11px] font-black text-white truncate">
                                {def.label}{' '}
                                <span className="font-mono text-[9px] text-cyan-300">({def.key})</span>
                              </div>
                              <div className="text-[9px] text-purple-300 truncate">
                                {hasCustom ? '✓ Custom PNG Active' : def.recommendedSize}
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <label className="px-2 py-1 rounded bg-cyan-400 hover:bg-cyan-300 border border-[#0D0D14] text-slate-950 font-black text-[10px] cursor-pointer">
                                Upload PNG
                                <input
                                  type="file"
                                  accept="image/png,image/webp,image/svg+xml"
                                  className="hidden"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) {
                                      void assetManager.uploadFile(def.key as SpriteAssetKey, file);
                                      soundEngine.playPlaceItem();
                                    }
                                  }}
                                />
                              </label>
                              {hasCustom && (
                                <button
                                  onClick={() => {
                                    assetManager.clearSprite(def.key);
                                    soundEngine.playClick();
                                  }}
                                  className="px-1.5 py-1 rounded bg-rose-900 text-white text-[9px] font-bold cursor-pointer"
                                  title="Revert to Vector Fallback"
                                >
                                  ✕
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ==================== FAR-RIGHT EDGE: COMPACT FLOATING CAMERA & BAR UTILITY PILL ==================== */}
          <div className="ml-auto flex flex-col items-center gap-1 pointer-events-auto z-30">
            <div className="flex flex-col items-center gap-1 p-1 rounded-xl bg-[#110b20]/88 backdrop-blur-md border border-white/15 shadow-lg">
              {/* Compact Bar Restock & Vibe Surge Button */}
              <button
                type="button"
                onClick={() => {
                  setDrinkServingsRemaining((s) => Math.min(120, s + 36));
                  setCash((c) => c + activeDrink.sellPrice * 3);
                  addXp(25);
                  setHypeSurgeBonus((prev) => (prev >= 120 ? 45 : 140));
                  soundEngine.playCashRegister();
                  floatingTextsRef.current.push({
                    id: `restock_${performance.now()}`,
                    text: `🍸 BAR RESTOCKED! +36 SERVINGS`,
                    floor: activeFloor,
                    gridX: 7,
                    gridY: 3.5,
                    color: '#4ade80',
                    age: 0,
                  });
                }}
                title={`Restock Bar & Surge Vibe (${drinkServingsRemaining} drinks left)`}
                className="relative w-7 h-7 rounded-lg bg-gradient-to-b from-emerald-400 to-teal-600 hover:from-emerald-300 hover:to-teal-500 text-slate-950 flex flex-col items-center justify-center cursor-pointer active:scale-95"
              >
                <span className="text-[11px] leading-none">🍸</span>
                <span className="text-[7px] font-mono font-black leading-none">{drinkServingsRemaining}</span>
              </button>

              {/* Zoom In (+) */}
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setCameraZoom((z) => Math.min(2.25, +(z + 0.18).toFixed(2)));
                }}
                className="w-7 h-6 rounded-md bg-[#241842] hover:bg-purple-700 text-white flex items-center justify-center cursor-pointer active:scale-95"
                title="Zoom In (+)"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>

              {/* Reset Camera Zoom (100%) */}
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setCameraZoom(1.0);
                  setCameraResetTick((t) => t + 1);
                }}
                className="w-7 h-5 rounded bg-[#18102e] hover:bg-purple-900 text-[8px] font-mono font-black text-cyan-300 cursor-pointer"
                title="Reset Camera Zoom & Center (100%)"
              >
                {Math.round(cameraZoom * 100)}%
              </button>

              {/* Zoom Out (-) */}
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setCameraZoom((z) => Math.max(0.45, +(z - 0.18).toFixed(2)));
                }}
                className="w-7 h-6 rounded-md bg-[#241842] hover:bg-purple-700 text-white flex items-center justify-center cursor-pointer active:scale-95"
                title="Zoom Out (-)"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>

              {/* Floor Switch (F1 / F2) */}
              <button
                type="button"
                onClick={handleFloor2Action}
                className="w-7 h-6 rounded-md bg-cyan-500/20 hover:bg-cyan-500/40 border border-cyan-400/50 text-cyan-300 flex items-center justify-center text-[9px] font-black cursor-pointer"
                title={unlockedFloors === 1 ? 'Unlock Floor 2 ($2,500)' : `Switch Floor (Currently F${activeFloor})`}
              >
                F{activeFloor}
              </button>

              {/* Fullscreen Mode Toggle */}
              <button
                type="button"
                onClick={() => void handleToggleFullscreen()}
                className={`w-7 h-6 rounded-md border flex items-center justify-center cursor-pointer ${
                  isFullscreen
                    ? 'bg-cyan-400 text-slate-950 border-white'
                    : 'bg-[#241842] hover:bg-purple-700 border-white/10 text-cyan-300'
                }`}
                title={isFullscreen ? 'Exit Fullscreen' : 'Full Screen Landscape Mode'}
              >
                {isFullscreen ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
              </button>

              {/* Cool 60FPS Zero-Heat Browser Mode Toggle */}
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setIsEcoThermalMode((e) => !e);
                }}
                className={`w-7 h-6 rounded-md border flex items-center justify-center text-[9px] font-black cursor-pointer ${
                  isEcoThermalMode
                    ? 'bg-emerald-400 text-slate-950 border-white'
                    : 'bg-[#241842] hover:bg-purple-700 border-white/10 text-emerald-300'
                }`}
                title="Toggle Cool 60FPS Mode (Prevents Any Device Heating in Browser Mode)"
              >
                ❄️
              </button>
            </div>
          </div>
        </div>

        {/* -------------------------------------------------------------------
            BOTTOM DOCK: COMPACT CENTERED FLOATING GLASS BAR
           ------------------------------------------------------------------- */}
        <div className="pointer-events-auto w-full max-w-[540px] sm:max-w-[660px] mx-auto flex items-center justify-between gap-1 px-1.5 py-1 rounded-2xl bg-[#110b20]/88 backdrop-blur-md border border-white/15 shadow-[0_6px_20px_rgba(0,0,0,0.75)]">
          <div className="flex-1 grid grid-cols-8 gap-1">
            {(
              [
                { id: 'TONIGHT', label: 'TONIGHT', icon: '🍸', grad: 'from-cyan-500 to-blue-700' },
                { id: 'DRESSING', label: 'DRESSING', icon: '👕', grad: 'from-pink-500 to-rose-700' },
                {
                  id: 'STAFF',
                  label: 'STAFF',
                  icon: '🧑‍🍳',
                  grad: 'from-purple-500 to-indigo-800',
                  badge: staffMembers.length,
                },
                { id: 'DECORATE', label: 'DECORATE', icon: '🛋️', grad: 'from-emerald-400 to-teal-700' },
                { id: 'CELEBS', label: 'CELEBS', icon: '👑', grad: 'from-amber-400 to-orange-600' },
                { id: 'PARTIES', label: 'PARTIES', icon: '🎉', grad: 'from-fuchsia-500 to-purple-800' },
                {
                  id: 'TROPHIES',
                  label: 'TROPHIES',
                  icon: '🏆',
                  grad: 'from-yellow-400 to-amber-700',
                  badge: unclaimedQuestCount > 0 ? unclaimedQuestCount : undefined,
                },
                { id: 'SETTINGS', label: 'SETTINGS', icon: '⚙️', grad: 'from-slate-500 to-slate-800' },
              ] as const
            ).map((tab) => {
              const isSelected = activeDockTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    soundEngine.playClick();
                    setActiveDockTab((curr) => {
                      const next = curr === tab.id ? null : tab.id;
                      if (next) {
                        setActiveTopLeftModal(null);
                        if (typeof window !== 'undefined' && window.innerWidth < 768) {
                          setIsMoodPanelOpen(false);
                          setIsGossipOverlayOpen(false);
                          setIsQuestTrackerMinimized(true);
                        }
                      }
                      return next;
                    });
                  }}
                  className={`relative py-1 px-0.5 rounded-xl border transition-all flex flex-col items-center justify-center cursor-pointer ${
                    isSelected
                      ? 'bg-gradient-to-b from-purple-600 to-indigo-900 border-cyan-300 -translate-y-0.5 shadow-[0_0_10px_rgba(34,211,238,0.45)]'
                      : 'bg-[#1a1130]/90 hover:bg-[#261945] border-white/10'
                  }`}
                >
                  {'badge' in tab && tab.badge !== undefined && (
                    <span className="absolute -top-1 -right-0.5 px-1 rounded-full bg-rose-500 border border-[#0D0D14] text-[7px] font-black text-white leading-tight">
                      {tab.badge}
                    </span>
                  )}
                  <div
                    className={`w-5 h-5 sm:w-6 sm:h-6 rounded-lg bg-gradient-to-b ${tab.grad} border border-black/40 flex items-center justify-center text-xs sm:text-sm shadow-inner`}
                  >
                    {tab.icon}
                  </div>
                  <span className="text-[6.5px] sm:text-[8px] font-black tracking-tight text-white mt-0.5 truncate max-w-full">
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* =====================================================================
          PERSISTENT EXTERNAL STREAMING MINI-TURNTABLE DOCK
          - Keeps <div id="neon-nights-yt-player" /> mounted at all times (required by YouTube IFrame Player API ToS)
          - State-managed minimize/collapse feature: shrinks to a compact 40x40 thumbnail & title pill when minimized to minimize screen footprint while keeping the live audio stream active
         ===================================================================== */}
      <div
        className={`fixed bottom-[76px] right-2.5 z-[60] transition-all duration-300 ${
          streamState.activeService === 'YOUTUBE' ||
          streamState.activeService === 'SPOTIFY' ||
          streamState.activeService === 'APPLE'
            ? 'opacity-100 pointer-events-auto'
            : 'opacity-0 pointer-events-none w-1 h-1 overflow-hidden'
        }`}
      >
        {isTurntableDockMinimized ? (
          /* COLLAPSED / MINIMIZED STATE: Compact 40x40 Thumbnail + Title Pill */
          <div className="flex items-center gap-2 p-1 pr-2 rounded-full bg-[#120b24]/95 backdrop-blur-md border border-cyan-400/70 shadow-[0_6px_20px_rgba(0,0,0,0.85),0_0_12px_rgba(34,211,238,0.22)] text-white">
            {/* 40x40 Track Thumbnail with Live Play/Pause Overlay */}
            <button
              type="button"
              onClick={handleTogglePauseMusic}
              title={isMusicPaused ? 'Resume Audio Stream' : 'Pause Audio Stream'}
              className="relative w-10 h-10 rounded-full overflow-hidden border-2 border-[#FF0000] shrink-0 group cursor-pointer bg-black"
            >
              <img
                src={
                  streamState.activeExternalTrack?.thumbnailUrl ||
                  (streamState.activeExternalTrack?.externalId
                    ? `https://i.ytimg.com/vi/${streamState.activeExternalTrack.externalId}/hqdefault.jpg`
                    : 'https://i.ytimg.com/vi/4xDzrJKXOOY/hqdefault.jpg')
                }
                alt={streamState.activeExternalTrack?.title || currentTrack.title}
                className={`w-10 h-10 object-cover transition-transform duration-500 ${
                  !isMusicPaused ? 'scale-105' : 'opacity-65'
                }`}
              />
              <span className="absolute inset-0 bg-black/40 group-hover:bg-black/55 flex items-center justify-center transition-colors">
                {isMusicPaused ? (
                  <Play className="w-4 h-4 text-white fill-white" />
                ) : (
                  <Pause className="w-3.5 h-3.5 text-cyan-300" />
                )}
              </span>
            </button>

            {/* Compact Title & Live Stream Status Pill */}
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setIsTurntableDockMinimized(false);
                streamingMusicManager.setYtMinimized(false);
              }}
              title="Click to Expand Video Player"
              className="flex flex-col items-start min-w-0 max-w-[118px] text-left cursor-pointer group"
            >
              <div className="flex items-center gap-1">
                <span
                  className={`px-1 py-0.2 rounded text-[7px] font-black uppercase leading-tight ${
                    streamState.activeService === 'YOUTUBE'
                      ? 'bg-[#FF0000] text-white'
                      : streamState.activeService === 'SPOTIFY'
                      ? 'bg-[#1DB954] text-slate-950'
                      : 'bg-[#FA243C] text-white'
                  }`}
                >
                  {streamState.activeService === 'YOUTUBE' ? 'YT' : streamState.activeService}
                </span>
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    !isMusicPaused ? 'bg-emerald-400 animate-ping' : 'bg-amber-400'
                  }`}
                />
                <span className="text-[8px] font-mono font-bold text-cyan-300 group-hover:underline">
                  EXPAND
                </span>
              </div>
              <span className="text-[10px] font-black text-white truncate w-full mt-0.5">
                {formatCompactStreamTitle(
                  streamState.activeExternalTrack?.title || currentTrack.title,
                  16
                )}
              </span>
            </button>

            {/* Expand & Stop Controls */}
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setIsTurntableDockMinimized(false);
                  streamingMusicManager.setYtMinimized(false);
                }}
                className="w-6 h-6 rounded-full bg-purple-900/90 hover:bg-purple-700 border border-cyan-400/50 text-[10px] font-black text-cyan-200 flex items-center justify-center cursor-pointer"
                title="Expand YouTube Player"
              >
                ⤢
              </button>
              <button
                type="button"
                onClick={() => {
                  streamingMusicManager.switchToBuiltInSynthOrUpload(false);
                  handleSelectSong(INITIAL_CLUB_SONGS[0]);
                }}
                className="w-6 h-6 rounded-full bg-rose-600/85 hover:bg-rose-500 flex items-center justify-center text-white cursor-pointer"
                title="Stop Stream & Switch to Club Synth"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          </div>
        ) : (
          /* EXPANDED STATE: Video Player with Minimize/Collapse Header */
          <div className="rounded-2xl bg-[#120b24]/98 border-2 border-cyan-400/80 shadow-[0_8px_24px_rgba(0,0,0,0.88)] overflow-hidden text-white">
            <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-[#1b1136] border-b border-purple-500/30">
              <div className="flex items-center gap-1.5 min-w-0">
                <img
                  src={
                    streamState.activeExternalTrack?.thumbnailUrl ||
                    (streamState.activeExternalTrack?.externalId
                      ? `https://i.ytimg.com/vi/${streamState.activeExternalTrack.externalId}/hqdefault.jpg`
                      : 'https://i.ytimg.com/vi/4xDzrJKXOOY/hqdefault.jpg')
                  }
                  alt=""
                  className="w-5 h-5 rounded-md object-cover border border-[#FF0000] shrink-0"
                />
                <span
                  className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase ${
                    streamState.activeService === 'YOUTUBE'
                      ? 'bg-[#FF0000] text-white'
                      : streamState.activeService === 'SPOTIFY'
                      ? 'bg-[#1DB954] text-slate-950'
                      : 'bg-[#FA243C] text-white'
                  }`}
                >
                  {streamState.activeService === 'YOUTUBE' ? 'YT' : streamState.activeService}
                </span>
                <span className="text-[10px] font-black text-white truncate max-w-[115px]">
                  {formatCompactStreamTitle(
                    streamState.activeExternalTrack?.title || currentTrack.title,
                    16
                  )}
                </span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setIsTurntableDockMinimized(true);
                    streamingMusicManager.setYtMinimized(true);
                  }}
                  className="px-2 py-0.5 rounded-md bg-purple-900 hover:bg-purple-800 border border-cyan-400/50 text-[8.5px] font-black text-cyan-300 cursor-pointer"
                  title="Collapse to 40x40 Thumbnail Pill (Keeps Audio Playing)"
                >
                  — MINIMIZE
                </button>
                <button
                  type="button"
                  onClick={() => {
                    streamingMusicManager.switchToBuiltInSynthOrUpload(false);
                    handleSelectSong(INITIAL_CLUB_SONGS[0]);
                  }}
                  className="w-5 h-5 rounded-md bg-rose-600/80 hover:bg-rose-500 flex items-center justify-center text-white cursor-pointer"
                  title="Switch back to Built-in Club Synth"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Spotify Official Embed IFrame Fallback */}
            {streamState.activeService === 'SPOTIFY' &&
              streamState.activeExternalTrack?.embedUrl && (
                <div className="w-[260px] h-[80px] bg-black">
                  <iframe
                    src={streamState.activeExternalTrack.embedUrl}
                    width="100%"
                    height="80"
                    allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                    loading="lazy"
                    title="Spotify Club Turntable"
                    className="border-0"
                  />
                </div>
              )}

            {/* Apple Music Official Embed IFrame Fallback */}
            {streamState.activeService === 'APPLE' &&
              streamState.activeExternalTrack?.embedUrl && (
                <div className="w-[260px] h-[150px] bg-black">
                  <iframe
                    src={streamState.activeExternalTrack.embedUrl}
                    width="100%"
                    height="150"
                    allow="autoplay *; encrypted-media *; fullscreen *; clipboard-write"
                    sandbox="allow-forms allow-popups allow-same-origin allow-scripts allow-storage-access-by-user-activation allow-top-navigation-by-user-activation"
                    title="Apple Music Club Turntable"
                    className="border-0"
                  />
                </div>
              )}
          </div>
        )}

        {/* Persistent YouTube IFrame Player Container (Never unmounts so audio stream stays active when collapsed to the 40x40 pill) */}
        <div
          className={`${
            streamState.activeService === 'YOUTUBE' && !isTurntableDockMinimized
              ? 'w-[240px] h-[135px] rounded-b-2xl border-x-2 border-b-2 border-cyan-400/80 shadow-[0_8px_24px_rgba(0,0,0,0.88)] -mt-1'
              : 'w-[1px] h-[1px] opacity-0 pointer-events-none'
          } bg-black overflow-hidden relative transition-all duration-200`}
        >
          <div id="neon-nights-yt-player" className="w-full h-full" />
        </div>
      </div>

      {/* =====================================================================
          BEAT & MUSIC STUDIO MODAL (CHOOSE MUSIC + 16-STEP CUSTOM BEAT MAKER)
         ===================================================================== */}
      <BeatAndMusicStudioModal
        isOpen={beatStudioModalTab !== null}
        initialTab={beatStudioModalTab || 'MUSIC'}
        songs={clubSongs}
        activeSongId={activeSong.id}
        activePattern={activePattern}
        selectedBpm={selectedBpm}
        playerLevel={level}
        onClose={() => setBeatStudioModalTab(null)}
        onSelectSong={handleSelectSong}
        onUpdatePattern={(nextPattern) => {
          setActivePattern(nextPattern);
          setSelectedBpm(nextPattern.bpm);
          soundEngine.setBpm(nextPattern.bpm);
          setCustomPatterns((prev) => ({ ...prev, [nextPattern.id]: nextPattern }));
        }}
        onSaveCustomBeatSong={(newSong, newPattern) => {
          setCustomPatterns((prev) => ({ ...prev, [newPattern.id]: newPattern }));
          setActivePattern(newPattern);
          setClubSongs((prev) => [newSong, ...prev]);
          setActiveSongId(newSong.id);
          setSelectedBpm(newSong.bpm);
          soundEngine.setBpm(newSong.bpm);
          soundEngine.setCustomAudioUrl(null);
          soundEngine.setActivePattern(newPattern);
          addXp(45);
          advanceQuestProgress('DJ_HYPE_DROP', 1);
          floatingTextsRef.current.push({
            id: `custom_beat_${performance.now()}`,
            text: `🎛️ NEW CUSTOM BEAT LIVE: ${newSong.title.toUpperCase()} (${newSong.bpm} BPM)!`,
            floor: activeFloor,
            gridX: 5,
            gridY: 0.8,
            color: '#f472b6',
            age: 0,
          });
        }}
        onUploadCustomAudioSong={(uploadedSong) => {
          setClubSongs((prev) => [uploadedSong, ...prev]);
          handleSelectSong(uploadedSong);
        }}
        onTriggerBassDrop={handleTriggerBassDrop}
      />

      {/* =====================================================================
          INTERACTIVE SKILL-BASED QUEST CHALLENGE MODAL
          (DJ Beat-Match & Drop Timing, Flair Mixology Shaker, Velvet Rope Bouncer ID Scanner, Neon Dance Grid Memory)
         ===================================================================== */}
      <InteractiveQuestChallengeModal
        quest={activeChallengeQuest}
        clubBpm={selectedBpm}
        vibePercent={vibeThermometerPercent}
        streakMultiplier={questStreakMultiplier}
        onClose={() => setActiveChallengeQuest(null)}
        onCompleteChallenge={handleCompleteInteractiveQuestChallenge}
      />
    </div>
  );
}
