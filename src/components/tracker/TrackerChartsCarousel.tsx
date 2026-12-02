import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { animate, motion, useMotionValue } from 'framer-motion';

interface Slide {
  key: string;
  label: string;
  /** Título centrado sobre el gráfico. */
  title: string;
  /** Título tenue, a modo de subtítulo. */
  muted?: boolean;
  content: ReactNode;
}

interface Props {
  slides: Slide[];
}

/**
 * Gráficos del Tracker en páginas deslizables, sin tarjeta. El contenido sigue
 * al dedo o al cursor como las listas de Tasks; al soltar se asienta en la
 * página más cercana y los puntos de abajo indican cuál se ve.
 */
export function TrackerChartsCarousel({ slides }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const x = useMotionValue(0);
  const indexRef = useRef(0);
  indexRef.current = index;

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => setWidth(el.offsetWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Mantiene la página visible centrada al cambiar el ancho
  useLayoutEffect(() => {
    if (width > 0) x.set(-indexRef.current * width);
  }, [width, x]);

  const goTo = (next: number) => {
    const clamped = Math.max(0, Math.min(slides.length - 1, next));
    setIndex(clamped);
    if (width > 0) {
      animate(x, -clamped * width, { type: 'spring', stiffness: 420, damping: 42 });
    }
  };

  const active = slides[index];

  return (
    <div className="flex flex-col px-1">
      <motion.p
        key={active.key}
        initial={{ opacity: 0, y: 3 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
        className={`m-0 mb-2 text-center ${
          active.muted
            ? 'text-[12px] font-medium text-[#a0a0a0]'
            : 'text-[11px] font-semibold uppercase tracking-[0.09em] text-[#8b8b98]'
        }`}
      >
        {active.title}
      </motion.p>

      <div ref={wrapRef} className="overflow-hidden">
        <motion.div
          drag="x"
          dragDirectionLock
          dragConstraints={{ left: -(slides.length - 1) * width, right: 0 }}
          dragElastic={0.08}
          dragMomentum={false}
          style={{ x }}
          onDragEnd={(_, info) => {
            const threshold = width * 0.22;
            if (info.offset.x < -threshold || info.velocity.x < -420) goTo(index + 1);
            else if (info.offset.x > threshold || info.velocity.x > 420) goTo(index - 1);
            else goTo(index);
          }}
          className="flex"
        >
          {slides.map((slide, i) => (
            // La clave cambia al activarse la página: el gráfico se remonta y
            // repite su animación de llenado cada vez que se cambia de vista.
            <div
              key={i === index ? `${slide.key}--active` : slide.key}
              className="shrink-0"
              style={{ width: width || '100%' }}
            >
              {slide.content}
            </div>
          ))}
        </motion.div>
      </div>

      {/* Indicador de páginas */}
      <div className="flex items-center justify-center gap-1 pt-1">
        {slides.map((slide, i) => (
          <button
            key={slide.key}
            type="button"
            onClick={() => goTo(i)}
            aria-label={slide.label}
            aria-current={i === index}
            className="border-none bg-transparent p-1 cursor-pointer flex items-center"
          >
            <motion.span
              className="block h-1.5 rounded-full"
              animate={{ width: i === index ? 18 : 6, backgroundColor: i === index ? '#7f70ff' : '#dcd8e8' }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
            />
          </button>
        ))}
      </div>
    </div>
  );
}
