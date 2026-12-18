'use client'
import { useEffect, useState } from 'react'
import { Provider, useDispatch } from 'react-redux'
import {connectCart} from "@/lib/cart-sync.mjs"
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
    let storage
    try {storage=window.localStorage}catch{}
    return connectCart({store,storage,restore:restoreCart,auth:browserClient().auth,send:fetch})
  },[store])
  return <Provider store={store}><MarketplaceDataLoader />{children}</Provider>
}
