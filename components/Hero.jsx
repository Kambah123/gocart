'use client'
import { assets } from '@/assets/assets'
import { ArrowRightIcon, MapPin, Store } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import CategoriesMarquee from './CategoriesMarquee'

const Hero = () => {
    return (
        <div className='mx-6'>
            <div className='flex max-xl:flex-col gap-8 max-w-7xl mx-auto my-10'>
                <div className='relative flex-1 flex flex-col bg-green-100 rounded-3xl xl:min-h-100 overflow-hidden'>
                    <div className='p-6 sm:p-14 relative z-10'>
                        <div className='inline-flex items-center gap-2 bg-white/80 text-green-800 px-4 py-2 rounded-full text-xs sm:text-sm'>
                            <MapPin size={15} /> Starting in Kebbi State
                        </div>
                        <h1 className='text-3xl sm:text-5xl leading-[1.15] my-5 font-semibold text-slate-800 max-w-xl'>
                            Your community. Your businesses. All in one marketplace.
                        </h1>
                        <p className='text-slate-600 text-sm sm:text-base max-w-md leading-7'>
                            Discover products from local shops, independent vendors and growing businesses. Find what you need and support sellers in your community.
                        </p>
                        <div className='flex flex-wrap gap-3 mt-7'>
                            <Link href="/shop" className='inline-flex items-center gap-2 bg-slate-900 text-white text-sm py-3 px-6 rounded-full hover:bg-slate-700 transition'>Explore marketplace <ArrowRightIcon size={17} /></Link>
                            <Link href="/create-store" className='inline-flex items-center gap-2 bg-white text-slate-800 text-sm py-3 px-6 rounded-full hover:bg-slate-50 transition'><Store size={17} /> Become a seller</Link>
                        </div>
                    </div>
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -bottom-10 right-2 z-0 h-[26rem] w-[22rem] rounded-full blur-3xl"
                        style={{ background: "radial-gradient(ellipse at center, rgba(70, 190, 126, 0.28) 0%, rgba(200, 255, 218, 0.15) 48%, rgba(200, 255, 218, 0) 76%)" }}
                    />
                    <Image
                        className="sm:absolute bottom-0 right-0 md:right-5 w-full sm:max-w-xs opacity-95"
                        style={{ filter: "drop-shadow(0 18px 24px rgba(22, 101, 52, 0.18))" }}
                        src={assets.hero_model_img}
                        alt="Marketplace shopping inspiration"
                    />
                </div>
                <div className='flex flex-col md:flex-row xl:flex-col gap-5 w-full xl:max-w-sm text-sm text-slate-600'>
                    <Link href="/shop" className='flex-1 flex items-center justify-between w-full bg-orange-100 rounded-3xl p-6 px-8 group'>
                        <div><p className='text-2xl font-semibold text-slate-800 max-w-40'>Discover something new</p><p className='flex items-center gap-1 mt-4'>Browse products <ArrowRightIcon className='group-hover:ml-2 transition-all' size={18} /></p></div>
                        <Image className='w-32' src={assets.hero_product_img1} alt="Featured product" />
                    </Link>
                    <Link href="/create-store" className='flex-1 flex items-center justify-between w-full bg-blue-100 rounded-3xl p-6 px-8 group'>
                        <div><p className='text-2xl font-semibold text-slate-800 max-w-40'>Grow your local business</p><p className='flex items-center gap-1 mt-4'>Open your store <ArrowRightIcon className='group-hover:ml-2 transition-all' size={18} /></p></div>
                        <Image className='w-32' src={assets.hero_product_img2} alt="Products from local businesses" />
                    </Link>
                </div>
            </div>
            <CategoriesMarquee />
        </div>
    )
}

export default Hero
