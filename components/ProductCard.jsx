'use client'
import { SparklesIcon, StarIcon } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import React from 'react'
import { getProductImage } from '@/lib/catalog/product-image'

const ProductCard = ({ product }) => {
    const currency = process.env.NEXT_PUBLIC_CURRENCY_SYMBOL || '₦';
    const rating = product.rating?.length
        ? Math.round(product.rating.reduce((acc, curr) => acc + curr.rating, 0) / product.rating.length)
        : 0;

    return (
        <div className='group max-xl:mx-auto'>
            <Link href={`/product/${product.id}`}>
                <div className='relative bg-[#F5F5F5] h-40 sm:w-60 sm:h-68 rounded-lg flex items-center justify-center'>
                    <Image width={500} height={500} className='max-h-30 sm:max-h-40 w-auto group-hover:scale-115 transition duration-300' src={getProductImage(product.images)} alt={product.name} />
                    {product.isFeatured && <span className='absolute left-2 top-2 flex items-center gap-1 rounded-full bg-[#00502E] px-2 py-1 text-[10px] font-medium text-white'><SparklesIcon size={11} /> Featured</span>}
                </div>
                <div className='flex justify-between gap-3 text-sm text-slate-800 pt-2 max-w-60'>
                    <div>
                        <p>{product.name}</p>
                        <div className='flex' aria-label={`Rated ${rating} out of 5`}>
                            {Array(5).fill('').map((_, index) => <StarIcon key={index} size={14} className='text-transparent mt-0.5' fill={rating >= index + 1 ? "#00C950" : "#D1D5DB"} />)}
                        </div>
                    </div>
                    <p>{currency}{Number(product.price).toLocaleString('en-NG')}</p>
                </div>
            </Link>
            {product.store?.username && (
                <Link href={`/shop/${product.store.username}`} className='mt-1 inline-block max-w-60 truncate text-xs text-[#00502E] hover:underline'>
                    {product.store.name || `@${product.store.username}`}
                </Link>
            )}
        </div>
    )
}

export default ProductCard
