import React, { useMemo, useState } from 'react';
import { GRADES, GRADE_COLORS, PHONE_GRADE_LABEL } from '../constants/grades';
import { computeTrustiSummary } from '../utils/trustiScore';
import { t } from '../i18n/index.js';

const MyAppsSummary = ({ apps, onShareMigrations, hygiene, children }) => {
  const [isOpen, setIsOpen] = useState(false);
  const phoneGradeLabel = PHONE_GRADE_LABEL;

  const { counts, total, overallGrade } = useMemo(() => computeTrustiSummary(apps), [apps]);

  const { migratedCount, riskyCount } = useMemo(() => {
    const risky = apps.filter(app => app?.grade && app.grade !== 'A' && !app.isLoadingSkeleton);
    return {
      riskyCount: risky.length,
      migratedCount: risky.filter(app => app.alternativeAdopted).length,
    };
  }, [apps]);

  const hasScore = total > 0 && !!overallGrade;
  const expanded = hasScore && isOpen;

  const progressPct = riskyCount > 0 ? Math.round((migratedCount / riskyCount) * 100) : 100;

  return (
    <>
      <div className="flex items-start gap-2 mb-3">
        {hasScore && (
          <button
            type="button"
            onClick={() => setIsOpen(prev => !prev)}
            aria-expanded={expanded}
            aria-label={`${t('myApps.summary.phoneScore')} ${overallGrade}`}
            className={`${GRADE_COLORS[overallGrade]} ${['A', 'E'].includes(overallGrade) ? 'text-white' : 'text-slate-950'} h-[46px] w-[46px] shrink-0 rounded-2xl text-xl font-black shadow-sm focus-visible:ring-2 ring-indigo-600 ring-offset-2 aria-expanded:ring-2`}
          >
            {overallGrade}
          </button>
        )}
        {children}
      </div>
      {(expanded || (!hasScore && hygiene)) && (
        <div className="bg-indigo-600 rounded-2xl mb-4 p-4 shadow-md space-y-3">
          {expanded && (
            <>
              <div>
                <p className="text-[15px] font-bold text-white">{t('myApps.summary.phoneScore')}</p>
                <p className="text-xs text-indigo-100">{phoneGradeLabel[overallGrade]}</p>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                {GRADES.map(grade => (
                  <span key={grade} className="inline-flex items-center gap-1 text-xs font-bold text-white">
                    <span className={`${GRADE_COLORS[grade]} w-1.5 h-1.5 rounded-sm`} />
                    {grade}·{counts[grade]}
                  </span>
                ))}
                {onShareMigrations && (
                  <button
                    type="button"
                    onClick={onShareMigrations}
                    className="ml-auto text-[11px] font-semibold text-emerald-300 hover:text-emerald-200 underline underline-offset-2"
                  >
                    {t('myApps.summary.shareMigrations')}
                  </button>
                )}
              </div>
              {riskyCount > 0 && (
                <div className="h-1.5 rounded-full overflow-hidden bg-indigo-900/60">
                  <div className="h-full bg-emerald-400" style={{ width: `${progressPct}%` }} />
                </div>
              )}
            </>
          )}
          <div className="flex items-center justify-between gap-2">
            {expanded && riskyCount > 0 && (
              <span className="text-xs text-indigo-100">
                <strong className="text-white">{migratedCount} / {riskyCount}</strong> {t('myApps.summary.migrated')}
              </span>
            )}
            {hygiene}
          </div>
        </div>
      )}
    </>
  );
};

export default MyAppsSummary;
