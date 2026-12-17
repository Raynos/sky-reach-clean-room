/** Normalised projected goal → inset arrow or a pin on the real goal.
 * X right, Y up. Do not use the lens's perspective divide for a point
 * behind the eye. "Behind" and "down to Underglow" are different trips. */
export function waypointFrame(
  w:number,h:number,layout:'portrait'|'landscape'|'desk',
  sx:number,sy:number,behind:boolean,
){
  const midX=w*.5,midY=h*.5;
  const touch=layout!=='desk',tall=layout==='portrait';
  const rawX=sx*midX, rawY=-sy*midY;
  if(behind){
    const factor=Math.min(1,Math.abs(sx));
    const side=sx>0?1:-1;
    const offset=tall?Math.min(midX-78,90+factor*96):Math.min(midX-62,midX*.41+midX*.32*factor);
    return {x:midX+side*offset,y:midY+Math.min(midY*.35,Math.max(0,midY-(touch?217:255)))*(1-factor),
      away:true,turn:true,angle:side*Math.PI*.5};
  }
  const top=tall?Math.min(159,midY*.65):layout==='desk'?78:Math.min(95,midY*.6);
  const base=tall?Math.min(273,midY*.72):layout==='desk'?Math.min(210,midY*.72):88;
  const left=tall?38:layout==='desk'?43:59;
  let right=tall?80:layout==='desk'?45:62;
  if(layout==='desk'&&sy>0&&midY+rawY<330)right=Math.min(midX*.48,256);
  if(layout==='landscape' && rawY>0) right+=Math.min(187,rawY*1.45);
  const f=Math.max(1,rawX/Math.max(1,midX-right),-rawX/Math.max(1,midX-left),
    rawY/Math.max(1,midY-base),-rawY/Math.max(1,midY-top));
  let dx=rawX/f;
  const dy=rawY/f;
  // When a steep dive drives a target off the bottom, leave the board,
  // horizon line, and rear silhouette readable.
  if(f>1 && dy>24 && Math.abs(dx)<58)dx=dx>0?58:-58;
  return {x:midX+dx,y:midY+dy,away:f>1,turn:false,angle:Math.atan2(rawX,-rawY)};
}
