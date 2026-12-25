// @vitest-environment jsdom
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { mm, toSteps, type LengthUnit } from '../src/core/units.ts';
import { language } from '../src/i18n/index.ts';
import NumberField from '../src/ui/NumberField.vue';

afterEach(() => {
    language.value = 'en';
});

function field(value: number | null, unit: LengthUnit = 'mm', extra = {}) {
    const wrapper = mount(NumberField, {
        props: {
            label: 'Length',
            kind: 'length' as const,
            unit,
            min: 1,
            max: mm(10_000),
            modelValue: value,
            'onUpdate:modelValue': (next: number | null) => wrapper.setProps({ modelValue: next }),
            ...extra,
        },
    });
    const input = wrapper.get('input');
    return { wrapper, input, text: () => input.element.value, model: () => wrapper.props('modelValue') };
}

describe('NumberField', () => {
    it('does not change a length when the unit changes back and forth', async () => {
        const { wrapper, text, model } = field(mm(333));
        await wrapper.setProps({ unit: 'in' });
        expect(text()).toBe('13.1102');
        await wrapper.setProps({ unit: 'cm' });
        expect(text()).toBe('33.3');
        expect(model()).toBe(mm(333));
    });

    it('keeps the text a person types, also a fraction', async () => {
        const { input, text, model } = field(null, 'in');
        await input.setValue('12 1/2');
        expect(text()).toBe('12 1/2');
        expect(model()).toBe(toSteps(12.5, 'in'));
        await input.setValue('12.');
        expect(text()).toBe('12.');
    });

    it('marks a bad value and gives no number', async () => {
        const { wrapper, input, model } = field(mm(100));
        await input.setValue('1,500');
        expect(model()).toBeNull();
        expect(input.attributes('aria-invalid')).toBe('true');
        expect(wrapper.get('.problem').attributes('id')).toBe(input.attributes('aria-describedby'));
        await input.setValue('99999');
        expect(wrapper.get('.problem').text()).toBe('From 0.1 to 10000');
    });

    it('asks for a missing value only after the person leaves the field', async () => {
        const { wrapper, input } = field(null);
        expect(wrapper.find('.problem').exists()).toBe(false);
        await input.trigger('blur');
        expect(wrapper.find('.problem').exists()).toBe(true);
    });

    it('reads an empty optional field as zero', async () => {
        const { wrapper, input, model } = field(mm(5), 'mm', { optional: true, min: 0 });
        await input.setValue('');
        expect(model()).toBe(0);
        expect(wrapper.find('.problem').exists()).toBe(false);
    });

    it('shows the decimal sign of the language', async () => {
        const { wrapper, text } = field(mm(12.5));
        language.value = 'ro';
        await wrapper.vm.$nextTick();
        expect(text()).toBe('12,5');
    });
});
