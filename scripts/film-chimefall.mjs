// Record the actual browser mix and gameplay together. Never send sound
// to the host's speakers, even when we are checking the master output.
export function recordDeck(){
  const connect=AudioNode.prototype.connect;
  AudioNode.prototype.connect=function(...args){
    if(args[0]===this.context.destination&&!window.deckMix){
      const tap=this.context.createMediaStreamDestination();
      window.startDeck=(canvas)=>{
      const light=window.filmDeck==='light';
      const stream=canvas?canvas.captureStream(light?20:25):tap.stream;
      if(canvas)stream.addTrack(tap.stream.getAudioTracks()[0]);
      const recorder=new MediaRecorder(stream,{mimeType:canvas?'video/webm;codecs='+(light?'vp8':'vp9')+',opus':'audio/webm;codecs=opus',audioBitsPerSecond:192000,videoBitsPerSecond:2400000});
      const chunks=[];
      window.deckMix=new Promise(resolve=>{
        recorder.ondataavailable=e=>chunks.push(e.data);
        recorder.onstop=()=>{
          const reader=new FileReader();
          reader.onload=()=>resolve(reader.result.split(',').at(-1));
          reader.readAsDataURL(new Blob(chunks,{type:recorder.mimeType}));
        };
      });
      window.stopDeck=()=>recorder.stop();
      recorder.start();
      };
      if(window.filmFirst)window.startDeck(document.querySelector(window.filmFirst));
      else if(!window.filmDeck)window.startDeck();
      connect.call(this,tap);
    }
    return connect.apply(this,args);
  };
}
