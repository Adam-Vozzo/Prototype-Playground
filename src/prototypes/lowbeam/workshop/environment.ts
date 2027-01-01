import * as T from 'three'

/** Each column stores one cubemap face, with Three r187's prefiltered
 * levels stacked down to 8 pixels. A fifth-root curve retains the dark
 * concrete and the high radiance of exposed tubes in one lossless image. */
export function decodeProbe(image:HTMLImageElement) {
  const canvas=document.createElement('canvas')
  canvas.width=image.naturalWidth
  canvas.height=image.naturalHeight
  const size=canvas.width/6
  const ctx=canvas.getContext('2d')
  if(!ctx || canvas.height!==2*size)throw new Error('Invalid workshop reflection probe')
  ctx.drawImage(image,0,0)
  const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data
  const decode=new Uint16Array(256)
  for(let i=0;i<256;i++)decode[i]=T.DataUtils.toHalfFloat(32*(i/255)**5)
  const faces=[]
  for(let side=0;side<6;side++){
    const mipmaps=[]
    let row=0
    for(let n=size;n>=8;n>>=1){
      const data=new Uint16Array(n*n*4)
      for(let y=0;y<n;y++){
        let i=((row+y)*canvas.width+side*size)*4,j=y*n*4
        for(let x=0;x<n;x++,i+=4,j+=4){
          data[j]=decode[pixels[i]]
          data[j+1]=decode[pixels[i+1]]
          data[j+2]=decode[pixels[i+2]]
          data[j+3]=0x3c00
        }
      }
      row+=n
      mipmaps.push({width:n,height:n,data})
    }
    faces.push({width:size,height:size,mipmaps})
  }
  canvas.width=canvas.height=1
  return faces
}

export function environment(faces:ReturnType<typeof decodeProbe>){
  // The uncompressed RGBA path of CompressedCubeTexture takes a complete mip
  // chain per face, including mip zero. PMREMGenerator already filtered them.
  const map=new T.CompressedCubeTexture(faces,undefined,T.HalfFloatType)
  map.name='Workshop 06 · prefiltered light'
  map.isPMREMTexture=true
  map.colorSpace=T.LinearSRGBColorSpace
  map.minFilter=T.LinearMipmapLinearFilter
  map.needsUpdate=true
  return map
}
