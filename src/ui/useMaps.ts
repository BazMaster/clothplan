import { computed, onBeforeUnmount, ref, watch, type Ref } from 'vue';
import type { Placement } from '../core/problem.ts';
import { fromSteps } from '../core/units.ts';
import { t, tn } from '../i18n/index.ts';
import { drawMap, TAPE, type Drawing } from '../share/drawing.ts';
import { lengthNumber, lengthText, partLabel, rollText, roundRoll } from './format.ts';
import type { Solved } from './useSolver.ts';

/** Below this scale the numbers on usual pieces stop being readable. */
const READABLE = 0.17;
const LARGEST = 0.34;
/** Very long plans get a smaller scale instead of a huge picture. */
const LONGEST_PX = 9_000;
/** Room for the map on a printed A4 page. */
const PAPER = { width: 690, height: 780 };
const EDGE = TAPE + 10;

/** Prepares the map for the screen, for paper and for the SVG file. */
export function useMaps(solved: Ref<Solved | null>, container: Ref<HTMLElement | null>) {
    const width = ref(800);
    const observer = new ResizeObserver(([entry]) => {
        const next = entry?.contentRect.width ?? 0;
        // A new map can add a scrollbar, which changes the width again. Waiting for
        // the next frame keeps the browser from reporting an endless loop.
        requestAnimationFrame(() => {
            if (next > 0) {
                width.value = next;
            }
        });
    });
    watch(container, (element, before) => {
        if (before) {
            observer.unobserve(before);
        }
        if (element) {
            observer.observe(element);
        }
    });
    onBeforeUnmount(() => {
        observer.disconnect();
    });

    const draw = (result: Solved, horizontal: boolean, pixelsPerMm: number): Drawing => {
        const { plan, step } = result;
        return drawMap({
            plan,
            layout: step.layout,
            horizontal,
            pixelsPerMm,
            formatLength: (steps) => lengthNumber(steps, plan.unit),
            describe: (placement) => describe(result, placement),
        });
    };
    const size = ({ plan, step }: Solved) => ({
        roll: fromSteps(plan.fabric.rollWidth ?? 1, 'mm'),
        length: fromSteps(step.layout.length, 'mm'),
    });

    const screen = computed(() => {
        const result = solved.value;
        if (!result) {
            return null;
        }
        const { roll, length } = size(result);
        const room = width.value - EDGE;
        const horizontal = width.value >= 600;
        const fit = horizontal
            ? Math.min(LARGEST, Math.max(READABLE, room / length))
            : room / roll;
        return draw(result, horizontal, Math.min(fit, LONGEST_PX / length));
    });

    const paper = computed(() => {
        const result = solved.value;
        if (!result) {
            return null;
        }
        const { roll, length } = size(result);
        const scale = (right: number, down: number): number =>
            Math.min(0.5, (PAPER.width - EDGE) / right, (PAPER.height - EDGE) / down);
        const horizontal = scale(length, roll) > scale(roll, length);
        return draw(result, horizontal, Math.max(scale(length, roll), scale(roll, length)));
    });

    const label = computed(() => {
        const result = solved.value;
        return result
            ? tn('mapLabel', result.step.layout.placements.length, {
                  length: rollText(
                      roundRoll(result.step.layout.length, result.plan.buyUnit),
                      result.plan.buyUnit,
                  ),
              })
            : '';
    });

    return { screen, paper, label };
}

function describe({ plan }: Solved, placement: Placement): string {
    const text = (steps: number): string => lengthText(steps, plan.unit);
    return t('pieceTitle', {
        part: partLabel(plan, placement.part),
        copy: placement.copy,
        across: text(placement.across),
        along: text(placement.along),
        x: text(placement.x),
        y: text(placement.y),
    });
}
