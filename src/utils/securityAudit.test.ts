/// <reference types="node" />
import fs from 'node:fs';
import path from 'node:path';
import {describe, expect, it} from 'vitest';

const collectSourceFiles = (dir: string): string[] => {
    const entries = fs.readdirSync(dir, {withFileTypes: true});
    const files: string[] = [];
    for (const entry of entries) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            files.push(...collectSourceFiles(full));
        } else if (/\.(ts|tsx)$/.test(entry.name) && !entry.name.includes('.test.')) {
            files.push(full);
        }
    }
    return files;
};

describe('security static audit', () => {
    it('ensures every target="_blank" link in src/ includes both noopener and noreferrer', () => {
        const srcRoot = path.resolve(process.cwd(), 'src');
        const files = collectSourceFiles(srcRoot);
        const violations: string[] = [];

        for (const file of files) {
            const content = fs.readFileSync(file, 'utf8');
            const matches = content.matchAll(/target=["']_blank["'][^>]{0,200}/g);
            for (const match of matches) {
                const snippet = match[0];
                // Also inspect 120 chars before match in case rel precedes target
                const start = Math.max(0, (match.index ?? 0) - 120);
                const context = content.slice(start, (match.index ?? 0) + snippet.length + 120);
                if (!context.includes('noopener') || !context.includes('noreferrer')) {
                    violations.push(`${path.relative(process.cwd(), file)}: ${snippet}`);
                }
            }
        }

        expect(violations).toEqual([]);
    });
});
