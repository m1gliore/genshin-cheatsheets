import { Shield, Clock, Award, Crown, Plus } from 'lucide-react';
import SafeImage from '../ui/SafeImage';
import Tooltip from '../ui/Tooltip';
import type { Character, ArtifactsDict, Artifact } from '@shared/types';
import { memo } from 'react';

interface CardArtifactsProps {
  data: Character;
  artifacts: ArtifactsDict;
}

interface ArtifactShowcaseProps {
  artifact: Artifact;
  variant: 'best' | 'alternative';
}

const SHOWCASE_STYLES = {
  best: {
    wrapper: 'flex flex-col items-center text-center gap-2 group w-full',
    badge:
      'text-[10px] font-bold text-amber-700 bg-amber-100 px-3 py-1 rounded-full uppercase tracking-widest',
    badgeText: 'Лучший выбор',
    title:
      'font-bold text-slate-800 text-center leading-tight transition-colors group-hover:text-blue-600',
    row: 'flex items-center gap-1.5 group-hover:scale-105 transition-transform duration-300',
    iconClass: 'text-amber-500',
    pairIconSize: 24,
    singleIconSize: 32,
    pairImg: 'w-16 h-16 object-contain rounded-xl shrink-0 border border-amber-200 shadow-sm',
    pairFallback:
      'w-16 h-16 bg-amber-50 rounded-xl flex items-center justify-center border-2 border-amber-200 shadow-inner shrink-0',
    singleImg:
      'w-20 h-20 object-contain rounded-xl shrink-0 group-hover:scale-105 transition-transform duration-300 relative z-10 drop-shadow-md',
    singleFallback:
      'w-20 h-20 bg-amber-50 rounded-xl flex items-center justify-center border-2 border-amber-200 shadow-inner shrink-0 relative z-10',
    plusSize: 20,
    plusClass: 'text-amber-400 stroke-[3px]',
  },
  alternative: {
    wrapper:
      'flex flex-col items-center text-center gap-2 opacity-90 hover:opacity-100 transition-opacity group w-full',
    badge:
      'text-[10px] font-bold text-slate-500 bg-slate-100 px-3 py-1 rounded-full uppercase tracking-widest',
    badgeText: 'Альтернатива',
    title:
      'text-sm font-semibold text-slate-600 text-center leading-tight transition-colors group-hover:text-blue-600',
    row: 'flex items-center gap-1.5 group-hover:scale-105 transition-transform',
    iconClass: 'text-slate-400',
    pairIconSize: 16,
    singleIconSize: 20,
    pairImg:
      'w-10 h-10 object-contain rounded-lg shrink-0 drop-shadow-sm bg-white border border-slate-200',
    pairFallback:
      'w-10 h-10 bg-slate-50 rounded-lg flex items-center justify-center border border-slate-200 shadow-inner shrink-0',
    singleImg:
      'w-12 h-12 object-contain rounded-lg shrink-0 drop-shadow-sm group-hover:scale-105 transition-transform bg-white border border-slate-200',
    singleFallback:
      'w-12 h-12 bg-slate-50 rounded-lg flex items-center justify-center border border-slate-200 shadow-inner shrink-0',
    plusSize: 16,
    plusClass: 'text-slate-400 stroke-[3px]',
  },
} as const;

function ArtifactShowcase({ artifact, variant }: ArtifactShowcaseProps) {
  const styles = SHOWCASE_STYLES[variant];

  return (
    <Tooltip
      title={artifact.name}
      stats={artifact.bonuses.map((bonus) => ({ label: bonus.label, value: bonus.desc }))}
      position="top"
    >
      <div className={styles.wrapper}>
        <span className={styles.badge}>{styles.badgeText}</span>

        {Array.isArray(artifact.image) ? (
          <div className={styles.row}>
            <SafeImage
              src={artifact.image[0]}
              alt={`${artifact.name} — набор 1`}
              Icon={Shield}
              iconProps={{ size: styles.pairIconSize, className: styles.iconClass }}
              imgClass={styles.pairImg}
              fallbackClass={styles.pairFallback}
            />
            <Plus size={styles.plusSize} className={styles.plusClass} aria-hidden="true" />
            <SafeImage
              src={artifact.image[1]}
              alt={`${artifact.name} — набор 2`}
              Icon={Shield}
              iconProps={{ size: styles.pairIconSize, className: styles.iconClass }}
              imgClass={styles.pairImg}
              fallbackClass={styles.pairFallback}
            />
          </div>
        ) : (
          <SafeImage
            src={artifact.image}
            alt={artifact.name}
            Icon={Shield}
            iconProps={{ size: styles.singleIconSize, className: styles.iconClass }}
            imgClass={styles.singleImg}
            fallbackClass={styles.singleFallback}
          />
        )}

        <span className={styles.title}>{artifact.name}</span>
      </div>
    </Tooltip>
  );
}

function CardArtifacts({ data, artifacts }: CardArtifactsProps) {
  const { bestArtifactId, altArtifactId, mainStats, subStats } = data;

  const artifactMap: Partial<Record<string, Artifact>> = artifacts;
  const bestArtifact = artifactMap[bestArtifactId];
  const altArtifact = altArtifactId !== null ? artifactMap[altArtifactId] : undefined;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 shrink-0">
      {/* СЕТЫ АРТЕФАКТОВ */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 flex flex-col transition-all duration-300 hover:shadow-md hover:border-amber-200">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-5 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-amber-400"></span> Сеты артефактов
        </h3>
        <div className="flex flex-col gap-5 flex-1 justify-center">
          {bestArtifact ? (
            <ArtifactShowcase artifact={bestArtifact} variant="best" />
          ) : (
            <div
              role="status"
              className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-500"
            >
              Данные о сете артефактов не найдены.
            </div>
          )}

          {altArtifactId !== null && (
            <>
              <div className="w-2/3 mx-auto h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent"></div>

              {altArtifact ? (
                <ArtifactShowcase artifact={altArtifact} variant="alternative" />
              ) : (
                <div
                  role="status"
                  className="rounded-xl border border-dashed border-amber-300 bg-amber-50/50 p-4 text-center text-sm text-amber-800"
                >
                  Альтернативный сет «{altArtifactId}» не найден в данных.
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* ГЛАВНЫЕ И САБ СТАТЫ */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 transition-all duration-300 hover:shadow-md">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-slate-300"></span> Главные статы
        </h3>

        <div className="space-y-2 mb-6">
          <div className="flex items-center gap-3 text-sm text-slate-700 bg-slate-50 px-4 py-2.5 rounded-xl">
            <SafeImage
              src="/images/artifacts_icons/sands.png"
              alt="Часы"
              Icon={Clock}
              iconProps={{ size: 18, className: 'text-slate-400 shrink-0' }}
              imgClass="w-5 h-5 object-contain shrink-0 drop-shadow-sm opacity-70"
            />
            <span className="font-medium w-16 shrink-0">Часы:</span>
            <span className="font-bold text-slate-900 leading-tight">{mainStats.sands}</span>
          </div>

          <div className="flex items-center gap-3 text-sm text-slate-700 bg-slate-50 px-4 py-2.5 rounded-xl">
            <SafeImage
              src="/images/artifacts_icons/goblet.png"
              alt="Кубок"
              Icon={Award}
              iconProps={{ size: 18, className: 'text-slate-400 shrink-0' }}
              imgClass="w-5 h-5 object-contain shrink-0 drop-shadow-sm opacity-70"
            />
            <span className="font-medium w-16 shrink-0">Кубок:</span>
            <span className="font-bold text-slate-900 leading-tight">{mainStats.goblet}</span>
          </div>

          <div className="flex items-center gap-3 text-sm text-slate-700 bg-slate-50 px-4 py-2.5 rounded-xl">
            <SafeImage
              src="/images/artifacts_icons/circlet.png"
              alt="Корона"
              Icon={Crown}
              iconProps={{ size: 18, className: 'text-slate-400 shrink-0' }}
              imgClass="w-5 h-5 object-contain shrink-0 drop-shadow-sm opacity-70"
            />
            <span className="font-medium w-16 shrink-0">Корона:</span>
            <span className="font-bold text-slate-900 leading-tight">{mainStats.circlet}</span>
          </div>
        </div>

        <div>
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-slate-300"></span> Саб-статы
          </h3>
          <div className="flex flex-wrap gap-2">
            {subStats.map((stat) => (
              <span
                key={stat}
                className="bg-white text-slate-700 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold shadow-sm"
              >
                {stat}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default memo(CardArtifacts);
