export interface ChatLabel {
    id: string
    name: string
    color: string
}
export const LABEL_COLORS = ['#dc2626', '#db2777', '#ea580c', '#eab308', '#22c55e', '#2563eb', '#7c3aed', '#0891b2', '#64748b']
export const LABEL_NAME_MAX = 20
export const DEFAULT_LABELS: ChatLabel[] = [
    { id: 'label_cong_viec', name: 'Công việc', color: '#dc2626' },
    { id: 'label_gia_dinh', name: 'Gia đình', color: '#db2777' },
    { id: 'label_ban_be', name: 'Bạn bè', color: '#7c3aed' },
    { id: 'label_hoc_tap', name: 'Học tập', color: '#2563eb' },
    { id: 'label_quan_trong', name: 'Quan trọng', color: '#ea580c' },
    { id: 'label_tra_loi_sau', name: 'Trả lời sau', color: '#eab308' },
]
