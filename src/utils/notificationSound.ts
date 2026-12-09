export const NOTIFICATION_SOUNDS = [
    { id: 'ding', label: 'Ding', file: 'ding.wav' },
    { id: 'chime', label: 'Chuông gió', file: 'chime.wav' },
    { id: 'pop', label: 'Pop', file: 'pop.wav' },
    { id: 'bell', label: 'Chuông', file: 'bell.wav' },
] as const

export type NotificationSoundId = (typeof NOTIFICATION_SOUNDS)[number]['id']

export const DEFAULT_NOTIFICATION_SOUND: NotificationSoundId = 'ding'

export const isNotificationSoundId = (value: unknown): value is NotificationSoundId =>
    NOTIFICATION_SOUNDS.some((sound) => sound.id === value)

export const playNotificationSound = (soundId: NotificationSoundId) => {
    const sound = NOTIFICATION_SOUNDS.find((item) => item.id === soundId) ?? NOTIFICATION_SOUNDS[0]
    return new Audio(`${import.meta.env.BASE_URL}sounds/${sound.file}`).play()
}
