// Pixel rectangles in the print master's top-left coordinates. All labels
// stay on one sheet. Keep sampling just inside each plate at lower mips.
export const plates=[
  [0,0,1024,552],      // hot udon bill
  [0,640,1000,112],    // station name
  [0,752,640,112],     // hours
  [1024,0,224,640],    // beacon
  [1248,0,288,432],    // night ferry poster
  [1248,432,288,208],  // bay number
  [640,752,896,112],   // drinks
  [0,552,256,88], [256,552,256,88], [512,552,160,88],
  [672,552,88,88], [760,552,128,88], [888,552,136,88],
  [1000,640,536,112],  // steam kitchen
  [0,864,288,144], [288,864,288,144], [576,864,320,144],
  [896,864,320,144], [1216,864,320,144],
  [0,1008,632,128], [632,1008,392,128], [1024,1008,512,128],
  [0,1136,384,400], [384,1136,448,400],
  [832,1136,192,128], [832,1264,192,128], [832,1392,192,144],
  [1024,1136,512,120], [1024,1256,512,140], [1024,1396,512,140],
] as const

// Overprint the old collection instruction in the existing plate. Keep
// its size and the face order used by the kiosk's baked lighting.
export function nightPrint(master:HTMLImageElement) {
  const sheet=document.createElement('canvas')
  sheet.width=master.naturalWidth
  sheet.height=master.naturalHeight
  const c=sheet.getContext('2d')!
  c.drawImage(master,0,0)
  const [x,y,w,h]=plates[18]
  c.translate(x,y)
  c.fillStyle='#ded3b5'
  c.fillRect(0,0,w,h)
  c.strokeStyle='#474c49'
  c.lineWidth=4
  c.strokeRect(8,8,w-16,h-16)
  c.textAlign='center'
  c.fillStyle='#394343'
  c.font='bold 49px "Yu Gothic",Meiryo,sans-serif'
  c.fillText('販売休止中',w/2,66,w-40)
  c.font='900 53px Arial,sans-serif'
  c.fillText('CLOSED',w/2,121,w-52)
  return sheet
}
