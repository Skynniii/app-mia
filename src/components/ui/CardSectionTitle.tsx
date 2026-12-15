import type { ReactNode } from 'react';

interface Props {
  children: ReactNode;
  /** Contenido a la derecha del subtítulo (rango de fechas, acciones…). */
  right?: ReactNode;
  className?: string;
}

/**
 * Subtítulo de una sección dentro de su propia tarjeta: mismo tamaño, peso y
 * color en toda la app, con una línea gris fina que lo separa del contenido.
 */
export function CardSectionTitle({ children, right, className = '' }: Props) {
  return (
    <div className={`flex items-center justify-between gap-3 px-4 py-3 border-b border-[#f2f2f2] ${className}`}>
      <p className="text-[13px] font-bold uppercase tracking-[0.08em] text-[#57525f] m-0">{children}</p>
      {right}
    </div>
  );
}
