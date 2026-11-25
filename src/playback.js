function riverSceneDensity(width,scale) {
  const narrow=width<620;
  return scale==='day'?(narrow?.055:.14):scale==='month'?(narrow?.038:.065):(narrow?.024:.035);
}

function riverEntrySpacing(left,right,density) {
  // The next marker must still be at the right edge when its predecessor reaches center.
  return Math.max(0,Math.ceil(((right-left)*.58-22)/density)+64);
}

function riverPlaybackEventOffset(segment) {
  return segment.start+segment.duration*.5;
}

function playbackSegments(start,readings,minimumSpacing=0) {
  function compile(items){
    const segments=[];
    let position=start,velocity=0;
    for(const reading of items){
      if(reading.to<=position) continue;
      const speed=(reading.to-reading.from)/reading.duration;
      if(reading.from>position){
        const distance=reading.from-position;
        const duration=Math.min(7500,560+1500*Math.sqrt(distance),distance/Math.max(velocity,speed));
        segments.push({from:position,to:reading.from,duration,
          startSlope:velocity*duration/distance,endSlope:speed*duration/distance});
        position=reading.from;
      }
      segments.push({...reading,from:position,duration:(reading.to-position)/speed,startSlope:1,endSlope:1});
      position=reading.to;velocity=speed;
    }
    let sum=0;
    for(const segment of segments){segment.start=sum;sum+=segment.duration;}
    return segments;
  }
  const segments=compile(readings);
  if(!minimumSpacing) return segments;
  const events=segments.filter(segment=>segment.recordId),durations=new Map();
  for(let i=1;i<events.length;i++){
    const previous=events[i-1],next=events[i];
    const gap=riverPlaybackEventOffset(next)-riverPlaybackEventOffset(previous);
    if(gap>=minimumSpacing) continue;
    const required=(previous.duration+next.duration)/2+minimumSpacing-gap;
    for(const segment of [previous,next]){
      durations.set(segment.recordId,Math.max(durations.get(segment.recordId)||segment.duration,required));
    }
  }
  if(!durations.size) return segments;
  // Only dense neighbors slow down. Recompile travel easing against their new reading speeds.
  return compile(readings.map(reading=>({...reading,
    duration:Math.max(reading.duration,durations.get(reading.recordId)||0)})));
}

function remapPlaybackOffset(previous,next,offset) {
  const segment=previous.find(item=>offset>=item.start&&offset<item.start+item.duration);
  if(!segment) return null;
  const match=next.find(item=>item.recordId===segment.recordId&&item.from===segment.from&&item.to===segment.to);
  return match?match.start+(offset-segment.start)/segment.duration*match.duration:null;
}
