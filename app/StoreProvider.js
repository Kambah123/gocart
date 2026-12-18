'use client'
import { useEffect, useState } from 'react'
import { Provider, useDispatch } from 'react-redux'
import { cleanCart, cartKey, mergeCart } from "@/lib/cart.mjs"
import { restoreCart } from "@/lib/features/cart/cartSlice"
import { browserClient } from "@/lib/auth/client"
import { makeStore } from '../lib/store'
import { setProduct, catalogError } from '@/lib/features/product/productSlice'

function MarketplaceDataLoader() {
  const dispatch = useDispatch()
  useEffect(() => {
    let active = true
    fetch('/api/products', { cache: 'no-store' })
      .then(async (response) => {
        const data = await response.json()
        if (!response.ok) throw new Error(data.error || 'Unable to load marketplace products.')
        if (active) dispatch(setProduct(data.products || []))
      })
      .catch((error) => {
        console.error('Marketplace catalog could not be loaded:', error.message)
        if (active) dispatch(catalogError())
      })
    return () => { active = false }
  }, [dispatch])
  return null
}

export default function StoreProvider({ children }) {
  // Lazy initialiser: created once per client, without reading a ref during render.
  const [store] = useState(() => makeStore())
  useEffect(()=>{
    let current=null, stop, alive=true
    function read(key){
      try { return cleanCart(JSON.parse(localStorage.getItem(key))) } catch { return {} }
    }
    function change(id){
      const key=cartKey(id)
      if(!alive || current===key)return
      stop?.()
      const guest=cartKey(null)
      const first=current===null
      current=key
      let cart=mergeCart(read(key),id?read(guest):{})
      if(first)cart=mergeCart(cart,store.getState().cart.cartItems)
      store.dispatch(restoreCart(cart))
      let last
      function persist(){
        const items=store.getState().cart.cartItems
        if(items===last)return
        last=items
        try { localStorage.setItem(key,JSON.stringify(items)); if(id)localStorage.removeItem(guest) } catch {}
      }
      persist()
      stop=store.subscribe(persist)
    }
    const {data:{subscription}}=browserClient().auth.onAuthStateChange((event,session)=>{
      if(session || event==="SIGNED_OUT" || event==="INITIAL_SESSION") change(session?.user?.id)
    })
    return ()=>{alive=false;stop?.();subscription.unsubscribe()}
  },[store])
  return <Provider store={store}><MarketplaceDataLoader />{children}</Provider>
}
