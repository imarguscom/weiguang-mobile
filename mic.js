// Average each 1/16000 s of mono input, including at 44.1 kHz.
class VoiceCapture extends AudioWorkletProcessor{
 constructor(){
  super();this.frame=new Int16Array(8000);this.pos=0;
  this.phase=0;this.sum=0;this.count=0;this.done=false;
  this.port.onmessage=()=>{
   this.done=true;
   if(this.pos)this.port.postMessage(this.frame.slice(0,this.pos));
   this.port.postMessage(null)
  }
 }
 process(inputs){
  if(this.done)return false;
  const src=inputs[0][0];if(!src)return true;
  for(let i=0;i<src.length;i++){
   this.sum+=src[i];this.count++;this.phase+=16000;
   if(this.phase>=sampleRate){
    this.phase-=sampleRate;
    this.frame[this.pos++]=Math.max(-32768,Math.min(32767,this.sum/this.count*32768));
    this.sum=0;this.count=0;
    if(this.pos===this.frame.length){
     this.port.postMessage(this.frame,[this.frame.buffer]);
     this.frame=new Int16Array(8000);this.pos=0
    }
   }
  }
  return true
 }
}
registerProcessor('wg-mic',VoiceCapture)
