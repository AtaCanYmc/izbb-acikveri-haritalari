import {describe, expect, it} from 'vitest';
import {mapRegistry} from '../config/mapRegistry.ts';
import {buildMapSwitcherSections} from './mapSwitcherSections.ts';

describe('buildMapSwitcherSections', () => {
    it('groups every map by category when there is no query or history', () => {
        const sections = buildMapSwitcherSections('', []);
        expect(sections.every((section) => !section.recent)).toBe(true);
        expect(sections.flatMap((section) => section.maps)).toHaveLength(mapRegistry.length);
        expect(new Set(sections.map((section) => section.label)).size).toBe(sections.length);
    });

    it('puts known recent maps first and drops unknown ids', () => {
        const [first] = buildMapSwitcherSections('', ['otoparklar', 'does-not-exist', 'wizmirnet']);
        expect(first.recent).toBe(true);
        expect(first.label).toBe('Son görüntülenenler');
        expect(first.maps.map((map) => map.id)).toEqual(['otoparklar', 'wizmirnet']);
    });

    it('returns a single result section for a Turkish-insensitive query', () => {
        const sections = buildMapSwitcherSections('eczane', ['otoparklar']);
        expect(sections).toHaveLength(1);
        expect(sections[0].maps.some((map) => map.id === 'nobetci-eczaneler')).toBe(true);
        expect(sections[0].label).toBe(`${sections[0].maps.length} sonuç`);
    });

    it('returns no sections when nothing matches', () => {
        expect(buildMapSwitcherSections('zzzqqq', [])).toEqual([]);
    });
});
