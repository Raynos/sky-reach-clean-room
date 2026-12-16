export type BoardHandling = 'classic' | 'easy-catch' | 'deep-carve';

export const BOARD_HANDLING: Readonly<Record<BoardHandling, string>> = {
  classic: 'Classic',
  'easy-catch': 'Easy catch',
  'deep-carve': 'Deep carve',
};

interface BoardTune {
  turnSlow: number;
  turnFast: number;
  brake: number;
  pivotSpeed: number;
  coast: number;
  steeringGrip: number;
  speedLoss: number;
  catchFall: number;
  catchSink: number;
  catchMax: number;
  riverPull: number;
  riverRelease: number;
  hoverReach: number;
  hoverResponse: number;
}

export const BOARD_TUNES: Readonly<Record<Exclude<BoardHandling, 'classic'>, BoardTune>> = {
  'easy-catch': {
    turnSlow: 5.1, turnFast: 2.85, brake: 22, pivotSpeed: 2.3, coast: 2.2,
    steeringGrip: 12, speedLoss: 3.4, catchFall: 0.55, catchSink: 0.26, catchMax: 28,
    riverPull: 1.04, riverRelease: 0.19, hoverReach: 2.05, hoverResponse: 21,
  },
  'deep-carve': {
    turnSlow: 4.6, turnFast: 2.2, brake: 16, pivotSpeed: 3.2, coast: 4.5,
    steeringGrip: 6, speedLoss: 0.7, catchFall: 0.76, catchSink: 0.4, catchMax: 36,
    riverPull: 0.52, riverRelease: 0.1, hoverReach: 1.50, hoverResponse: 15,
  },
};
