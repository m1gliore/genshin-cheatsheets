import { Fragment, memo } from 'react';
import { Sparkles, Gamepad2, ChevronRight } from 'lucide-react';
import SafeImage from '../ui/SafeImage';
import Tooltip from '../ui/Tooltip';
import type { Character, PriorityLevel } from '@shared/types';

interface CardGameplayProps {
  data: Character;
}

const PRIORITY_LABELS: Record<PriorityLevel, string> = {
  high: 'Высокий',
  medium: 'Средний',
  low: 'Низкий',
};

function CardGameplay({ data }: CardGameplayProps) {
  const { notes, gameplay } = data;
  const hasGameplayContent = Boolean(
    gameplay &&
    (gameplay.teams.length > 0 ||
      gameplay.talents.length > 0 ||
      gameplay.constellations.length > 0),
  );

  return (
    <>
      {/* Секция: Дополнительная информация */}
      {notes.length > 0 && (
        <div className="relative bg-gradient-to-r from-emerald-50 to-teal-50/30 rounded-2xl p-6 shadow-sm border border-emerald-100 shrink-0 mt-auto overflow-hidden">
          <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-gradient-to-b from-emerald-400 to-teal-500"></div>
          <div className="flex items-center gap-2 mb-3">
            <Sparkles size={20} className="text-emerald-600" />
            <h3 className="font-bold text-emerald-900 text-base">Дополнительная информация</h3>
          </div>
          <ul className="space-y-2 text-emerald-800 font-medium text-sm pl-1">
            {notes.map((note) => (
              <li key={note} className="flex items-start gap-2">
                <span className="text-emerald-500 mt-0.5 opacity-70">•</span>
                <span className="leading-relaxed">{note}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Секция: Геймплей и синергия */}
      {gameplay && hasGameplayContent && (
        <div className="mt-8 pt-6 border-t border-slate-200/70 w-full">
          <h3 className="text-lg font-bold text-slate-700 mb-6 flex items-center gap-2">
            <Gamepad2 size={20} className="text-slate-400" />
            Геймплей и синергия
          </h3>

          <div className="flex flex-col gap-5">
            {/* 1. ЛУЧШИЕ ОТРЯДЫ */}
            {gameplay.teams.length > 0 && (
              <div className="bg-slate-50/50 rounded-xl p-4 border border-slate-100">
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4">
                  Лучшие сборки отрядов
                </h4>
                <div className="flex flex-col gap-4">
                  {gameplay.teams.map((team) => (
                    <div key={team.title} className="flex flex-col gap-2.5">
                      <span className="text-xs font-semibold text-slate-600 bg-white px-2.5 py-1 rounded-md border border-slate-200 w-fit shadow-sm">
                        {team.title}
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {team.characters.map((char) => (
                          <div key={char.name} className="w-fit shrink-0">
                            <Tooltip
                              title={char.name}
                              stats={[{ label: 'Роль', value: char.reason }]}
                              position="top"
                              align="left"
                            >
                              <div className="w-10 h-10 rounded-full border-2 border-slate-200 overflow-hidden hover:border-blue-400 transition-all bg-white shrink-0 shadow-sm hover:scale-105">
                                <SafeImage
                                  src={char.image}
                                  alt={char.name}
                                  Icon={Sparkles}
                                  imgClass="w-full h-full object-cover"
                                  fallbackClass="w-full h-full bg-slate-200 flex items-center justify-center text-[10px] text-slate-400 font-bold uppercase"
                                />
                              </div>
                            </Tooltip>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 2. ПРИОРИТЕТ ТАЛАНТОВ */}
            {gameplay.talents.length > 0 && (
              <div className="bg-slate-50/50 rounded-xl p-4 border border-slate-100">
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4">
                  Приоритет талантов
                </h4>
                <div className="flex flex-wrap items-center gap-2">
                  {gameplay.talents.map((talent, idx) => (
                    <Fragment key={talent.name}>
                      <div className="w-fit shrink-0">
                        <Tooltip
                          title={talent.name}
                          stats={[
                            {
                              label: 'Приоритет',
                              value: PRIORITY_LABELS[talent.priority],
                            },
                          ]}
                          description={talent.desc}
                          position="top"
                          align="left"
                        >
                          <div
                            className={`px-3 py-1.5 rounded-lg text-sm font-semibold border cursor-help transition-all
                            ${
                              talent.priority === 'high'
                                ? 'bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100 shadow-sm'
                                : ''
                            }
                            ${
                              talent.priority === 'medium'
                                ? 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50 shadow-sm'
                                : ''
                            }
                            ${
                              talent.priority === 'low'
                                ? 'bg-slate-50/50 border-slate-300 text-slate-500 border-dashed hover:bg-slate-100 hover:text-slate-700'
                                : ''
                            }
                          `}
                          >
                            {talent.name}
                          </div>
                        </Tooltip>
                      </div>
                      {idx < gameplay.talents.length - 1 && (
                        <ChevronRight size={16} className="text-slate-300 shrink-0" />
                      )}
                    </Fragment>
                  ))}
                </div>
              </div>
            )}

            {/* 3. СОЗВЕЗДИЯ */}
            {gameplay.constellations.length > 0 && (
              <div className="bg-slate-50/50 rounded-xl p-4 border border-slate-100">
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4">
                  Созвездия
                </h4>
                <div className="flex flex-wrap items-center gap-2.5">
                  {gameplay.constellations.map((constData) => (
                    <div key={constData.level} className="w-fit shrink-0">
                      <Tooltip
                        title={`Созвездие ${constData.level}`}
                        stats={[{ label: 'Эффект', value: constData.desc }]}
                        position="top"
                        align="left"
                      >
                        <div
                          className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm cursor-help transition-all hover:scale-110
                          ${
                            constData.isKey
                              ? 'bg-amber-50 border-2 border-amber-400 text-amber-600 shadow-[0_0_10px_rgba(251,191,36,0.3)]'
                              : 'bg-slate-100 border-2 border-slate-200 text-slate-500 hover:bg-slate-200 hover:border-slate-300'
                          }`}
                        >
                          C{constData.level}
                        </div>
                      </Tooltip>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export default memo(CardGameplay);
