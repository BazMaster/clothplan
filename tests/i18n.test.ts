import { afterEach, describe, expect, it } from 'vitest';
import { detectLanguage, formatNumber, formatPercent, language, MESSAGES, tn } from '../src/i18n/index.ts';

afterEach(() => {
    language.value = 'en';
});

describe('translations', () => {
    it('chooses plural forms', () => {
        const pieces = (code: keyof typeof MESSAGES) => {
            language.value = code;
            return [1, 2, 5, 21, 101].map((n) => tn('pieces', n));
        };
        expect(pieces('en')).toEqual(['1 piece', '2 pieces', '5 pieces', '21 pieces', '101 pieces']);
        expect(pieces('ro')).toEqual([
            '1 bucată', '2 bucăți', '5 bucăți', '21 de bucăți', '101 bucăți',
        ]);
        expect(pieces('ru')).toEqual(['1 кусок', '2 куска', '5 кусков', '21 кусок', '101 кусок']);
    });

    it('writes numbers the local way', () => {
        expect(formatNumber(1234.5)).toBe('1,234.5');
        language.value = 'ru';
        expect(formatNumber(1.25)).toBe('1,25');
        expect(formatPercent(0.105)).toMatch(/^10,5\s%$/);
    });

    it('uses the same placeholders in every language', () => {
        const names = (value: string | object): string[] => {
            const forms = typeof value === 'string' ? [value] : (Object.values(value) as string[]);
            return [...new Set(forms.flatMap((form) => form.match(/\{\w+\}/g) ?? []))].sort();
        };
        for (const key of Object.keys(MESSAGES.en) as (keyof typeof MESSAGES.en)[]) {
            expect(names(MESSAGES.ro[key]), `ro ${key}`).toEqual(names(MESSAGES.en[key]));
            expect(names(MESSAGES.ru[key]), `ru ${key}`).toEqual(names(MESSAGES.en[key]));
        }
    });

    it('takes the first known browser language, or English', () => {
        expect(detectLanguage(['de-DE', 'ro-MD', 'en'])).toBe('ro');
        expect(detectLanguage(['RU'])).toBe('ru');
        expect(detectLanguage(['fr'])).toBe('en');
        expect(detectLanguage([])).toBe('en');
    });
});
