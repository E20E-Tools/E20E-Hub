export const primary:string,base:string,expertise:string;
export function answer(token:string | null | undefined,system:string,user:string,signal?:AbortSignal,fallback?:boolean):Promise<string>;
export function gateway(token:string | null | undefined,body:Record<string,unknown>,signal?:AbortSignal|null,allowFallback?:boolean,send?:(url:string,init:RequestInit)=>Promise<Response>):Promise<Response>;
export function archiFetch(token:string | null | undefined):typeof fetch;
export const policy:{enabled:boolean,fallback:boolean,maxTokens:number},backup:string;

export function record(action:string,payload?:unknown,actor?:string):Promise<any>;
export function settings(ctx?:unknown):Promise<{config:{enabled:boolean,primary:string,fallback:boolean,maxTokens:number},other:string}>;
export function measure(data:unknown):Promise<void>;
