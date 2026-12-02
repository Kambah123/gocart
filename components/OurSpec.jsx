import React from 'react'
import Title from './Title'
import { ourSpecsData } from '@/assets/assets'

const OurSpecs = () => (
    <section className="px-6 my-20 max-w-6xl mx-auto">
        <Title visibleButton={false} title="Why shop with KebbiMart?" description="A simple way to discover products and shop from businesses around you." />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 gap-y-10 mt-20">
            {ourSpecsData.map((item) => (
                <div className="relative min-h-44 px-8 py-10 flex flex-col items-center justify-center w-full text-center border rounded-lg group" style={{ backgroundColor: item.accent + "10", borderColor: item.accent + "30" }} key={item.title}>
                    <h3 className="text-slate-800 font-medium">{item.title}</h3>
                    <p className="text-sm text-slate-600 mt-3">{item.description}</p>
                    <div className="absolute -top-5 text-white size-10 flex items-center justify-center rounded-md group-hover:scale-105 transition" style={{ backgroundColor: item.accent }}><item.icon size={20} /></div>
                </div>
            ))}
        </div>
    </section>
);

export default OurSpecs
