// vim: tabstop=8 softtabstop=0 noexpandtab shiftwidth=8 nosmarttab

import { Scheduler } from '../scheduler.js';

export {};

declare global {
	var dsbunny: {
		scheduler: Scheduler;
	};
}
