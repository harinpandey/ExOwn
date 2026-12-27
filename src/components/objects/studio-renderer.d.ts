export type StudioState = {id:string;active:boolean;yaw:number;pitch:number;zoom:number};
export interface StudioRenderer {update(state:StudioState):void;capture(width:number,height:number,signal:AbortSignal):Promise<Blob>;dispose():void;}
export function createStudioRenderer(host:HTMLElement,onLost:()=>void):StudioRenderer;
