import confetti from 'canvas-confetti'
import { emojiFromUnified } from '@/constants/chatConstants'
export type ChatEffectName = 'confetti' | 'birthday' | 'love' | 'snow' | 'fireworks'
export type EffectStyle = 'burst' | 'rain' | 'fireworks' | 'float'
export interface EffectItem { id: string; icon: string; style: EffectStyle; keywords: string[]; on: boolean; builtin?: boolean }
export interface MessageEffect { name?: ChatEffectName; icon?: string; style?: EffectStyle }
export const EFFECT_STYLES: Array<{ id: EffectStyle; label: string }> = [{ id: 'burst', label: 'Bắn lên' }, { id: 'rain', label: 'Mưa rơi' }, { id: 'fireworks', label: 'Nổ nhiều chùm' }, { id: 'float', label: 'Bay lên từ dưới' }]
const EFFECT_EMOJI = {
    fireworks: emojiFromUnified('1f386'),
    cake: emojiFromUnified('1f382'),
    party: emojiFromUnified('1f389'),
    partyingFace: emojiFromUnified('1f973'),
    heart: emojiFromUnified('2764-fe0f'),
    plainHeart: emojiFromUnified('2764'),
    heartEyes: emojiFromUnified('1f60d'),
    tree: emojiFromUnified('1f384'),
    snowflake: emojiFromUnified('2744-fe0f'),
} as const
export const DEFAULT_EFFECTS: EffectItem[] = [
    { id: 'fireworks', icon: EFFECT_EMOJI.fireworks, style: 'fireworks', keywords: ['chúc mừng năm mới', 'happy new year', 'năm mới', 'tết', EFFECT_EMOJI.fireworks], on: true, builtin: true },
    { id: 'birthday', icon: EFFECT_EMOJI.cake, style: 'burst', keywords: ['sinh nhật', 'happy birthday', 'hpbd', EFFECT_EMOJI.cake], on: true, builtin: true },
    { id: 'confetti', icon: EFFECT_EMOJI.party, style: 'burst', keywords: ['chúc mừng', 'congratulations', 'congrats', EFFECT_EMOJI.party, EFFECT_EMOJI.partyingFace], on: true, builtin: true },
    { id: 'love', icon: EFFECT_EMOJI.heart, style: 'burst', keywords: ['love you', 'thương', 'yêu', 'iu', EFFECT_EMOJI.heart, EFFECT_EMOJI.plainHeart, EFFECT_EMOJI.heartEyes], on: true, builtin: true },
    { id: 'snow', icon: EFFECT_EMOJI.snowflake, style: 'rain', keywords: ['merry christmas', 'giáng sinh', 'noel', EFFECT_EMOJI.tree], on: true, builtin: true },
]
const BUILTIN_NAMES: string[] = DEFAULT_EFFECTS.map((e) => e.id)
export const normalizeText = (text: string): string => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase()
const escapeRegex = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const isAsciiKeyword = (keyword: string): boolean => /^[\x20-\x7E]+$/.test(keyword)
const matchKeyword = (trimmed: string, normalized: string, keyword: string): boolean => {
    const key = normalizeText(keyword.trim())
    if (!key) return false
    if (!isAsciiKeyword(key)) return trimmed.includes(keyword.trim())
    return new RegExp(`(?:^|[\\s.,!?~"'(])${escapeRegex(key)}(?:$|[\\s.,!?~"')])`, 'i').test(normalized)
}
export const findEffect = (text: string, effects: EffectItem[] = DEFAULT_EFFECTS): EffectItem | null => {
    const trimmed = text.trim()
    if (!trimmed) return null
    const normalized = normalizeText(trimmed)
    let best: EffectItem | null = null
    let bestLen = 0
    for (const item of effects) {
        if (!item.on) continue
        for (const keyword of item.keywords) {
            if (keyword.length > bestLen && matchKeyword(trimmed, normalized, keyword)) { best = item; bestLen = keyword.length }
        }
    }
    return best
}
export const toMessageEffect = (item: EffectItem): MessageEffect => item.builtin && BUILTIN_NAMES.includes(item.id) ? { name: item.id as ChatEffectName } : { icon: item.icon, style: item.style }
export const playMessageEffect = (effect: MessageEffect): void => {
    if (effect.name) return playEffect(effect.name)
    if (effect.icon) playCustomEffect(effect.icon, effect.style ?? 'burst')
}
export const playCustomEffect = (icon: string, style: EffectStyle): void => {
    if (typeof window === 'undefined') return
    const shape = confetti.shapeFromText({ text: icon, scalar: 2.2 })
    const shot = (opts: confetti.Options, delay = 0) => window.setTimeout(() => void confetti({ scalar: 2.2, shapes: [shape], ...opts }), delay)
    if (style === 'rain') return [0, 300, 600, 900, 1200, 1500].forEach((d) => shot({ particleCount: 10, startVelocity: 8, spread: 120, gravity: 0.55, ticks: 180, origin: { x: Math.random(), y: -0.05 } }, d))
    if (style === 'fireworks') return [0, 400, 800, 1200].forEach((d) => shot({ particleCount: 18, startVelocity: 28, spread: 360, ticks: 90, origin: { x: 0.2 + Math.random() * 0.6, y: 0.2 + Math.random() * 0.35 } }, d))
    if (style === 'float') return [0, 250, 500, 750].forEach((d) => shot({ particleCount: 8, angle: 90, spread: 40, startVelocity: 45, gravity: 0.7, ticks: 160, origin: { x: 0.15 + Math.random() * 0.7, y: 1.05 } }, d))
    ;[0, 350].forEach((d) => shot({ particleCount: 18, spread: 75, origin: { x: 0.3 + Math.random() * 0.4, y: 0.7 } }, d))
}
export const playEffect = (name: ChatEffectName): void => {
    if (typeof window === 'undefined') return
    if (name === 'confetti') {
        void confetti({
            particleCount: 90,
            spread: 75,
            origin: { y: 0.6 }})
        return
    }
    if (name === 'birthday') {
        const cake = confetti.shapeFromText({ text: EFFECT_EMOJI.cake, scalar: 2.2 })
        void confetti({
            particleCount: 80,
            spread: 75,
            origin: { y: 0.6 }})
        void confetti({
            particleCount: 16,
            spread: 65,
            scalar: 2.2,
            shapes: [cake],
            origin: { y: 0.6 }})
        return
    }
    if (name === 'love') {
        const heart = confetti.shapeFromText({ text: EFFECT_EMOJI.heart, scalar: 2.2 })
        const bursts = [0, 350, 700]
        bursts.forEach((delay) => {
            window.setTimeout(() => {
                void confetti({
                    particleCount: 18,
                    spread: 70,
                    scalar: 2.2,
                    shapes: [heart],
                    origin: { x: 0.25 + Math.random() * 0.5, y: 0.7 }})
            }, delay)})
        return
    }
    if (name === 'snow') {
        const flake = confetti.shapeFromText({ text: EFFECT_EMOJI.snowflake, scalar: 2 })
        for (let i = 0; i < 6; i++) {
            window.setTimeout(() => {
                void confetti({
                    particleCount: 10,
                    startVelocity: 8,
                    spread: 120,
                    gravity: 0.55,
                    ticks: 180,
                    scalar: 2,
                    shapes: [flake],
                    origin: { x: Math.random(), y: -0.05 },
                })}, i * 300)
        }
        return
    }
    if (name === 'fireworks') {
        const delays = [0, 400, 800, 1200, 1600]
        delays.forEach((delay) => {
            window.setTimeout(() => {
                void confetti({
                    particleCount: 55,
                    startVelocity: 32,
                    spread: 360,
                    ticks: 90,
                    origin: {
                        x: 0.2 + Math.random() * 0.6,
                        y: 0.2 + Math.random() * 0.35,
                    },})}, delay)
        })
    }
}