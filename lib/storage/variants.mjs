// The ImageKit web-folder origin points to the public kebbimart-images bucket.
// Persist the Supabase URL, and derive variants only when rendering an image.
export function variant(src,width,endpoint=process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT,origin=process.env.NEXT_PUBLIC_SUPABASE_URL){
 if(!endpoint||!origin||typeof src!=="string")return src
 const base=origin.replace(/\/+$/,"")+"/storage/v1/object/public/kebbimart-images/"
 const target=endpoint.replace(/\/+$/,"")
 if(!/^https:\/\/ik\.imagekit\.io\/[\w-]+(?:\/[\w-]+)*$/.test(target)||!src.startsWith(base))return src
 const file=src.slice(base.length)
 if(!/^[a-f0-9-]{36}\/(products|storefronts|profiles|categories)\/[a-f0-9-]{36}\.(webp|png|jpg|avif)$/i.test(file))return src
 const size=width<=100?200:width<=480?640:1200
 return target+"/tr:w-"+size+",q-80/"+file
}