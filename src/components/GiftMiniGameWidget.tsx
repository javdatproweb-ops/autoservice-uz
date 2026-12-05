import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Gauge,
  Play,
  RotateCcw,
  Trophy,
  X,
} from 'lucide-react';

export interface WonDiscount {
  percent: number;
  code: string;
  score: number;
}

interface DiscountTier {
  minScore: number;
  percent: number;
  code: string;
}

const DISCOUNT_LADDER: DiscountTier[] = [
  { minScore: 100000, percent: 100, code: 'USTA100' },
  { minScore: 85000, percent: 90, code: 'USTA90' },
  { minScore: 70000, percent: 75, code: 'USTA75' },
  { minScore: 50000, percent: 60, code: 'USTA60' },
  { minScore: 35000, percent: 45, code: 'USTA45' },
  { minScore: 20000, percent: 30, code: 'USTA30' },
  { minScore: 10000, percent: 20, code: 'USTA20' },
  { minScore: 5000, percent: 15, code: 'USTA15' },
  { minScore: 2000, percent: 10, code: 'USTA10' },
  { minScore: 1000, percent: 5, code: 'USTA5' },
];

const ASCENDING_TIERS = [...DISCOUNT_LADDER].reverse();

interface GiftMiniGameWidgetProps {
  compactInTma?: boolean;
  onApplyDiscount?: (discount: WonDiscount) => void;
}

interface Obstacle {
  id: number;
  lane: number;
  x: number;
  targetLane: number;
  willSwitchAtY: number | null;
  switched: boolean;
  y: number;
  extraSpeed: number;
  kind: 'cone' | 'barrier' | 'barrel' | 'traffic';
  passed: boolean;
}

const CANVAS_WIDTH = 344;
const CANVAS_HEIGHT = 450;
const LANE_COUNT = 4;
const ROAD_LEFT = 24;
const ROAD_WIDTH = CANVAS_WIDTH - ROAD_LEFT * 2;
const LANE_WIDTH = ROAD_WIDTH / LANE_COUNT;
const CAR_WIDTH = 34;
const CAR_HEIGHT = 60;
const CAR_Y = CANVAS_HEIGHT - 88;

function laneCenterX(lane: number): number {
  return ROAD_LEFT + LANE_WIDTH * (lane + 0.5);
}

function evaluateDiscount(score: number): {
  current: WonDiscount;
  nextTier: DiscountTier | null;
} {
  const matched = DISCOUNT_LADDER.find((t) => score >= t.minScore);
  const current: WonDiscount = matched
    ? { percent: matched.percent, code: matched.code, score }
    : { percent: 0, code: '', score };

  const nextTier = ASCENDING_TIERS.find((t) => t.minScore > score) ?? null;
  return { current, nextTier };
}

function formatPoints(val: number): string {
  return Math.round(val)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

function GiftBoxIllustration() {
  return (
    <svg
      viewBox="0 0 56 56"
      className="w-11 h-11 shrink-0 drop-shadow-sm"
      fill="none"
      aria-hidden="true"
    >
      <rect x="8" y="22" width="40" height="26" rx="5" fill="#0B57D0" />
      <rect x="6" y="15" width="44" height="9" rx="3.5" fill="#2563EB" />
      <rect x="24" y="15" width="8" height="33" fill="#FACC15" />
      <rect x="8" y="29" width="40" height="6" fill="#EAB308" />
      <path
        d="M28 15C24 8 15 8 16 13.5C16.8 16.5 23 15.5 28 15Z"
        fill="#FACC15"
        stroke="#CA8A04"
        strokeWidth="1.2"
      />
      <path
        d="M28 15C32 8 41 8 40 13.5C39.2 16.5 33 15.5 28 15Z"
        fill="#FACC15"
        stroke="#CA8A04"
        strokeWidth="1.2"
      />
      <circle cx="28" cy="14.5" r="3" fill="#CA8A04" />
    </svg>
  );
}

export function GiftMiniGameWidget({
  compactInTma = false,
  onApplyDiscount,
}: GiftMiniGameWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [phase, setPhase] = useState<'idle' | 'playing' | 'gameover'>('idle');
  const [score, setScore] = useState(0);
  const [speedTier, setSpeedTier] = useState(1);
  const [speedKmh, setSpeedKmh] = useState(80);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [wonDiscount, setWonDiscount] = useState<WonDiscount | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);

  const gameStateRef = useRef<{
    running: boolean;
    targetLane: number;
    carX: number;
    roadOffset: number;
    scoreFloat: number;
    elapsedMs: number;
    spawnTimerMs: number;
    nextObstacleId: number;
    obstacles: Obstacle[];
    lastTimestamp: number;
  }>({
    running: false,
    targetLane: 1,
    carX: laneCenterX(1),
    roadOffset: 0,
    scoreFloat: 0,
    elapsedMs: 0,
    spawnTimerMs: 0,
    nextObstacleId: 1,
    obstacles: [],
    lastTimestamp: 0,
  });

  const stopLoop = useCallback(() => {
    gameStateRef.current.running = false;
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const moveLane = useCallback((delta: -1 | 1) => {
    const st = gameStateRef.current;
    if (!st.running) return;
    st.targetLane = Math.max(0, Math.min(LANE_COUNT - 1, st.targetLane + delta));
  }, []);

  const finishGame = useCallback(
    (finalScore: number) => {
      stopLoop();
      const { current } = evaluateDiscount(finalScore);
      setScore(finalScore);
      setWonDiscount(current);
      setPhase('gameover');
    },
    [stopLoop],
  );

  const drawScene = useCallback(
    (ctx: CanvasRenderingContext2D, currentTier: number) => {
      const st = gameStateRef.current;

      // Темная обочина
      ctx.fillStyle = '#090d16';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Четырехполосный асфальт
      ctx.fillStyle = '#1b2432';
      ctx.fillRect(ROAD_LEFT, 0, ROAD_WIDTH, CANVAS_HEIGHT);

      // Скоростные поребрики
      const curbStripe = 24;
      for (
        let y = -curbStripe * 2;
        y < CANVAS_HEIGHT + curbStripe;
        y += curbStripe
      ) {
        const drawY = y + (st.roadOffset % (curbStripe * 2));
        const isPrimary = Math.floor((y + 240) / curbStripe) % 2 === 0;
        ctx.fillStyle = isPrimary ? '#dc2626' : '#f1f5f9';
        ctx.fillRect(ROAD_LEFT - 6, drawY, 6, curbStripe);
        ctx.fillRect(ROAD_LEFT + ROAD_WIDTH, drawY, 6, curbStripe);
      }

      // Разметка 4 полос
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.5)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([20, 18]);
      ctx.lineDashOffset = -st.roadOffset;
      for (let i = 1; i < LANE_COUNT; i += 1) {
        const x = ROAD_LEFT + LANE_WIDTH * i;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, CANVAS_HEIGHT);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Линии встречного ветра при высоких скоростях
      if (currentTier >= 2) {
        ctx.strokeStyle = 'rgba(147, 197, 253, 0.16)';
        ctx.lineWidth = 1.5;
        for (let i = 0; i < currentTier * 2; i += 1) {
          const lx = ROAD_LEFT + ((i * 67 + Math.floor(st.roadOffset)) % ROAD_WIDTH);
          const ly = (i * 97 + st.roadOffset * 1.4) % CANVAS_HEIGHT;
          ctx.beginPath();
          ctx.moveTo(lx, ly);
          ctx.lineTo(lx, ly + 26);
          ctx.stroke();
        }
      }

      // Отрисовка препятствий и перестраивающихся машин
      for (const obs of st.obstacles) {
        const cx = obs.x;
        if (obs.kind === 'cone') {
          ctx.fillStyle = '#ea580c';
          ctx.beginPath();
          ctx.moveTo(cx, obs.y - 16);
          ctx.lineTo(cx + 14, obs.y + 15);
          ctx.lineTo(cx - 14, obs.y + 15);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(cx - 8, obs.y - 2, 16, 5);
        } else if (obs.kind === 'barrier') {
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(cx - 22, obs.y - 11, 44, 22);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(cx - 14, obs.y - 11, 9, 22);
          ctx.fillRect(cx + 5, obs.y - 11, 9, 22);
        } else if (obs.kind === 'barrel') {
          ctx.fillStyle = '#dc2626';
          ctx.beginPath();
          ctx.arc(cx, obs.y, 15, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 2;
          ctx.stroke();
        } else {
          // Машина попутного трафика (может перестраиваться с поворотником)
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.roundRect(cx - 16, obs.y - 26, 32, 52, 8);
          ctx.fill();
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(cx - 12, obs.y - 14, 24, 13);
          ctx.fillRect(cx - 11, obs.y + 8, 22, 9);

          // Мигающий поворотник перед маневром
          if (obs.willSwitchAtY !== null && Math.floor(st.elapsedMs / 120) % 2 === 0) {
            ctx.fillStyle = '#fde047';
            const blinkX = obs.targetLane > obs.lane ? cx + 14 : cx - 18;
            ctx.fillRect(blinkX, obs.y - 22, 4, 7);
          }
        }
      }

      // Свет фар игрока
      const carX = st.carX;
      const beamGrad = ctx.createLinearGradient(carX, CAR_Y, carX, CAR_Y - 88);
      beamGrad.addColorStop(0, 'rgba(147, 197, 253, 0.36)');
      beamGrad.addColorStop(1, 'rgba(147, 197, 253, 0)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(carX - 12, CAR_Y + 4);
      ctx.lineTo(carX - 26, CAR_Y - 85);
      ctx.lineTo(carX + 26, CAR_Y - 85);
      ctx.lineTo(carX + 12, CAR_Y + 4);
      ctx.closePath();
      ctx.fill();

      // Колеса машины игрока
      ctx.fillStyle = '#05080f';
      ctx.fillRect(carX - CAR_WIDTH / 2 - 3, CAR_Y + 7, 4, 13);
      ctx.fillRect(carX + CAR_WIDTH / 2 - 1, CAR_Y + 7, 4, 13);
      ctx.fillRect(carX - CAR_WIDTH / 2 - 3, CAR_Y + CAR_HEIGHT - 20, 4, 13);
      ctx.fillRect(carX + CAR_WIDTH / 2 - 1, CAR_Y + CAR_HEIGHT - 20, 4, 13);

      // Кузов машины игрока
      ctx.fillStyle = currentTier >= 4 ? '#facc15' : currentTier >= 2 ? '#3b82f6' : '#f8fafc';
      ctx.beginPath();
      ctx.roundRect(carX - CAR_WIDTH / 2, CAR_Y, CAR_WIDTH, CAR_HEIGHT, 9);
      ctx.fill();

      ctx.fillStyle = '#0b57d0';
      ctx.fillRect(carX - 3.5, CAR_Y + 4, 7, CAR_HEIGHT - 8);

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(carX - 12, CAR_Y + 13, 24, 14, 3);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(carX - 11, CAR_Y + 39, 22, 10, 3);
      ctx.fill();

      ctx.fillStyle = '#fef08a';
      ctx.fillRect(carX - 13, CAR_Y + 1, 7, 3.5);
      ctx.fillRect(carX + 6, CAR_Y + 1, 7, 3.5);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(carX - 13, CAR_Y + CAR_HEIGHT - 4, 7, 3);
      ctx.fillRect(carX + 6, CAR_Y + CAR_HEIGHT - 4, 7, 3);
    },
    [],
  );

  const startGame = useCallback(() => {
    stopLoop();
    setScore(0);
    setSpeedTier(1);
    setSpeedKmh(80);
    setElapsedSec(0);
    setWonDiscount(null);
    setCopiedCode(false);
    setPhase('playing');

    const st = gameStateRef.current;
    st.running = true;
    st.targetLane = 1;
    st.carX = laneCenterX(1);
    st.roadOffset = 0;
    st.scoreFloat = 0;
    st.elapsedMs = 0;
    st.spawnTimerMs = 280;
    st.nextObstacleId = 1;
    st.obstacles = [];
    st.lastTimestamp = performance.now();

    const tick = (now: number) => {
      if (!st.running) return;
      const dtMs = Math.min(48, Math.max(8, now - st.lastTimestamp));
      st.lastTimestamp = now;
      st.elapsedMs += dtMs;

      // Каждые 5 секунд резкий прирост скорости и сложности
      const seconds = Math.floor(st.elapsedMs / 1000);
      const tier = 1 + Math.floor(st.elapsedMs / 5000);
      const speedPxPerSec = 295 + (tier - 1) * 74;

      setElapsedSec(seconds);
      setSpeedTier(tier);
      setSpeedKmh(80 + (tier - 1) * 25);

      const desiredX = laneCenterX(st.targetLane);
      st.carX += (desiredX - st.carX) * Math.min(1, (dtMs / 1000) * 16);

      const moveDelta = (speedPxPerSec * dtMs) / 1000;
      st.roadOffset += moveDelta;

      // Начисление очков растет с уровнем скорости, но до 1 000 нужно реально выживать и маневрировать
      st.scoreFloat += (dtMs / 1000) * (42 + (tier - 1) * 26);

      // Плотный спавн препятствий (перекрывает до 3 из 4 полос одновременно)
      st.spawnTimerMs -= dtMs;
      if (st.spawnTimerMs <= 0) {
        const spawnInterval = Math.max(260, 740 - (tier - 1) * 68);
        st.spawnTimerMs = spawnInterval;

        const allLanes = [0, 1, 2, 3];
        // Выбираем сколько полос перекрыть в этой волне (1, 2 или сразу 3 из 4!)
        const roll = Math.random();
        let blockedCount = 1;
        if (tier >= 3 && roll < 0.45) {
          blockedCount = 3;
        } else if (roll < 0.72) {
          blockedCount = 2;
        }

        const shuffled = [...allLanes].sort(() => Math.random() - 0.5);
        const chosenLanes = shuffled.slice(0, blockedCount);
        const safeLane = shuffled[blockedCount];

        const kinds: Array<Obstacle['kind']> = [
          'cone',
          'barrier',
          'barrel',
          'traffic',
        ];

        for (let idx = 0; idx < chosenLanes.length; idx += 1) {
          const lane = chosenLanes[idx];
          const kind = kinds[Math.floor(Math.random() * kinds.length)];
          let targetLane = lane;
          let willSwitchAtY: number | null = null;

          // Начиная со 2 уровня машины трафика могут внезапно перестраиваться, не закрывая единственную безопасную полосу
          if (kind === 'traffic' && tier >= 2 && idx === 0 && Math.random() < 0.45) {
            const candidate = lane < 2 ? lane + 1 : lane - 1;
            if (candidate !== safeLane && !chosenLanes.includes(candidate)) {
              targetLane = candidate;
              willSwitchAtY = 95 + Math.random() * 85;
            }
          }

          st.obstacles.push({
            id: st.nextObstacleId++,
            lane,
            x: laneCenterX(lane),
            targetLane,
            willSwitchAtY,
            switched: false,
            y: -34 - idx * 14,
            extraSpeed: kind === 'traffic' ? 55 + tier * 12 : 0,
            kind,
            passed: false,
          });
        }
      }

      const nextObstacles: Obstacle[] = [];
      for (const obs of st.obstacles) {
        obs.y += moveDelta + (obs.extraSpeed * dtMs) / 1000;

        if (obs.willSwitchAtY !== null && obs.y >= obs.willSwitchAtY) {
          obs.switched = true;
          const targetX = laneCenterX(obs.targetLane);
          obs.x += (targetX - obs.x) * Math.min(1, (dtMs / 1000) * 9);
        }

        const hitHalfWidth = obs.kind === 'barrier' ? 24 : 21;
        const hitHalfHeight = obs.kind === 'traffic' ? 24 : 14;
        const dx = Math.abs(st.carX - obs.x);
        const carTop = CAR_Y + 5;
        const carBottom = CAR_Y + CAR_HEIGHT - 5;

        if (
          dx < hitHalfWidth &&
          obs.y + hitHalfHeight > carTop &&
          obs.y - hitHalfHeight < carBottom
        ) {
          const finalScore = Math.round(st.scoreFloat);
          const ctx = canvasRef.current?.getContext('2d');
          if (ctx) drawScene(ctx, tier);
          finishGame(finalScore);
          return;
        }

        if (!obs.passed && obs.y > CAR_Y + CAR_HEIGHT) {
          obs.passed = true;
          // Бонус за объезд препятствия (выше при близком разъезде)
          const nearMiss = dx < LANE_WIDTH * 1.15 ? 35 : 20;
          st.scoreFloat += nearMiss + tier * 6;
        }

        if (obs.y < CANVAS_HEIGHT + 50) {
          nextObstacles.push(obs);
        }
      }
      st.obstacles = nextObstacles;

      const roundedScore = Math.round(st.scoreFloat);
      setScore(roundedScore);

      const ctx = canvasRef.current?.getContext('2d');
      if (ctx) {
        drawScene(ctx, tier);
      }

      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
  }, [drawScene, finishGame, stopLoop]);

  useEffect(() => {
    if (!isOpen) {
      stopLoop();
      return;
    }
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx && phase === 'idle') {
      drawScene(ctx, 1);
    }
  }, [drawScene, isOpen, phase, stopLoop]);

  useEffect(() => {
    if (!isOpen || phase !== 'playing') return;

    function onKeyDown(e: KeyboardEvent) {
      if (
        e.key === 'ArrowLeft' ||
        e.key === 'a' ||
        e.key === 'A' ||
        e.key === 'ф' ||
        e.key === 'Ф'
      ) {
        e.preventDefault();
        moveLane(-1);
      } else if (
        e.key === 'ArrowRight' ||
        e.key === 'd' ||
        e.key === 'D' ||
        e.key === 'в' ||
        e.key === 'В'
      ) {
        e.preventDefault();
        moveLane(1);
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, moveLane, phase]);

  useEffect(() => {
    return () => stopLoop();
  }, [stopLoop]);

  async function handleCopyPromo() {
    if (!wonDiscount || !wonDiscount.code) return;
    try {
      await navigator.clipboard.writeText(wonDiscount.code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2200);
    } catch {
      // ignore clipboard restriction
    }
  }

  function handleApplyToBooking() {
    if (!wonDiscount || wonDiscount.percent <= 0) return;
    onApplyDiscount?.(wonDiscount);
    setIsOpen(false);
    if (!compactInTma) {
      window.setTimeout(() => {
        document
          .getElementById('booking')
          ?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
    }
  }

  const liveEval = evaluateDiscount(score);
  const gameOverEval = wonDiscount ? evaluateDiscount(wonDiscount.score) : null;

  return (
    <>
      {/* Фиксированная кнопка-картинка с подарком */}
      <motion.button
        type="button"
        data-testid="gift-game-trigger"
        onClick={() => setIsOpen(true)}
        whileHover={{ scale: 1.04, y: -2 }}
        whileTap={{ scale: 0.96 }}
        aria-label="Открыть мини-игру и выиграть скидку до 100%"
        className={
          compactInTma
            ? 'fixed bottom-20 right-4 z-40 flex items-center gap-2 pl-2 pr-3.5 py-1.5 rounded-2xl bg-[#10151c] text-white border border-[#facc15]/60 shadow-xl cursor-pointer'
            : 'fixed bottom-5 left-5 z-50 flex items-center gap-2.5 pl-2.5 pr-4 py-2 rounded-2xl bg-[#10151c] hover:bg-[#17202b] text-white border border-[#facc15]/60 shadow-[0_14px_34px_rgba(15,23,42,0.35)] cursor-pointer transition-colors'
        }
      >
        <motion.div
          animate={{ rotate: [0, -6, 6, -3, 0] }}
          transition={{ repeat: Infinity, repeatDelay: 3.5, duration: 0.7 }}
        >
          <GiftBoxIllustration />
        </motion.div>
        <div className="text-left">
          <span className="font-display text-xs font-bold text-[#fde047] block leading-tight">
            Подарок от СТО
          </span>
          <span className="text-[11px] text-[#e2e8f0] block mt-0.5">
            Скидка от 5% до 100%
          </span>
        </div>
      </motion.button>

      {/* Модальное окно хардкорной аркадной гонки */}
      <AnimatePresence>
        {isOpen ? (
          <motion.div
            key="gift-game-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 16 }}
              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              data-testid="minigame-modal"
              className="w-full max-w-[404px] bg-[#10151c] text-white border border-[#2a394c] rounded-2xl overflow-hidden shadow-2xl"
            >
              {/* Шапка мини-игры */}
              <div className="px-4 py-3 bg-[#161e29] border-b border-[#253346] flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-xs sm:text-sm font-bold text-white">
                    Экстрим-трасса USTA AUTO
                  </h3>
                  <p className="text-[11px] text-[#94a3b8]">
                    4 полосы, ускорение каждые 5 сек. Рекорд 100 000 = скидка 100%!
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="minigame-close-btn"
                  onClick={() => setIsOpen(false)}
                  aria-label="Закрыть мини-игру"
                  className="p-1.5 rounded-lg bg-[#1e293b] text-[#cbd5e1] hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Приборная панель очков, скорости и цели */}
              <div className="px-4 py-2.5 bg-[#0d131a] border-b border-[#1e293b] space-y-2">
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="bg-[#161e29] rounded-lg py-1.5 px-2">
                    <span className="text-[10px] text-[#94a3b8] block">Очки</span>
                    <span
                      data-testid="minigame-score"
                      className="font-bold text-sm text-[#fde047]"
                    >
                      {formatPoints(score)}
                    </span>
                  </div>
                  <div className="bg-[#161e29] rounded-lg py-1.5 px-2">
                    <span className="text-[10px] text-[#94a3b8] block">
                      Скорость ({elapsedSec} с)
                    </span>
                    <span
                      data-testid="minigame-speed-tier"
                      className="font-bold text-sm text-[#60a5fa] inline-flex items-center justify-center gap-1"
                    >
                      <Gauge className="w-3.5 h-3.5" />
                      {speedKmh} км/ч (x{speedTier})
                    </span>
                  </div>
                  <div className="bg-[#161e29] rounded-lg py-1.5 px-2">
                    <span className="text-[10px] text-[#94a3b8] block">
                      Ваша скидка
                    </span>
                    <span className="font-bold text-sm text-[#86efac]">
                      {liveEval.current.percent}%
                    </span>
                  </div>
                </div>

                {liveEval.nextTier ? (
                  <div className="text-[11px] text-[#94a3b8] flex items-center justify-between px-1">
                    <span>
                      Следующий порог: <b className="text-white">{liveEval.nextTier.percent}%</b>
                    </span>
                    <span>
                      Цель: <b className="text-[#fde047]">{formatPoints(liveEval.nextTier.minScore)}</b> очк.
                    </span>
                  </div>
                ) : (
                  <div className="text-[11px] text-[#86efac] font-semibold text-center">
                    Достигнута максимальная скидка 100%!
                  </div>
                )}
              </div>

              {/* Игровое полотно */}
              <div className="relative flex justify-center bg-[#090d14] py-2.5">
                <canvas
                  ref={canvasRef}
                  width={CANVAS_WIDTH}
                  height={CANVAS_HEIGHT}
                  onClick={(e) => {
                    if (phase !== 'playing') return;
                    const rect = e.currentTarget.getBoundingClientRect();
                    const clickX = e.clientX - rect.left;
                    moveLane(clickX < rect.width / 2 ? -1 : 1);
                  }}
                  className="rounded-xl border border-[#243244] cursor-pointer touch-manipulation"
                />

                {/* Стартовый экран с полной таблицей порогов */}
                {phase === 'idle' ? (
                  <div className="absolute inset-2.5 rounded-xl bg-[#0d131a]/94 flex flex-col items-center justify-between p-4 text-center">
                    <div className="space-y-1.5 flex flex-col items-center">
                      <GiftBoxIllustration />
                      <h4 className="text-sm sm:text-base font-bold text-white font-sans tracking-normal">
                        Наберите от 1 000 до 100 000 очков
                      </h4>
                      <p className="text-[11px] text-[#cbd5e1] leading-snug">
                        Остерегайтесь перестраивающихся машин с поворотниками! Каждые 5 секунд поток ускоряется.
                      </p>
                    </div>

                    <div className="w-full bg-[#161e29] border border-[#253346] rounded-xl p-2.5 text-[11px] grid grid-cols-2 gap-x-4 gap-y-1 text-left my-2">
                      {ASCENDING_TIERS.map((tier) => (
                        <div
                          key={tier.minScore}
                          className="flex items-center justify-between border-b border-white/5 pb-0.5"
                        >
                          <span className="text-[#94a3b8]">
                            {formatPoints(tier.minScore)}
                          </span>
                          <span
                            className={`font-bold ${
                              tier.percent === 100
                                ? 'text-[#fde047]'
                                : tier.percent >= 30
                                  ? 'text-[#86efac]'
                                  : 'text-white'
                            }`}
                          >
                            {tier.percent}%
                          </span>
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      data-testid="minigame-start-btn"
                      onClick={startGame}
                      className="w-full py-3 rounded-xl bg-[#0b57d0] hover:bg-[#2563eb] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      Старт заезда
                    </button>
                  </div>
                ) : null}

                {/* Экран завершения заезда */}
                {phase === 'gameover' && wonDiscount && gameOverEval ? (
                  <div
                    data-testid="minigame-gameover"
                    className="absolute inset-2.5 rounded-xl bg-[#0d131a]/95 flex flex-col items-center justify-center p-5 text-center space-y-3.5"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-[#172554] border border-[#3b82f6]/40 flex items-center justify-center text-[#fde047]">
                      <Trophy className="w-6 h-6" />
                    </div>

                    <div>
                      <p className="text-xs text-[#94a3b8]">
                        Ваш счет: <b className="text-white">{formatPoints(wonDiscount.score)}</b> очков
                      </p>
                      <h4
                        data-testid="minigame-discount-badge"
                        className="text-xl font-bold text-[#fde047] mt-1 font-sans tracking-normal"
                      >
                        {wonDiscount.percent > 0
                          ? `Ваша скидка: ${wonDiscount.percent}%`
                          : 'Скидка: 0% (нужно от 1 000 очков)'}
                      </h4>
                      {gameOverEval.nextTier ? (
                        <p className="text-xs text-[#cbd5e1] mt-1">
                          До скидки {gameOverEval.nextTier.percent}% не хватило{' '}
                          {formatPoints(
                            gameOverEval.nextTier.minScore - wonDiscount.score,
                          )}{' '}
                          очков
                        </p>
                      ) : (
                        <p className="text-xs text-[#86efac] mt-1">
                          Абсолютный рекорд! Бесплатное обслуживание 100%!
                        </p>
                      )}
                    </div>

                    {wonDiscount.percent > 0 ? (
                      <div className="w-full bg-[#161e29] border border-[#2b394a] rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2">
                        <div className="text-left">
                          <span className="text-[10px] text-[#94a3b8] block">
                            Промокод СТО
                          </span>
                          <span className="font-mono text-sm font-bold text-white">
                            {wonDiscount.code}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleCopyPromo()}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#243244] hover:bg-[#334155] text-xs font-semibold cursor-pointer"
                        >
                          {copiedCode ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[#86efac]" />
                              <span>Скопировано</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Копировать</span>
                            </>
                          )}
                        </button>
                      </div>
                    ) : null}

                    <div className="w-full grid grid-cols-1 gap-2 pt-1">
                      {wonDiscount.percent > 0 ? (
                        <button
                          type="button"
                          data-testid="minigame-apply-discount-btn"
                          onClick={handleApplyToBooking}
                          className="w-full py-2.5 rounded-xl bg-[#15803d] hover:bg-[#16a34a] text-white text-xs sm:text-sm font-semibold cursor-pointer"
                        >
                          Применить скидку {wonDiscount.percent}% к записи на СТО
                        </button>
                      ) : null}

                      <button
                        type="button"
                        data-testid="minigame-retry-btn"
                        onClick={startGame}
                        className="w-full py-2.5 rounded-xl bg-[#0b57d0] hover:bg-[#2563eb] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        {wonDiscount.percent > 0
                          ? 'Попробовать выбить скидку еще выше'
                          : 'Заехать еще раз за скидкой'}
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>

              {/* Экранные педали перестроения */}
              <div className="px-4 py-3 bg-[#161e29] border-t border-[#253346] grid grid-cols-2 gap-3">
                <button
                  type="button"
                  data-testid="minigame-left-btn"
                  onClick={() => moveLane(-1)}
                  disabled={phase !== 'playing'}
                  className="py-2.5 rounded-xl bg-[#1e293b] hover:bg-[#2b394a] active:bg-[#0b57d0] disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Влево
                </button>
                <button
                  type="button"
                  data-testid="minigame-right-btn"
                  onClick={() => moveLane(1)}
                  disabled={phase !== 'playing'}
                  className="py-2.5 rounded-xl bg-[#1e293b] hover:bg-[#2b394a] active:bg-[#0b57d0] disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  Вправо
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
