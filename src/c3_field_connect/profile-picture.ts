// Private inline-media custody follows the recovered My Sparks intake. These
// are implementation limits for the proposed card, not a new PAC or uploader.
export type PictureBytes={mime:string;bytes:number;sha256:string;width:number;height:number;bytes_base64?:string}
export type ProfilePicture={original:PictureBytes;derivative:PictureBytes&{bytes_base64:string;original_sha256:string;metadata_removed:true};crop:{x:number;y:number;size:number};rights:"owner_created"|"owner_permitted";provenance:string}
export type PictureFrame={original:PictureBytes&{bytes_base64:string};image:HTMLImageElement;url:string}
export const pictureLimits={original:1_000_000,derivative:100_000,edge:512,pixels:16_000_000}
const hash=async(b:Uint8Array)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',Uint8Array.from(b).buffer)),v=>v.toString(16).padStart(2,'0')).join('')
export function pictureBase64(b:Uint8Array){let s='';for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode(...b.subarray(i,i+32768));return btoa(s)}
export function pictureBytes(s:string){return Uint8Array.from(atob(s),v=>v.charCodeAt(0))}
function webp(b:Uint8Array){return b.length>=16&&String.fromCharCode(...b.subarray(0,4))==='RIFF'&&String.fromCharCode(...b.subarray(8,12))==='WEBP'}
// Canvas codecs may emit a generic ICC profile. Strip metadata from the new
// derivative, retain static codec/alpha chunks, and rebuild the exact RIFF size.
// The private original is never passed through this transformation.
function cleanDerivative(bytes:Uint8Array){
 if(!webp(bytes))throw Error('The picture derivative could not be verified.')
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),chunks:Uint8Array[]=[]
 if(view.getUint32(4,true)!==bytes.length-8)throw Error('The picture derivative has an invalid length.')
 let offset=12,codecs=0
 while(offset<bytes.length){
  if(offset+8>bytes.length)throw Error('The picture derivative has an invalid chunk.')
  const tag=String.fromCharCode(...bytes.subarray(offset,offset+4)),length=view.getUint32(offset+4,true),end=offset+8+length+(length%2)
  if(end>bytes.length)throw Error('The picture derivative has an invalid chunk length.')
  if(['VP8X','ALPH','VP8 ','VP8L'].includes(tag)){
   const chunk=bytes.slice(offset,end)
   if(tag==='VP8X'){if(length!==10)throw Error('The picture derivative has an invalid header.');chunk[8]&=16}
   if(tag==='VP8 '||tag==='VP8L')codecs++
   chunks.push(chunk)
  }else if(!['ICCP','EXIF','XMP '].includes(tag))throw Error('The picture derivative is not a supported static image.')
  offset=end
 }
 if(codecs!==1)throw Error('The picture derivative needs one static image.')
 const size=12+chunks.reduce((n,c)=>n+c.length,0),out=new Uint8Array(size)
 out.set(bytes.subarray(0,12));new DataView(out.buffer).setUint32(4,size-8,true)
 offset=12;for(const chunk of chunks){out.set(chunk,offset);offset+=chunk.length}
 return out
}
function mime(b:Uint8Array){
 if(b[0]===255&&b[1]===216&&b[2]===255&&b.at(-2)===255&&b.at(-1)===217)return 'image/jpeg'
 if([137,80,78,71,13,10,26,10].every((v,i)=>b[i]===v))return 'image/png'
 if(webp(b))return 'image/webp'
 throw Error('Choose a JPEG, PNG or WebP picture.')
}
export async function openPicture(bytes:Uint8Array,expected?:PictureBytes):Promise<PictureFrame>{
 if(bytes.length<16||bytes.length>pictureLimits.original)throw Error('Pictures must be no larger than 1 MB.')
 const type=mime(bytes),sha=await hash(bytes)
 if(expected&&(expected.sha256!==sha||expected.bytes!==bytes.length||expected.mime!==type))throw Error('The private original did not match the saved picture.')
 const url=URL.createObjectURL(new Blob([Uint8Array.from(bytes).buffer],{type})),image=new Image()
 try{
  await new Promise<void>((resolve,reject)=>{image.onload=()=>resolve();image.onerror=()=>reject(Error('That picture could not be decoded.'));image.src=url})
  const width=image.naturalWidth,height=image.naturalHeight
  if(width<16||height<16||width>8192||height>8192||width*height>pictureLimits.pixels)throw Error('Choose a picture with smaller pixel dimensions.')
  if(expected&&(expected.width!==width||expected.height!==height))throw Error('The original picture dimensions changed.')
  return {image,url,original:{mime:type,bytes:bytes.length,sha256:sha,width,height,bytes_base64:pictureBase64(bytes)}}
 }catch(error){URL.revokeObjectURL(url);throw error}
}
export function drawPictureCrop(canvas:HTMLCanvasElement,frame:PictureFrame,crop:ProfilePicture['crop']){
 if(![crop.x,crop.y,crop.size].every(n=>Number.isFinite(n)&&n>=0&&n<=1)||crop.size<.1)throw Error('The crop is outside the picture.')
 const side=Math.min(frame.original.width,frame.original.height)*crop.size
 canvas.width=pictureLimits.edge;canvas.height=pictureLimits.edge
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('Picture editing is unavailable in this browser.')
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high'
 ctx.drawImage(frame.image,crop.x*(frame.original.width-side),crop.y*(frame.original.height-side),side,side,0,0,pictureLimits.edge,pictureLimits.edge)
}
export async function formPicture(canvas:HTMLCanvasElement,frame:PictureFrame,crop:ProfilePicture['crop'],rights:ProfilePicture['rights'],provenance:string):Promise<ProfilePicture>{
 if(!['owner_created','owner_permitted'].includes(rights)||!provenance.trim()||provenance.trim().length>1000)throw Error('Record your picture rights and source before using this crop.')
 drawPictureCrop(canvas,frame,crop)
 for(const quality of [.9,.75,.6,.4,.2]){
  const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/webp',quality))
  if(!blob||blob.type!=='image/webp')throw Error('This browser could not prepare the picture safely.')
  const bytes=cleanDerivative(new Uint8Array(await blob.arrayBuffer()));if(bytes.length>pictureLimits.derivative)continue
  return {original:frame.original,derivative:{mime:'image/webp',bytes:bytes.length,sha256:await hash(bytes),width:pictureLimits.edge,height:pictureLimits.edge,bytes_base64:pictureBase64(bytes),original_sha256:frame.original.sha256,metadata_removed:true},crop:{...crop},rights,provenance:provenance.trim()}
 }
 throw Error('The cropped picture is too large. Choose a simpler or smaller picture.')
}
export async function picturePreviewBlob(p:ProfilePicture){
 const d=p?.derivative
 if(!d||d.mime!=='image/webp'||d.width!==pictureLimits.edge||d.height!==pictureLimits.edge||d.original_sha256!==p.original?.sha256||d.metadata_removed!==true||typeof d.bytes_base64!=='string'||d.bytes_base64.length>133336)throw Error('The saved picture is unavailable.')
 const bytes=pictureBytes(d.bytes_base64)
 if(bytes.length!==d.bytes||bytes.length>pictureLimits.derivative||!webp(bytes)||await hash(bytes)!==d.sha256)throw Error('The saved picture did not match its recorded version.')
 return new Blob([bytes],{type:'image/webp'})
}
