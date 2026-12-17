import { useState } from 'react'

export type StatsRange = 'all' | 'today' | '7' | '30' | 'custom'
export const toDateValue = (time: number) => new Date(time - new Date(time).getTimezoneOffset() * 60000).toISOString().slice(0, 10)
const daysAgoValue = (now: number, days: number) => {
    const d = new Date(now)
    d.setDate(d.getDate() - days)
    return toDateValue(d.getTime())
}
const formatDateValue = (value: string) => value.split('-').reverse().join('/')

export default function useStatsDateRange() {
    const [range, setRangeState] = useState<StatsRange>('all')
    const [from, setFrom] = useState('')
    const [to, setTo] = useState('')
    const [now, setNow] = useState(() => Date.now())
    const todayValue = toDateValue(now)
    const fromKey = range === 'today' ? todayValue : range === '7' ? daysAgoValue(now, 6) : range === '30' ? daysAgoValue(now, 29) : range === 'custom' ? from : ''
    const toKey = range === 'custom' ? to : ''
    const label = range === 'today' ? 'hôm nay'
        : range === '7' ? 'trong 7 ngày qua'
        : range === '30' ? 'trong 30 ngày qua'
        : from && to ? `từ ${formatDateValue(from)} đến ${formatDateValue(to)}`
        : from ? `từ ${formatDateValue(from)} đến nay`
        : to ? `đến hết ${formatDateValue(to)}`
        : null
    const setRange = (next: StatsRange) => {
        setNow(Date.now())
        setRangeState(next)
    }
    return {
        range, setRange, from, setFrom, to, setTo, todayValue,
        isFiltered: fromKey !== '' || toKey !== '',
        fromKey,
        toKey,
        start: fromKey ? new Date(`${fromKey}T00:00`).getTime() : 0,
        end: toKey ? new Date(`${toKey}T23:59:59.999`).getTime() : Infinity,
        label,
    }
}
export type StatsDateRange = ReturnType<typeof useStatsDateRange>
export const isDayInRange = (dayKey: string, filter: Pick<StatsDateRange, 'fromKey' | 'toKey'>) => (!filter.fromKey || dayKey >= filter.fromKey) && (!filter.toKey || dayKey <= filter.toKey)

