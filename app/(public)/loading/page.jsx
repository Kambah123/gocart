'use client'

import Loading from "@/components/Loading"
import { useRouter } from "next/navigation"
import { useEffect } from "react"

// Only same-origin, in-app paths are followed. Accepting an absolute or
// protocol-relative URL here would make this page an open redirect.
function safeNextUrl(value) {
    if (!value || typeof value !== "string") return null
    if (!value.startsWith("/") || value.startsWith("//")) return null
    return value
}

export default function LoadingPage() {
    const router = useRouter()

    useEffect(() => {
        const params = new URLSearchParams(window.location.search)
        const url = safeNextUrl(params.get('nextUrl'))

        if (url) {
            const timer = setTimeout(() => {
                router.replace(url)
            }, 8000)
            return () => clearTimeout(timer)
        }
    }, [router])

    return <Loading />
}
