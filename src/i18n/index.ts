import { computed, ref } from 'vue';
import { en } from './en.ts';
import { ro } from './ro.ts';
import { ru } from './ru.ts';

export type PluralForms = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };

/** Every language must have the same keys. TypeScript reports a missing one. */
export type Messages = {
    [Key in keyof typeof en]: (typeof en)[Key] extends string ? string : PluralForms;
};

type KeysWith<Kind> = {
    [Key in keyof Messages]: Messages[Key] extends Kind ? Key : never;
}[keyof Messages];
export type TextKey = KeysWith<string>;
export type PluralKey = KeysWith<PluralForms>;

export const MESSAGES = { en, ro, ru } satisfies Record<string, Messages>;
export type Language = keyof typeof MESSAGES;

export const LANGUAGES: readonly { code: Language; name: string }[] = [
    { code: 'en', name: 'English' },
    { code: 'ro', name: 'Română' },
    { code: 'ru', name: 'Русский' },
];

export function isLanguage(value: unknown): value is Language {
    return LANGUAGES.some(({ code }) => code === value);
}

/** The first browser language we know, or English. */
export function detectLanguage(preferred: readonly string[]): Language {
    return (
        preferred.map((tag) => tag.toLowerCase().split('-')[0]).find(isLanguage) ?? 'en'
    );
}

export const language = ref<Language>('en');

const numbers = computed(() => (digits: number) =>
    new Intl.NumberFormat(language.value, { maximumFractionDigits: digits }),
);
const percent = computed(
    () => new Intl.NumberFormat(language.value, { style: 'percent', maximumFractionDigits: 1 }),
);
const money = computed(
    () =>
        new Intl.NumberFormat(language.value, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        }),
);
const plural = computed(() => new Intl.PluralRules(language.value, { maximumFractionDigits: 3 }));

type Params = Record<string, string | number>;

function fill(text: string, params: Params): string {
    return text.replace(/\{(\w+)\}/g, (whole, key: string) => {
        const value = params[key];
        return value === undefined ? whole : typeof value === 'number' ? formatNumber(value) : value;
    });
}

export function t(key: TextKey, params: Params = {}): string {
    return fill(MESSAGES[language.value][key], params);
}

/** Chooses the plural form for `n`: 1 piece, 2 pieces. */
export function tn(key: PluralKey, n: number, params: Params = {}): string {
    const forms: PluralForms = MESSAGES[language.value][key];
    return fill(forms[plural.value.select(n)] ?? forms.other, { ...params, n });
}

export function formatNumber(value: number, digits = 2): string {
    return numbers.value(digits).format(value);
}

/** `value` is a share: 0.25 gives 25%. */
export function formatPercent(value: number): string {
    return percent.value.format(value);
}

export function formatMoney(value: number): string {
    return money.value.format(value);
}

/** The sign between whole and decimal parts: "." or ",". */
export const decimalSign = computed(
    () =>
        new Intl.NumberFormat(language.value)
            .formatToParts(1.5)
            .find((part) => part.type === 'decimal')?.value ?? '.',
);
