import { CanvasTexture, DoubleSide, MeshStandardMaterial, SRGBColorSpace } from 'three'

// One small sheet per active challenger. The upper door, lower sill, backlight
// and model badge use separate strips, with margins for the mip levels.
export function rivalMarks(){
  const sheet=document.createElement('canvas')
  sheet.width=1024
  sheet.height=512
  const g=sheet.getContext('2d')!
  const map=new CanvasTexture(sheet)
  map.colorSpace=SRGBColorSpace
  map.anisotropy=4
  const material=new MeshStandardMaterial({side:DoubleSide,map,alphaTest:.34,roughness:.46,metalness:.12,
    emissiveMap:map,emissive:0x8f98a3,emissiveIntensity:.17})
  const ink='#131825',pearl='#eee8d8'
  const number=['71','31','46','84','01']
  let previous=-1
  const polygon=(color:string,points:number[])=>{
    g.beginPath()
    for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1])
    g.fillStyle=color
    g.fill()
  }
  function lettering(word:string,x:number,y:number,em:number,color:string,max:number) {
    g.save()
    g.translate(x,y)
    g.transform(1,0,-.21,1,0,0)
    g.font='900 '+em+'px Arial,sans-serif'
    g.textAlign='center'
    g.textBaseline='middle'
    g.fillStyle=color
    g.fillText(word,0,0,max)
    g.restore()
  }
  function arc(color:string,x:number,y:number,r:number,width:number,from:number,to:number) {
    g.strokeStyle=color
    g.lineWidth=width
    g.beginPath()
    g.arc(x,y,r,from,to)
    g.stroke()
  }
  function draw(id:number,name:string){
    if(previous===id)return
    previous=id
    g.clearRect(0,0,1024,512)
    const accent=['#fcd6a1','#b4d3f7','#ffcb62','#f2a2da','#ea3b32'][id]
    const n=number[id]
    g.save()
    g.beginPath()
    g.rect(0,0,1024,132)
    g.clip()
    if(id===0) {
      // Wake and triangular sails.
      polygon(ink,[12,117,182,82,620,91,1019,37,711,124,6,122])
      polygon(pearl,[0,104,171,65,601,85,1024,33,723,96,136,87])
      polygon(ink,[151,65,266,7,235,68])
      polygon(ink,[263,69,287,6,401,73])
      polygon(accent,[75,114,504,114,13,131])
    }else if(id===1) {
      // Opposed converging corners.
      polygon(ink,[0,132,346,11,670,11,1024,132,829,132,612,54,394,54,189,132])
      polygon(accent,[0,119,358,0,624,0,1024,116,989,123,616,23,348,23,36,127])
      polygon(pearl,[107,132,458,36,562,36,910,132,769,128,534,58,454,58,249,127])
    }else if(id===2){
      // A paper route number in a block of newsprint.
      polygon(ink,[37,132,184,0,438,0,344,132])
      polygon(pearl,[148,126,245,5,399,5,317,126])
      lettering(n,272,69,133,ink,135)
      for(let i=0;i<7;i++){
        const y=11+17*i
        polygon(ink,[454-y*.55,y,950-i*52,y,944-i*52,y+7,450-y*.55,y+7])
      }
    }else if(id===3){
      // Broken carrier wave.
      for(let k=0;k<53;k++){
        const x=10+19*k
        const h=7+Math.abs(Math.sin(k*.49)*Math.sin(k*.177))*56
        polygon(k%5===0?pearl:accent,[x+9,66-h,x+20,66-h,x+8,66+h,x-3,66+h])
      }
    }else{
      // Paired vermilion arcs.
      arc(accent,263,66,51,17,.65,5.77)
      arc(accent,263,66,33,6,1.55,6.18)
      polygon(accent,[320,47,977,62,320,73])
      polygon(accent,[208,36,28,47,198,58])
    }
    g.restore()

    // A dark rocker stripe below the rub strip. The number also reads in
    // passing from the passenger side because the UVs follow the camera.
    polygon(ink,[10,245,85,161,853,161,988,239,912,250])
    polygon(accent,[83,157,864,157,990,224,856,169,78,169])
    lettering('O R C A    /    3 2 T',428,209,55,accent,615)
    lettering(n,790,207,77,pearl,107)
    // Rear name tape with a clipped end, high in the back window.
    polygon(ink,[43,419,138,274,948,274,859,419])
    polygon(accent,[20,415,115,274,138,274,42,415])
    polygon(accent,[754,274,950,274,853,419,669,419])
    lettering(name.toUpperCase().split('').join(' '),410,353,103,pearl,527)
    lettering(n,805,352,131,ink,133)
    lettering('O R C A',151,473,70,pearl,277)
    lettering('32T',397,474,73,accent,145)
    // Windshield tape lives beside the grille badge. Match the race
    // numbers on the rear glass and keep clear margins for the mip chain.
    g.save()
    g.translate(516,431)
    g.beginPath();g.rect(0,0,500,78);g.clip()
    const crew=['LAST FERRY','BLIND CORNER','PAPER ROUTE','DEAD RADIO','FULL CIRCLE'][id]
    if(id===0){
      polygon(ink,[0,0,500,0,500,55,329,67,0,58])
      polygon(accent,[0,0,118,0,89,64,0,65])
      polygon(accent,[108,64,369,64,324,73])
      lettering(n,57,36,66,ink,78)
      lettering(crew,294,33,51,pearl,323)
    }else if(id===1){
      polygon('#132331',[0,0,500,0,500,76,0,76])
      for(const x of [11,40,435,464])polygon(accent,[x,5,x+20,5,x+4,71,x-16,71])
      lettering(crew,241,39,52,pearl,342)
    }else if(id===2){
      polygon(accent,[14,3,498,3,481,72,0,72])
      lettering(crew,189,42,62,ink,308)
      polygon(ink,[373,2,494,2,479,78,356,78])
      lettering(n,426,39,71,pearl,93)
    }else if(id===3){
      polygon('#371d35',[31,2,500,2,466,72,0,72])
      lettering(crew,205,42,57,pearl,299)
      for(let k=0;k<7;k++){
        const x=371+13*k,h=9+Math.abs(Math.sin(k*1.72))*24
        polygon(accent,[x+9,39-h,x+15,39-h,x+7,39+h,x+1,39+h])
      }
    }else{
      polygon('#130f12',[0,0,500,0,500,77,0,77])
      polygon(accent,[0,0,97,0,77,77,0,77])
      polygon(accent,[431,17,503,17,503,27,411,27])
      polygon(accent,[411,46,503,46,503,56,431,56])
      lettering(crew,257,41,55,pearl,291)
      lettering(n,44,38,66,pearl,69)
    }
    g.restore()
    map.needsUpdate=true
  }
  return { draw, material, dispose:()=>map.dispose() }
}
