import { AnimatePresence, motion } from 'framer-motion';
import { useBackHandler } from '../../hooks/useBackHandler';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onCreateActivity: () => void;
  onCreateHabit: () => void;
}

/** Elección del botón + del Tracker: crear una actividad o un hábito. */
export function TrackerQuickAdd({ isOpen, onClose, onCreateActivity, onCreateHabit }: Props) {
  useBackHandler(isOpen, onClose);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 bg-black/40 z-[9999] flex items-end justify-center" onClick={onClose}>
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[420px] bg-white rounded-t-[28px] p-5 pb-7 shadow-[0_-10px_40px_rgba(0,0,0,0.15)]"
          >
            <div className="w-10 h-1.5 rounded-full bg-[#e0e0e0] mx-auto mb-4" />
            <p className="text-[16px] font-bold text-[#333] m-0 mb-4">¿Qué quieres crear?</p>

            <div className="flex flex-col gap-2">
              <button
                onClick={() => { onClose(); onCreateActivity(); }}
                className="flex items-center gap-3 p-3.5 rounded-2xl bg-[#f7f6f9] border-none cursor-pointer text-left active:scale-[0.98] transition-transform"
              >
                <span className="w-10 h-10 rounded-full bg-white flex items-center justify-center shrink-0">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#7f70ff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
                    <line x1="7" y1="7" x2="7.01" y2="7" />
                  </svg>
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-[15px] font-semibold text-[#333] m-0">Actividad</p>
                  <p className="text-[12px] text-[#999] m-0 mt-0.5">Registrar tiempo y metas</p>
                </div>
              </button>

              <button
                onClick={() => { onClose(); onCreateHabit(); }}
                className="flex items-center gap-3 p-3.5 rounded-2xl bg-[#f7f6f9] border-none cursor-pointer text-left active:scale-[0.98] transition-transform"
              >
                <span className="w-10 h-10 rounded-full bg-white flex items-center justify-center shrink-0">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#34c77b" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M8 12.5l2.6 2.6L16 9.5" />
                  </svg>
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-[15px] font-semibold text-[#333] m-0">Hábito</p>
                  <p className="text-[12px] text-[#999] m-0 mt-0.5">Rutina que se repite cada semana</p>
                </div>
              </button>
            </div>

            <button
              onClick={onClose}
              className="w-full mt-3 py-2.5 rounded-xl text-[14px] font-semibold text-[#777] bg-transparent border-none cursor-pointer"
            >
              Cancelar
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
