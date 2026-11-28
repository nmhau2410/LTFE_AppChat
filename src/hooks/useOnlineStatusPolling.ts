import { useEffect, useMemo } from 'react'
import { useAppDispatch } from '@/store/hooks'
import { checkMultipleUsersOnline } from '@/store/slices/userSlice'

export const ONLINE_POLL_INTERVAL_MS = 45_000

type AppDispatch = ReturnType<typeof useAppDispatch>

const subscribers = new Map<number, string[]>()
let nextSubscriberId = 0
let timer: ReturnType<typeof setInterval> | null = null
let inFlight = false
let dispatchRef: AppDispatch | null = null
let visibilityListenerAttached = false

const getWatchedUsers = () => {
    const all = new Set<string>()
    subscribers.forEach((names) => names.forEach((n) => all.add(n)))
    return Array.from(all)
}

const isTabVisible = () => typeof document === 'undefined' || document.visibilityState === 'visible'

const refresh = async (usernames: string[] = getWatchedUsers()) => {
    if (!dispatchRef || inFlight || usernames.length === 0 || !isTabVisible()) return
    inFlight = true
    try {
        await dispatchRef(checkMultipleUsersOnline({ usernames, force: true }))
    } finally {
        inFlight = false
    }
}

const stopTimer = () => {
    if (timer !== null) {
        clearInterval(timer)
        timer = null
    }
}

const startTimer = () => {
    if (timer !== null || subscribers.size === 0 || !isTabVisible()) return
    timer = setInterval(() => void refresh(), ONLINE_POLL_INTERVAL_MS)
}

const handleVisibilityChange = () => {
    if (isTabVisible()) {
        void refresh()
        startTimer()
    } else {
        stopTimer()
    }
}

const ensureVisibilityListener = () => {
    if (visibilityListenerAttached || typeof document === 'undefined') return
    document.addEventListener('visibilitychange', handleVisibilityChange)
    visibilityListenerAttached = true
}

const removeVisibilityListenerIfIdle = () => {
    if (!visibilityListenerAttached || subscribers.size > 0) return
    document.removeEventListener('visibilitychange', handleVisibilityChange)
    visibilityListenerAttached = false
}

export default function useOnlineStatusPolling(usernames: readonly (string | null | undefined)[]) {
    const dispatch = useAppDispatch()

    const key = useMemo(
        () =>
            Array.from(new Set(usernames.map((u) => u?.trim() ?? '').filter(Boolean)))
                .sort()
                .join('\n'),
        [usernames],
    )

    useEffect(() => {
        const names = key ? key.split('\n') : []
        if (names.length === 0) return

        dispatchRef = dispatch
        const before = new Set(getWatchedUsers())
        const id = nextSubscriberId++
        subscribers.set(id, names)

        const added = names.filter((n) => !before.has(n))
        if (added.length > 0 && isTabVisible()) {
            void dispatch(checkMultipleUsersOnline({ usernames: added, force: true }))
        }

        ensureVisibilityListener()
        startTimer()

        return () => {
            subscribers.delete(id)
            if (subscribers.size === 0) {
                stopTimer()
                removeVisibilityListenerIfIdle()
            }
        }
    }, [key, dispatch])
}
