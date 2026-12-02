import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

const references: Record<string, string[]> = {
	'web.bundle.js': ['scheduler.bundle.js', 'prefetch.bundle.js'],
	'brightsign.bundle.js': ['scheduler.bundle.js', 'prefetch.bundle.js'],
	'luna.bundle.js': ['scheduler.bundle.js', 'scheduler.bundle~chrome53.js', 'prefetch.bundle.js'],
	'luna.systemjs.js': ['scheduler.bundle.js', 'scheduler.bundle~chrome53.js', 'prefetch.bundle.js'],
	'scheduler.bundle.js': ['calendar.bundle.js', 'calendar.bundle~chrome53.js'],
	'scheduler.bundle~chrome53.js': ['calendar.bundle.js', 'calendar.bundle~chrome53.js'],
};

describe('worker bundle versions', () => {
	for (const [bundle, workers] of Object.entries(references)) {
		it(`${bundle} references the SHA-256 of each worker`, () => {
			const contents = readFileSync(new URL(`../../dist/${bundle}`, import.meta.url), 'utf8');
			for (const worker of workers) {
				const hash = createHash('sha256')
					.update(readFileSync(new URL(`../../dist/${worker}`, import.meta.url)))
					.digest('hex');
				const escaped = worker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
				const matches = [...contents.matchAll(new RegExp(`${escaped}([^'"\\s]*)`, 'g'))];
				assert.ok(matches.length, `${bundle} does not reference ${worker}`);
				for (const match of matches) {
					assert.equal(match[1], `?v=${hash}`, `${bundle} references an incorrect ${worker} version`);
				}
			}
		});
	}
});
