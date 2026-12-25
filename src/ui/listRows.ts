import type { Layout } from '../core/problem.ts';
import type { Plan } from '../core/plan.ts';
import { fromSteps } from '../core/units.ts';
import { t } from '../i18n/index.ts';
import { unitName } from './format.ts';

/** The cutting list for a CSV file: the same columns as on the page. */
export function listRows(plan: Plan, layout: Layout): (string | number)[][] {
    const unit = unitName(plan.unit);
    const size = (steps: number): number => Number(fromSteps(steps, plan.unit).toFixed(4));
    return [
        [
            t('listNumber'),
            t('listCopy'),
            t('listName'),
            `${t('listAlong')} (${unit})`,
            `${t('listAcross')} (${unit})`,
            `${t('listFromStart')} (${unit})`,
            `${t('listFromLeft')} (${unit})`,
            t('listTurned'),
        ],
        ...layout.placements.map((item) => [
            // Two columns, because a spreadsheet reads 3.10 as 3.1 and 3-1 as a date.
            item.part + 1,
            item.copy,
            plan.parts[item.part]?.name ?? '',
            size(item.along),
            size(item.across),
            size(item.y),
            size(item.x),
            item.turned ? t('yes') : t('no'),
        ]),
    ];
}
