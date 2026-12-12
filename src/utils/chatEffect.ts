import confetti from 'canvas-confetti'
import { emojiFromUnified } from '@/constants/chatConstants'
export type ChatEffectName = 'confetti' | 'birthday' | 'love' | 'snow' | 'fireworks'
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
const EFFECT_KEYWORDS: Array<{ name: ChatEffectName; keywords: string[] }> = [
    {
        name: 'fireworks',
        keywords: ['chuc mung nam moi', 'happy new year', 'nam moi', 'tet', EFFECT_EMOJI.fireworks],
    },
    {
        name: 'birthday',
        keywords: ['sinh nhat', 'happy birthday', 'hpbd', EFFECT_EMOJI.cake],
    },
    {
        name: 'confetti',
        keywords: ['chuc mung', 'congratulations', 'congrats', EFFECT_EMOJI.party, EFFECT_EMOJI.partyingFace],
    },
    {
        name: 'love',
        keywords: ['love you', 'thuong', 'yeu', 'iu', EFFECT_EMOJI.heart, EFFECT_EMOJI.plainHeart, EFFECT_EMOJI.heartEyes],
    },
    {
        name: 'snow',
        keywords: ['merry christmas', 'giang sinh', 'noel', EFFECT_EMOJI.tree],
    },
]
const normalizeText = (text: string): string => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase()
const escapeRegex = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const isAsciiKeyword = (keyword: string): boolean => /^[\x20-\x7E]+$/.test(keyword)
export const findEffect = (text: string): ChatEffectName | null => {
    const trimmed = text.trim()
    if (!trimmed) return null
    const normalized = normalizeText(trimmed)
    for (const group of EFFECT_KEYWORDS) {
        for (const keyword of group.keywords) {
            if (!isAsciiKeyword(keyword)) {
                if (trimmed.includes(keyword)) return group.name
                continue
            }
            const pattern = new RegExp(`(?:^|[\\s.,!?~"'(])${escapeRegex(keyword)}(?:$|[\\s.,!?~"')])`, 'i')
            if (pattern.test(normalized)) {
                return group.name
            }
        }
    }
    return null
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