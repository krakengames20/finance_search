import {AsyncLocalStorage} from "node:async_hooks";
export type CycleContext={runId:string,questionId:number,resourceKey?:string};
export const cycleContext=new AsyncLocalStorage<CycleContext>();
export class CycleStopped extends Error{constructor(){super("This cycle was stopped. Saved results are retained.");this.name="CycleStopped"}}
