import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Check, Gauge, Shield, Timer, Wrench } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { CAR_PRESETS } from '../data/initialData';
import { formatUzs } from '../utils/formatters';

interface HeroDiagnosticSectionProps {
  onSelectPresetForBooking: (carModel: string, serviceSummary: string) => void;
}

export function HeroDiagnosticSection({
  onSelectPresetForBooking,
}: HeroDiagnosticSectionProps) {
  const { settings, services } = useAppData();
  const [selectedCarId, setSelectedCarId] = useState<string>(CAR_PRESETS[0].id);
  const [includeParts, setIncludeParts] = useState<boolean>(true);
  const [customSelectedIds, setCustomSelectedIds] = useState<number[] | null>(
    null,
  );

  const activeCar = useMemo(
    () => CAR_PRESETS.find((c) => c.id === selectedCarId) ?? CAR_PRESETS[0],
    [selectedCarId],
  );

  const activeServiceIds = customSelectedIds ?? activeCar.recommendedServiceIds;

  const selectedServiceObjects = useMemo(
    () => services.filter((s) => activeServiceIds.includes(s.id)),
    [services, activeServiceIds],
  );

  const laborTotalUzs = useMemo(
    () => selectedServiceObjects.reduce((sum, s) => sum + s.priceUzs, 0),
    [selectedServiceObjects],
  );

  const grandTotalUzs =
    laborTotalUzs + (includeParts ? activeCar.basePartsUzs : 0);

  const totalMinutes = useMemo(
    () => selectedServiceObjects.reduce((sum, s) => sum + s.durationMinutes, 0),
    [selectedServiceObjects],
  );

  function handleCarSwitch(carId: string) {
    setSelectedCarId(carId);
    setCustomSelectedIds(null);
  }

  function toggleServiceInCalc(serviceId: number) {
    const current = activeServiceIds;
    if (current.includes(serviceId)) {
      if (current.length === 1) return;
      setCustomSelectedIds(current.filter((id) => id !== serviceId));
    } else {
      setCustomSelectedIds([...current, serviceId]);
    }
  }

  function handleApplyToBooking() {
    const summary = selectedServiceObjects.map((s) => s.title).join('; ');
    onSelectPresetForBooking(activeCar.model, summary);
    const bookingEl = document.getElementById('booking');
    bookingEl?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <section
      id="calculator"
      className="py-10 sm:py-14 lg:py-16 border-b border-[#d5dce4]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {settings.promoBanner ? (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            data-testid="promo-banner"
            className="mb-8 px-4 py-3 rounded-lg bg-[#e8f0fe] border border-[#bfd3f8] text-[#0842a0] text-sm font-medium flex flex-wrap items-center justify-between gap-3"
          >
            <span>{settings.promoBanner}</span>
            <a
              href="#booking"
              className="text-xs font-semibold underline underline-offset-4 shrink-0"
            >
              Забронировать пост со скидкой
            </a>
          </motion.div>
        ) : null}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="lg:col-span-6 space-y-6"
          >
            <h1
              data-testid="hero-title"
              className="text-3xl sm:text-4xl lg:text-[2.65rem] font-bold text-[#12161c] leading-[1.14]"
            >
              {settings.heroTitle}
            </h1>

            <p
              data-testid="hero-subtitle"
              className="text-base sm:text-lg text-[#4e5968] leading-relaxed max-w-[62ch]"
            >
              {settings.heroSubtitle}
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <a
                href="#booking"
                className="px-6 py-3.5 rounded-lg bg-[#0b57d0] hover:bg-[#0842a0] text-white font-semibold text-sm transition-colors"
              >
                Записаться на диагностику
              </a>
              <a
                href="#services"
                className="px-6 py-3.5 rounded-lg bg-white hover:bg-[#f8fafc] text-[#12161c] border border-[#d5dce4] font-semibold text-sm transition-colors"
              >
                Смотреть прайс-лист
              </a>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4">
              <div className="bg-white border border-[#d5dce4] rounded-lg p-4">
                <div className="flex items-center gap-2 text-[#0b57d0] mb-1.5">
                  <Shield className="w-4 h-4" />
                  <span className="text-xs font-semibold">Гарантия СТО</span>
                </div>
                <p className="text-lg font-bold text-[#12161c]">До 12 месяцев</p>
                <p className="text-xs text-[#4e5968] mt-1">
                  По заказ-наряду на работы и установленные запчасти
                </p>
              </div>

              <div className="bg-white border border-[#d5dce4] rounded-lg p-4">
                <div className="flex items-center gap-2 text-[#0b57d0] mb-1.5">
                  <Timer className="w-4 h-4" />
                  <span className="text-xs font-semibold">Прием без очереди</span>
                </div>
                <p className="text-lg font-bold text-[#12161c]">6 подъемников</p>
                <p className="text-xs text-[#4e5968] mt-1">
                  Точное время заезда и фотоотчет в Telegram клиенту
                </p>
              </div>

              <div className="bg-white border border-[#d5dce4] rounded-lg p-4">
                <div className="flex items-center gap-2 text-[#0b57d0] mb-1.5">
                  <Gauge className="w-4 h-4" />
                  <span className="text-xs font-semibold">Фиксированный счет</span>
                </div>
                <p className="text-lg font-bold text-[#12161c]">От 150 000 сум</p>
                <p className="text-xs text-[#4e5968] mt-1">
                  Согласуем каждую позицию в сумах до начала ремонта
                </p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.08 }}
            className="lg:col-span-6 bg-white border border-[#d5dce4] rounded-xl overflow-hidden"
          >
            <div className="bg-[#141920] text-white px-5 py-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Wrench className="w-4 h-4 text-[#60a5fa]" />
                <h2 className="text-sm sm:text-base font-semibold tracking-normal font-sans">
                  Лист расчета планового обслуживания
                </h2>
              </div>
              <span className="text-xs text-[#94a3b8]">Расчет в UZS</span>
            </div>

            <div className="p-5 sm:p-6 space-y-5">
              <div>
                <label className="block text-xs font-semibold text-[#4e5968] mb-2">
                  Выберите автомобиль для подбора техкарты
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {CAR_PRESETS.map((preset) => {
                    const isActive = preset.id === activeCar.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        data-testid={`car-preset-${preset.id}`}
                        onClick={() => handleCarSwitch(preset.id)}
                        className={`relative px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          isActive
                            ? 'text-white'
                            : 'bg-[#f2f4f7] text-[#12161c] hover:bg-[#e5e9f0]'
                        }`}
                      >
                        {isActive ? (
                          <motion.span
                            layoutId="active-car-pill"
                            transition={{
                              type: 'spring',
                              stiffness: 420,
                              damping: 32,
                            }}
                            className="absolute inset-0 rounded-lg bg-[#0b57d0]"
                          />
                        ) : null}
                        <span className="relative z-10">{preset.model}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-[#f8fafc] border border-[#e2e8f0] rounded-lg p-3.5 text-xs">
                <div>
                  <span className="text-[#4e5968] block">Силовой агрегат</span>
                  <span className="font-semibold text-[#12161c] mt-0.5 block">
                    {activeCar.engine}
                  </span>
                </div>
                <div>
                  <span className="text-[#4e5968] block">Интервал замены</span>
                  <span className="font-semibold text-[#12161c] mt-0.5 block">
                    Каждые {activeCar.recommendedIntervalKm.toLocaleString('ru-RU')} км
                  </span>
                </div>
                <div>
                  <span className="text-[#4e5968] block">Заправочный объем</span>
                  <span className="font-semibold text-[#12161c] mt-0.5 block">
                    {activeCar.oilVolumeLiters}
                  </span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-[#4e5968]">
                    Работы по регламенту (можно отметить нужные)
                  </span>
                  <span className="text-xs text-[#4e5968]">
                    Время в боксе: ~{totalMinutes} мин
                  </span>
                </div>

                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {services.slice(0, 6).map((srv) => {
                    const checked = activeServiceIds.includes(srv.id);
                    return (
                      <button
                        key={srv.id}
                        type="button"
                        onClick={() => toggleServiceInCalc(srv.id)}
                        className={`w-full text-left px-3.5 py-2.5 rounded-lg border transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                          checked
                            ? 'border-[#0b57d0] bg-[#f0f6ff]'
                            : 'border-[#e2e8f0] bg-white hover:bg-[#f8fafc]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                              checked
                                ? 'bg-[#0b57d0] border-[#0b57d0] text-white'
                                : 'border-[#cbd5e1] bg-white'
                            }`}
                          >
                            {checked ? <Check className="w-3 h-3" /> : null}
                          </span>
                          <span className="text-xs sm:text-sm font-medium text-[#12161c] truncate">
                            {srv.title}
                          </span>
                        </span>
                        <span className="text-xs sm:text-sm font-semibold text-[#12161c] shrink-0">
                          {formatUzs(srv.priceUzs)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-[#f2f4f7] cursor-pointer">
                <span className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-[#12161c]">
                  <input
                    type="checkbox"
                    checked={includeParts}
                    onChange={(e) => setIncludeParts(e.target.checked)}
                    className="w-4 h-4 accent-[#0b57d0]"
                  />
                  Включить комплект масла и фильтров со склада СТО
                </span>
                <span className="text-xs sm:text-sm font-semibold text-[#12161c] shrink-0">
                  +{formatUzs(activeCar.basePartsUzs)}
                </span>
              </label>

              <div className="pt-2 border-t border-[#d5dce4] flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="text-xs text-[#4e5968] block">
                    Предварительная смета под ключ
                  </span>
                  <motion.span
                    key={grandTotalUzs}
                    initial={{ opacity: 0.5, y: 3 }}
                    animate={{ opacity: 1, y: 0 }}
                    data-testid="calculator-total-uzs"
                    className="text-2xl font-bold text-[#12161c] block"
                  >
                    {formatUzs(grandTotalUzs)}
                  </motion.span>
                </div>

                <button
                  type="button"
                  onClick={handleApplyToBooking}
                  className="px-5 py-3 rounded-lg bg-[#0b57d0] hover:bg-[#0842a0] text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  Записаться с этим расчетом
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
