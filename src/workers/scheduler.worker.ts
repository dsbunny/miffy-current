// vim: tabstop=8 softtabstop=0 noexpandtab shiftwidth=8 nosmarttab
// Copyright 2025 Digital Signage Bunny Corp. Use of this source code is
// governed by an MIT-style license that can be found in the LICENSE file or at
// https://opensource.org/licenses/MIT.

/// <reference path="./types/global.d.ts" />

declare const self: DedicatedWorkerGlobalScope;

import 'core-js/stable';
import * as Comlink from 'comlink';
import { DateTime } from 'luxon';
import { SchedulerWorker } from '../lib/scheduler.js';
import { BasicScheduler } from '../lib/basic-scheduler.js';
import { HashDecl, ScopedMediaDecl } from '../lib/media.js';

console.info('SCHEDULER: WebWorker started.');
self.dsbunny = { scheduler: new BasicScheduler() };
self.dsbunny.scheduler.autoplay = false;
self.dsbunny.scheduler.addEventListener('loadeddata', () => {
	console.log(`SCHEDULER: Media list loaded.`);
	(async() => {
		for(const sources of self.dsbunny.scheduler.sources) {
			console.log(`SCHEDULER: Preparing scope "${sources.scope}" with ${sources.entries.length} entries.`);
			await renderer.setSources(sources.scope, sources.entries);

			console.log(`SCHEDULER: Scope "${sources.scope}" ready.`);
			// Scope content is loaded and ready for usage.
			sources.isReady = true;
		}
	})();
});

let statePort: MessagePort | undefined;
let update_id: number | undefined;
let renderer: any;

// An equivalent to self.requestAnimationFrame() or self.requestIdleCallback()
// that runs at a constant fixed frequency.
const interval = 1000 / 10 /* 10 Hz */;
let lastTime = 0;
function requestUpdate(callback: Function): number {
	const now = performance.now();
	const target = Math.max(0, interval - (now - lastTime));
	const id = self.setTimeout(() => callback(now + target), target);
	lastTime = now + target;
	return id;
}
function clearUpdate(id: number): void {
	self.clearTimeout(id);
}

Comlink.expose({
	setStatePort(
		port: MessagePort,
	): void {
		statePort = port;
		if(statePort instanceof MessagePort) {
			console.log(`SCHEDULER: Received "statePort" ${statePort}.`);
			renderer = Comlink.wrap(statePort);
		}
	},
	exposeNetwork(
		join: (decl: any) => Promise<void>,
		leave: () => Promise<void>,
	): void {
		self.dsbunny.scheduler.exposeNetwork(join, leave);
	},
	setSource(
		src: string,
		expires: string,
		size: number,
		hash: HashDecl,
		integrity: string,
		md5: string,
	): void {
		console.log(`SCHEDULER: ${JSON.stringify({src, expires, size, hash, integrity, md5})}`);
		self.dsbunny.scheduler.src_md5 = md5;
		self.dsbunny.scheduler.src_integrity = integrity;
		self.dsbunny.scheduler.src_hash = hash;
		self.dsbunny.scheduler.src_size = size;
		self.dsbunny.scheduler.src_expires = expires;
		self.dsbunny.scheduler.src = src;
	},
	// Plural meaning sources of set source.
	getScopedSources(): ScopedMediaDecl[] {
		return self.dsbunny.scheduler.sources;
	},
	async play(): Promise<void> {
		await self.dsbunny.scheduler.play();
		prepareNextUpdate();
	},
	pause(): void {
		if(typeof update_id === "number") {
			clearUpdate(update_id);
			update_id = undefined;
		}
	},
} satisfies SchedulerWorker);

// Run one step of the scheduler state engine.  Note we use the real-time clock
// instead of the performance counter as we need to refer to calendar
// entries for starting and stopping schedules.
function update(_timestamp: DOMHighResTimeStamp): void {
//	console.log("update", timestamp);
	(async () => {
		try {
			const now = DateTime.local();
			self.dsbunny.scheduler.update(now);
			// Serialize the state to forward to the renderer.
			if(typeof renderer !== 'undefined') {
				const state = self.dsbunny.scheduler.state(now);
				await renderer.setState(state);
			}
			prepareNextUpdate();
		} catch(ex: any) {
			console.warn("SCHEDULER:", ex);
		}
	})();
}

function prepareNextUpdate(): void {
//	console.log("prepareNextUpdate");
	update_id = requestUpdate((timestamp: DOMHighResTimeStamp) => update(timestamp));
}
