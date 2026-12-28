export function isWelcomeTypedScope(request:Request,asset:Record<string,unknown>):boolean;
export function serveWelcomeTypedMedia(input:{request:Request;asset:Record<string,unknown>;env:unknown;parseRange:(value:string|null,total:number)=>unknown;fetcher?:typeof fetch}):Promise<Response>;
