import type { Plan } from '../core/plan.ts';
import type { SearchStep } from '../core/search.ts';

export interface Request {
    /** Grows with every change of the plan. Answers to old numbers are ignored. */
    id: number;
    plan: Plan;
}

export type Answer = { id: number; step: SearchStep } | { id: number; error: string };
