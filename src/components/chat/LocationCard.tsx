interface Props { lat: number; lng: number; sender: string; isMine: boolean; time: string }
export default function LocationCard({ lat, lng, sender, isMine, time }: Props) {
    const d = 0.004
    const map = `https://www.openstreetmap.org/export/embed.html?bbox=${lng - d},${lat - d},${lng + d},${lat + d}&layer=mapnik&marker=${lat},${lng}`
    return (
        <a href={`https://www.google.com/maps?q=${lat},${lng}`} target="_blank" rel="noopener noreferrer" className="block w-64 no-underline rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden hover:shadow-md transition" title="Mở trong Google Maps">
            <iframe src={map} title="Bản đồ vị trí" loading="lazy" className="block w-full h-36 border-0 pointer-events-none" />
            <div className="flex items-center gap-2.5 px-4 py-2.5">
                <span className="w-8 h-8 rounded-full bg-red-50 dark:bg-red-950/40 text-red-500 flex items-center justify-center shrink-0"><i className="fa-solid fa-location-dot" aria-hidden="true" /></span>
                <div className="flex flex-col min-w-0">
                    <span className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">{isMine ? 'Vị trí của bạn' : `Vị trí của ${sender}`}</span>
                    <span className="text-[10px] text-slate-400">{time} · Bấm để mở Google Maps</span>
                </div>
            </div>
        </a>
    )
}
