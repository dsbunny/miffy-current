// vim: tabstop=8 softtabstop=0 noexpandtab shiftwidth=8 nosmarttab

import type { Scheduler } from '../../lib/scheduler.js';

export {};

declare global {
	interface WorkerGlobalScope {
		dsbunny: {
			scheduler: Scheduler;
		};
	}
}
