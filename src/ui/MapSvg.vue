<script setup lang="ts">
import type { Drawing } from '../share/drawing.ts';

defineProps<{ drawing: Drawing; label: string }>();
</script>

<template>
    <svg
        class="map"
        role="img"
        :aria-label="label"
        :width="drawing.width"
        :height="drawing.height"
        :viewBox="`0 0 ${drawing.width} ${drawing.height}`"
    >
        <rect
            v-for="(tape, index) in drawing.tapes"
            :key="index"
            class="map-tape"
            v-bind="tape"
        />
        <rect class="map-roll" v-bind="drawing.roll" />
        <line
            v-for="(line, index) in drawing.ticks"
            :key="index"
            class="map-tick"
            v-bind="line"
        />
        <text
            v-for="(tick, index) in drawing.tickLabels"
            :key="index"
            class="map-number"
            :x="tick.x"
            :y="tick.y"
            :font-size="tick.size"
            :text-anchor="tick.anchor"
            :transform="tick.upright ? `rotate(-90 ${tick.x} ${tick.y})` : undefined"
        >{{ tick.text }}</text>
        <line
            v-for="(line, index) in drawing.repeats"
            :key="index"
            class="map-repeat"
            v-bind="line"
        />
        <g v-for="(piece, index) in drawing.pieces" :key="index" class="map-piece">
            <title>{{ piece.title }}</title>
            <rect
                :x="piece.x"
                :y="piece.y"
                :width="piece.width"
                :height="piece.height"
                :fill="piece.color.fill"
                :stroke="piece.color.line"
            />
            <text
                v-for="(text, line) in piece.labels"
                :key="line"
                :x="text.x"
                :y="text.y"
                :font-size="text.size"
                :font-weight="text.bold ? 700 : 400"
                :text-anchor="text.anchor"
                :transform="text.upright ? `rotate(-90 ${text.x} ${text.y})` : undefined"
            >{{ text.text }}</text>
        </g>
        <line class="map-end" v-bind="drawing.end" />
    </svg>
</template>
