"use client"
import Image from "next/image"
import {useState} from "react"
import {variant} from "@/lib/storage/variants.mjs"
export default function MarketImage({src,width,alt="",...props}){
 const [failed,setFailed]=useState(null)
 if(!src)return <span className="inline-block rounded-lg bg-emerald-50 p-2 text-xs text-emerald-900">KM</span>
 const url=failed===src?src:variant(src,width)
 return <Image {...props} unoptimized src={url} width={width} alt={alt} onError={()=>{if(url!==src)setFailed(src)}}/>
}