// Copyright 2025 Digital Signage Bunny Corp. Use of this source code is
// governed by an MIT-style license that can be found in the LICENSE file or at
// https://opensource.org/licenses/MIT.

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import replace from '@rollup/plugin-replace';
import esm from './rollup.esm.mjs';
import systemjs from './rollup.systemjs.mjs';

const workerPaths = [
	'./dist/scheduler.bundle~chrome53.js',
	'../dist/scheduler.bundle.js',
	'./prefetch.bundle.js',
	'../dist/calendar.bundle~chrome53.js',
	'../dist/calendar.bundle.js',
];

function versionWorkers() {
	const values = Object.fromEntries(workerPaths.map(path => [
		`'${path}'`,
		() => {
			const filename = path.substring(path.lastIndexOf('/') + 1);
			const hash = createHash('sha256').update(readFileSync(`dist/${filename}`)).digest('hex');
			return `'${path}?v=${hash}'`;
		},
	]));
	return replace({ values, delimiters: ['', ''], preventAssignment: true });
}

const all = [...esm, ...systemjs];
const workerFiles = [
	'dist/calendar.bundle.js',
	'dist/calendar.bundle~chrome53.js',
	'dist/prefetch.bundle.js',
	'dist/scheduler.bundle.js',
	'dist/scheduler.bundle~chrome53.js',
];
const workers = workerFiles.map(file => {
	const config = all.find(config => config.output.file === file);
	if (!config) throw new Error(`Missing worker bundle configuration: ${file}`);
	return config;
});
export default [
	...workers,
	...all.filter(config => !workerFiles.includes(config.output.file)),
].map(config => ({
	...config,
	plugins: [versionWorkers(), ...config.plugins],
}));
