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
  percent: 5 | 10 | 15;
  code: string;
  score: number;
}

interface GiftMiniGameWidgetProps {
  compactInTma?: boolean;
  onApplyDiscount?: (discount: WonDiscount) => void;
}

interface Obstacle {
  id: number;
  lane: 0 | 1 | 2;
  y: number;
  kind: 'cone' | 'barrier' | 'barrel';
  passed: boolean;
}

const CANVAS_WIDTH = 330;
const CANVAS_HEIGHT = 440;
const LANE_COUNT = 3;
const ROAD_LEFT = 36;
const ROAD_WIDTH = CANVAS_WIDTH - ROAD_LEFT * 2;
const LANE_WIDTH = ROAD_WIDTH / LANE_COUNT;
const CAR_WIDTH = 40;
const CAR_HEIGHT = 68;
const CAR_Y = CANVAS_HEIGHT - 94;

function calculateDiscountByScore(score: number): WonDiscount {
  if (score >= 350) {
    return { percent: 15, code: 'USTA15', score };
  }
  if (score >= 150) {
    return { percent: 10, code: 'USTA10', score };
  }
  return { percent: 5, code: 'USTA5', score };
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
  const [speedKmh, setSpeedKmh] = useState(65);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [wonDiscount, setWonDiscount] = useState<WonDiscount | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);

  const gameStateRef = useRef<{
    running: boolean;
    targetLane: 0 | 1 | 2;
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
    carX: ROAD_LEFT + LANE_WIDTH * 1.5,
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
    const next = Math.max(0, Math.min(2, st.targetLane + delta)) as 0 | 1 | 2;
    st.targetLane = next;
  }, []);

  const finishGame = useCallback(
    (finalScore: number) => {
      stopLoop();
      const reward = calculateDiscountByScore(finalScore);
      setScore(finalScore);
      setWonDiscount(reward);
      setPhase('gameover');
    },
    [stopLoop],
  );

  const drawScene = useCallback(
    (ctx: CanvasRenderingContext2D, currentTier: number) => {
      const st = gameStateRef.current;

      // Обочина
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Полотно дороги
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(ROAD_LEFT, 0, ROAD_WIDTH, CANVAS_HEIGHT);

      // Красно-белые поребрики по краям трассы
      const curbStripe = 28;
      for (let y = -curbStripe * 2; y < CANVAS_HEIGHT + curbStripe; y += curbStripe) {
        const drawY = y + (st.roadOffset % (curbStripe * 2));
        const isPrimary = Math.floor((y + 200) / curbStripe) % 2 === 0;
        ctx.fillStyle = isPrimary ? '#dc2626' : '#f8fafc';
        ctx.fillRect(ROAD_LEFT - 7, drawY, 7, curbStripe);
        ctx.fillRect(ROAD_LEFT + ROAD_WIDTH, drawY, 7, curbStripe);
      }

      // Прерывистая разметка полос
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
      ctx.lineWidth = 3;
      ctx.setLineDash([22, 20]);
      ctx.lineDashOffset = -st.roadOffset;
      for (let i = 1; i < LANE_COUNT; i += 1) {
        const x = ROAD_LEFT + LANE_WIDTH * i;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, CANVAS_HEIGHT);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Препятствия
      for (const obs of st.obstacles) {
        const centerX = ROAD_LEFT + LANE_WIDTH * (obs.lane + 0.5);
        if (obs.kind === 'cone') {
          ctx.fillStyle = '#ea580c';
          ctx.beginPath();
          ctx.moveTo(centerX, obs.y - 18);
          ctx.lineTo(centerX + 16, obs.y + 16);
          ctx.lineTo(centerX - 16, obs.y + 16);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = '#ffffff';
          ctx.fillRect(centerX - 9, obs.y - 2, 18, 6);
        } else if (obs.kind === 'barrier') {
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(centerX - 24, obs.y - 12, 48, 24);
          ctx.fillStyle = '#111827';
          ctx.fillRect(centerX - 16, obs.y - 12, 10, 24);
          ctx.fillRect(centerX + 6, obs.y - 12, 10, 24);
        } else {
          // Бочка масла
          ctx.fillStyle = '#dc2626';
          ctx.beginPath();
          ctx.arc(centerX, obs.y, 17, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }
      }

      // Свет фар автомобиля
      const carX = st.carX;
      const beamGrad = ctx.createLinearGradient(carX, CAR_Y, carX, CAR_Y - 95);
      beamGrad.addColorStop(0, 'rgba(147, 197, 253, 0.34)');
      beamGrad.addColorStop(1, 'rgba(147, 197, 253, 0)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(carX - 14, CAR_Y + 4);
      ctx.lineTo(carX - 30, CAR_Y - 90);
      ctx.lineTo(carX + 30, CAR_Y - 90);
      ctx.lineTo(carX + 14, CAR_Y + 4);
      ctx.closePath();
      ctx.fill();

      // Колеса машины
      ctx.fillStyle = '#090d16';
      ctx.fillRect(carX - CAR_WIDTH / 2 - 3, CAR_Y + 8, 5, 15);
      ctx.fillRect(carX + CAR_WIDTH / 2 - 2, CAR_Y + 8, 5, 15);
      ctx.fillRect(carX - CAR_WIDTH / 2 - 3, CAR_Y + CAR_HEIGHT - 23, 5, 15);
      ctx.fillRect(carX + CAR_WIDTH / 2 - 2, CAR_Y + CAR_HEIGHT - 23, 5, 15);

      // Кузов автомобиля (вид сверху)
      ctx.fillStyle = currentTier >= 3 ? '#2563eb' : '#f8fafc';
      ctx.beginPath();
      ctx.roundRect(
        carX - CAR_WIDTH / 2,
        CAR_Y,
        CAR_WIDTH,
        CAR_HEIGHT,
        10,
      );
      ctx.fill();

      // Полоса на капоте и крыше
      ctx.fillStyle = currentTier >= 3 ? '#93c5fd' : '#0b57d0';
      ctx.fillRect(carX - 4, CAR_Y + 4, 8, CAR_HEIGHT - 8);

      // Лобовое и заднее стекло
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(carX - 14, CAR_Y + 15, 28, 16, 4);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(carX - 13, CAR_Y + 44, 26, 11, 3);
      ctx.fill();

      // Передние фары и стоп-сигналы
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(carX - 15, CAR_Y + 1, 8, 4);
      ctx.fillRect(carX + 7, CAR_Y + 1, 8, 4);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(carX - 15, CAR_Y + CAR_HEIGHT - 4, 8, 3);
      ctx.fillRect(carX + 7, CAR_Y + CAR_HEIGHT - 4, 8, 3);
    },
    [],
  );

  const startGame = useCallback(() => {
    stopLoop();
    setScore(0);
    setSpeedTier(1);
    setSpeedKmh(65);
    setElapsedSec(0);
    setWonDiscount(null);
    setCopiedCode(false);
    setPhase('playing');

    const st = gameStateRef.current;
    st.running = true;
    st.targetLane = 1;
    st.carX = ROAD_LEFT + LANE_WIDTH * 1.5;
    st.roadOffset = 0;
    st.scoreFloat = 0;
    st.elapsedMs = 0;
    st.spawnTimerMs = 450;
    st.nextObstacleId = 1;
    st.obstacles = [];
    st.lastTimestamp = performance.now();

    const tick = (now: number) => {
      if (!st.running) return;
      const dtMs = Math.min(48, Math.max(8, now - st.lastTimestamp));
      st.lastTimestamp = now;
      st.elapsedMs += dtMs;

      // Каждые 5 секунд скорость автомобиля и препятствий увеличивается
      const seconds = Math.floor(st.elapsedMs / 1000);
      const tier = 1 + Math.floor(st.elapsedMs / 5000);
      const speedPxPerSec = 225 + (tier - 1) * 58;

      setElapsedSec(seconds);
      setSpeedTier(tier);
      setSpeedKmh(65 + (tier - 1) * 20);

      // Плавное перестроение машины между полосами
      const desiredX = ROAD_LEFT + LANE_WIDTH * (st.targetLane + 0.5);
      st.carX += (desiredX - st.carX) * Math.min(1, (dtMs / 1000) * 14);

      const moveDelta = (speedPxPerSec * dtMs) / 1000;
      st.roadOffset += moveDelta;
      st.scoreFloat += (dtMs / 1000) * (18 + tier * 5);

      // Генерация препятствий (всегда минимум 1 свободная полоса)
      st.spawnTimerMs -= dtMs;
      if (st.spawnTimerMs <= 0) {
        const spawnInterval = Math.max(390, 980 - (tier - 1) * 95);
        st.spawnTimerMs = spawnInterval;

        const doubleSpawn = tier >= 2 && Math.random() < 0.36;
        const lanes: Array<0 | 1 | 2> = [0, 1, 2];
        const firstLane = lanes[Math.floor(Math.random() * lanes.length)];
        const kinds: Array<Obstacle['kind']> = ['cone', 'barrier', 'barrel'];

        st.obstacles.push({
          id: st.nextObstacleId++,
          lane: firstLane,
          y: -26,
          kind: kinds[Math.floor(Math.random() * kinds.length)],
          passed: false,
        });

        if (doubleSpawn) {
          const remaining = lanes.filter((l) => l !== firstLane);
          const secondLane =
            remaining[Math.floor(Math.random() * remaining.length)];
          st.obstacles.push({
            id: st.nextObstacleId++,
            lane: secondLane,
            y: -26,
            kind: kinds[Math.floor(Math.random() * kinds.length)],
            passed: false,
          });
        }
      }

      // Движение препятствий и проверка столкновения
      const nextObstacles: Obstacle[] = [];
      for (const obs of st.obstacles) {
        obs.y += moveDelta;

        const obsCenterX = ROAD_LEFT + LANE_WIDTH * (obs.lane + 0.5);
        const dx = Math.abs(st.carX - obsCenterX);
        const hitYTop = CAR_Y + 6;
        const hitYBottom = CAR_Y + CAR_HEIGHT - 6;

        if (dx < 27 && obs.y + 14 > hitYTop && obs.y - 14 < hitYBottom) {
          const finalScore = Math.round(st.scoreFloat);
          const ctx = canvasRef.current?.getContext('2d');
          if (ctx) drawScene(ctx, tier);
          finishGame(finalScore);
          return;
        }

        if (!obs.passed && obs.y > CAR_Y + CAR_HEIGHT) {
          obs.passed = true;
          st.scoreFloat += 15;
        }

        if (obs.y < CANVAS_HEIGHT + 40) {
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
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A' || e.key === 'ф' || e.key === 'Ф') {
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
    if (!wonDiscount) return;
    try {
      await navigator.clipboard.writeText(wonDiscount.code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2200);
    } catch {
      // ignore clipboard restriction
    }
  }

  function handleApplyToBooking() {
    if (!wonDiscount) return;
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

  return (
    <>
      {/* Фиксированная кнопка-картинка с подарком */}
      <motion.button
        type="button"
        data-testid="gift-game-trigger"
        onClick={() => setIsOpen(true)}
        whileHover={{ scale: 1.04, y: -2 }}
        whileTap={{ scale: 0.96 }}
        aria-label="Открыть мини-игру и выиграть скидку на ремонт"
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
            Выиграй скидку до 15%
          </span>
        </div>
      </motion.button>

      {/* Модальное окно аркадной гонки */}
      <AnimatePresence>
        {isOpen ? (
          <motion.div
            key="gift-game-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 16 }}
              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              data-testid="minigame-modal"
              className="w-full max-w-[390px] bg-[#10151c] text-white border border-[#2a394c] rounded-2xl overflow-hidden shadow-2xl"
            >
              {/* Шапка мини-игры */}
              <div className="px-4 py-3 bg-[#161e29] border-b border-[#253346] flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-xs sm:text-sm font-bold text-white">
                    Тест-драйв USTA AUTO
                  </h3>
                  <p className="text-[11px] text-[#94a3b8]">
                    Каждые 5 секунд скорость растет. Наберите очки на скидку!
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

              {/* Приборная панель очков и скорости */}
              <div className="px-4 py-2.5 bg-[#0d131a] border-b border-[#1e293b] grid grid-cols-3 gap-2 text-center text-xs">
                <div className="bg-[#161e29] rounded-lg py-1.5 px-2">
                  <span className="text-[10px] text-[#94a3b8] block">Очки</span>
                  <span
                    data-testid="minigame-score"
                    className="font-bold text-sm text-[#fde047]"
                  >
                    {score}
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
                    Текущий бонус
                  </span>
                  <span className="font-bold text-sm text-[#86efac]">
                    -{calculateDiscountByScore(score).percent}%
                  </span>
                </div>
              </div>

              {/* Игровое полотно */}
              <div className="relative flex justify-center bg-[#090d14] py-3">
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

                {/* Стартовый экран */}
                {phase === 'idle' ? (
                  <div className="absolute inset-3 rounded-xl bg-[#0d131a]/90 flex flex-col items-center justify-center p-5 text-center space-y-4">
                    <GiftBoxIllustration />
                    <div className="space-y-1.5">
                      <h4 className="text-base font-bold text-white font-sans tracking-normal">
                        Объезжайте препятствия на трассе
                      </h4>
                      <p className="text-xs text-[#cbd5e1] leading-relaxed">
                        Управляйте стрелками клавиатуры или кнопками внизу. Каждые 5 секунд автомобиль ускоряется.
                      </p>
                    </div>

                    <div className="w-full bg-[#161e29] border border-[#253346] rounded-xl p-3 text-xs space-y-1 text-left">
                      <div className="flex justify-between">
                        <span className="text-[#94a3b8]">До 149 очков:</span>
                        <span className="font-bold text-white">Скидка 5%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#94a3b8]">От 150 до 349 очков:</span>
                        <span className="font-bold text-[#93c5fd]">Скидка 10%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#94a3b8]">От 350 очков и выше:</span>
                        <span className="font-bold text-[#fde047]">Скидка 15%</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      data-testid="minigame-start-btn"
                      onClick={startGame}
                      className="w-full py-3 rounded-xl bg-[#0b57d0] hover:bg-[#2563eb] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      Поехали
                    </button>
                  </div>
                ) : null}

                {/* Экран завершения заезда и выдачи скидки */}
                {phase === 'gameover' && wonDiscount ? (
                  <div
                    data-testid="minigame-gameover"
                    className="absolute inset-3 rounded-xl bg-[#0d131a]/95 flex flex-col items-center justify-center p-5 text-center space-y-3.5"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-[#172554] border border-[#3b82f6]/40 flex items-center justify-center text-[#fde047]">
                      <Trophy className="w-6 h-6" />
                    </div>

                    <div>
                      <p className="text-xs text-[#94a3b8]">
                        Заезд завершен! Ваш результат: {wonDiscount.score} очков
                      </p>
                      <h4
                        data-testid="minigame-discount-badge"
                        className="text-xl font-bold text-[#fde047] mt-1 font-sans tracking-normal"
                      >
                        Ваша скидка: {wonDiscount.percent}%
                      </h4>
                      <p className="text-xs text-[#cbd5e1] mt-1">
                        Действует на слесарные работы и компьютерную диагностику в USTA AUTO
                      </p>
                    </div>

                    <div className="w-full bg-[#161e29] border border-[#2b394a] rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2">
                      <div className="text-left">
                        <span className="text-[10px] text-[#94a3b8] block">
                          Промокод мастера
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

                    <div className="w-full grid grid-cols-1 gap-2 pt-1">
                      <button
                        type="button"
                        data-testid="minigame-apply-discount-btn"
                        onClick={handleApplyToBooking}
                        className="w-full py-2.5 rounded-xl bg-[#15803d] hover:bg-[#16a34a] text-white text-xs sm:text-sm font-semibold cursor-pointer"
                      >
                        Применить скидку {wonDiscount.percent}% к записи на СТО
                      </button>
                      <button
                        type="button"
                        onClick={startGame}
                        className="w-full py-2 rounded-xl bg-[#1e293b] hover:bg-[#283548] text-[#cbd5e1] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Попробовать набрать больше очков
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>

              {/* Экранные педали перестроения для телефона и Telegram Mini App */}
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
