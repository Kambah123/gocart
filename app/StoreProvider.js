'use client'
import { useEffect, useRef } from 'react'
import { Provider, useDispatch } from 'react-redux'
import { makeStore } from '../lib/store'
import { setProduct } from '@/lib/features/product/productSlice'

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
        if (active) dispatch(setProduct([]))
      })
    return () => { active = false }
  }, [dispatch])
  return null
}

export default function StoreProvider({ children }) {
  const storeRef = useRef(undefined)
  if (!storeRef.current) storeRef.current = makeStore()
  return <Provider store={storeRef.current}><MarketplaceDataLoader />{children}</Provider>
}
