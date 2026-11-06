import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
export default function AppearanceTab() {
    const [isDark, setIsDark] = useState<boolean>(() => {
        if (typeof document !== 'undefined') {
            return document.documentElement.classList.contains('dark')
        }
        return false
    })

    useEffect(() => {
        const checkDark = () => {
            const currentDark = document.documentElement.classList.contains('dark')
            setIsDark(currentDark)
        }

        const observer = new MutationObserver(checkDark)
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })

        return () => observer.disconnect()
    }, [])

    const handleSelectTheme = (dark: boolean) => {
        if (dark === isDark) return

        if (dark) {
            document.documentElement.classList.add('dark')
            setIsDark(true)
            toast.success('Đã chuyển sang chế độ tối')
        } else {
            document.documentElement.classList.remove('dark')
            setIsDark(false)
            toast.success('Đã chuyển sang chế độ sáng')
        }
    }

    return (
        <div className="w-full [max-width:64rem]">
            <div className="mb-6">
                <h2 className="text-xl font-bold [color:var(--foreground,_var(--palette-0f172a))] [margin:0]">Giao diện</h2>
                <p className="[font-size:0.8125rem] [color:var(--muted-foreground,_var(--palette-64748b))] mt-1 [margin-bottom:0]">Chọn chế độ phù hợp với bạn</p>
            </div>

            <div className="grid [grid-template-columns:1fr] gap-6 w-full min-[640px]:[grid-template-columns:repeat(2,_1fr)]">
                <div
                    role="button"
                    tabIndex={0}
                    onClick={() => handleSelectTheme(false)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') handleSelectTheme(false)
                    }}
                    className={`[border-radius:1rem] [border:2px_solid_transparent] overflow-hidden cursor-pointer [background-color:var(--card,_var(--palette-ffffff))] [box-shadow:0_1px_3px_0_rgba(0,_0,_0,_0.05)] [transition:all_0.2s_ease-in-out] select-none outline-none hover:[transform:translateY(-2px)] hover:[box-shadow:0_4px_12px_0_rgba(0,_0,_0,_0.08)] [&.active]:border-blue-600 [&.active]:[box-shadow:0_0_0_1px_var(--palette-2563eb),_0_4px_12px_0_rgba(37,_99,_235,_0.12)] bg-white border-slate-200 [&.active]:border-blue-600 ${!isDark ? 'active' : ''}`}
                    aria-label="Chọn chế độ sáng"
                >
                    <div className="[background-color:var(--palette-edf2fe)] [padding:0.875rem_1.25rem] flex items-center justify-between">
                        <div className="flex items-center gap-2.5 [font-size:0.9375rem] font-bold text-slate-800 [&_i]:text-blue-600 [&_i]:text-base">
                            <i className="fa-regular fa-sun" aria-hidden="true" />
                            <span>Chế độ sáng</span>
                        </div>
                        {!isDark ? (
                            <div className="[width:1.375rem] [height:1.375rem] rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-bold">
                                <i className="fa-solid fa-check" aria-hidden="true" />
                            </div>
                        ) : (
                            <div className="[width:1.375rem] [height:1.375rem] rounded-full [border:2px_solid_var(--palette-cbd5e1)] bg-transparent" />
                        )}
                    </div>

                    <div className="p-5">
                        <div className="[border-radius:0.75rem] overflow-hidden flex flex-col bg-slate-50 [border:1px_solid_var(--palette-e2e8f0)]">
                            <div className="h-7 [padding:0_0.75rem] flex items-center justify-between bg-white [border-bottom:1px_solid_var(--palette-f1f5f9)]">
                                <div className="flex items-center gap-1">
                                    <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                </div>
                                <div className="w-16 h-1.5 bg-slate-200 rounded-full" />
                            </div>

                            <div className="flex [height:10.5rem]">
                                <div className="[width:32%] [padding:0.625rem_0.5rem] flex flex-col justify-between bg-white [border-right:1px_solid_var(--palette-f1f5f9)]">
                                    <div className="flex flex-col">
                                        <div className="w-6 h-1.5 bg-blue-600 rounded-full mb-1.5" />
                                        <div className="w-9 h-1 bg-slate-300 rounded-full mb-2.5" />
                                        <div className="w-full [height:4.75rem] bg-slate-100 [border-radius:0.375rem]" />
                                    </div>
                                    <div className="w-9 h-1.5 bg-green-500 rounded-full" />
                                </div>

                                <div className="flex-1 p-2.5 flex flex-col justify-between bg-white">
                                    <div className="flex flex-col gap-2">
                                        <div className="flex items-start gap-1.5">
                                            <div className="w-2.5 h-2.5 rounded-full bg-slate-400 shrink-0" />
                                            <div className="w-14 h-1.5 bg-slate-300 rounded-full mt-0.5" />
                                        </div>
                                        <div className="[align-self:flex-end]">
                                            <div className="w-14 h-3 [border:2px_solid_var(--palette-2563eb)] rounded-full" />
                                        </div>
                                        <div className="flex items-start gap-1.5">
                                            <div className="w-2.5 h-2.5 rounded-full bg-slate-400 shrink-0" />
                                            <div className="w-12 h-6 bg-slate-200 [border-radius:0.375rem]" />
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between pt-1.5">
                                        <div className="w-10 h-1 bg-slate-300 rounded-full" />
                                        <div className="w-2 h-2 rounded-full bg-blue-600" />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div
                    role="button"
                    tabIndex={0}
                    onClick={() => handleSelectTheme(true)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') handleSelectTheme(true)
                    }}
                    className={`[border-radius:1rem] [border:2px_solid_transparent] overflow-hidden cursor-pointer [background-color:var(--card,_var(--palette-ffffff))] [box-shadow:0_1px_3px_0_rgba(0,_0,_0,_0.05)] [transition:all_0.2s_ease-in-out] select-none outline-none hover:[transform:translateY(-2px)] hover:[box-shadow:0_4px_12px_0_rgba(0,_0,_0,_0.08)] [&.active]:border-blue-600 [&.active]:[box-shadow:0_0_0_1px_var(--palette-2563eb),_0_4px_12px_0_rgba(37,_99,_235,_0.12)] bg-gray-950 [border-color:var(--palette-272832)] [&.active]:border-blue-600 ${isDark ? 'active' : ''}`}
                    aria-label="Chọn chế độ tối"
                >
                    <div className="[background-color:var(--palette-272832)] [padding:0.875rem_1.25rem] flex items-center justify-between">
                        <div className="flex items-center gap-2.5 [font-size:0.9375rem] font-bold text-slate-50 [&_i]:text-slate-300 [&_i]:text-base">
                            <i className="fa-solid fa-moon" aria-hidden="true" />
                            <span>Chế độ tối</span>
                        </div>
                        {isDark ? (
                            <div className="[width:1.375rem] [height:1.375rem] rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-bold">
                                <i className="fa-solid fa-check" aria-hidden="true" />
                            </div>
                        ) : (
                            <div className="[width:1.375rem] [height:1.375rem] rounded-full [border:2px_solid_var(--palette-4b5563)] bg-transparent" />
                        )}
                    </div>

                    <div className="p-5">
                        <div className="[border-radius:0.75rem] overflow-hidden flex flex-col bg-zinc-950 [border:1px_solid_var(--palette-272832)]">
                            <div className="h-7 [padding:0_0.75rem] flex items-center justify-between bg-gray-950 [border-bottom:1px_solid_var(--palette-272832)]">
                                <div className="flex items-center gap-1">
                                    <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                </div>
                                <div className="w-16 h-1.5 [background-color:var(--palette-272832)] rounded-full" />
                            </div>

                            <div className="flex [height:10.5rem]">
                                <div className="[width:32%] [padding:0.625rem_0.5rem] flex flex-col justify-between bg-gray-950 [border-right:1px_solid_var(--palette-272832)]">
                                    <div className="flex flex-col">
                                        <div className="w-6 h-1.5 bg-blue-500 rounded-full mb-1.5" />
                                        <div className="w-9 h-1 [background-color:var(--palette-4b5563)] rounded-full mb-2.5" />
                                        <div className="w-full [height:4.75rem] [background-color:var(--palette-22242c)] [border-radius:0.375rem]" />
                                    </div>
                                    <div className="w-9 h-1.5 bg-green-500 rounded-full" />
                                </div>

                                <div className="flex-1 p-2.5 flex flex-col justify-between [background-color:var(--palette-272832)]">
                                    <div className="flex flex-col gap-2">
                                        <div className="flex items-start gap-1.5">
                                            <div className="w-2.5 h-2.5 rounded-full bg-slate-500 shrink-0" />
                                            <div className="w-14 h-1.5 [background-color:var(--palette-4b5563)] rounded-full mt-0.5" />
                                        </div>
                                        <div className="[align-self:flex-end]">
                                            <div className="w-14 h-3 bg-blue-600 rounded-full" />
                                        </div>
                                        <div className="flex items-start gap-1.5">
                                            <div className="w-2.5 h-2.5 rounded-full bg-slate-500 shrink-0" />
                                            <div className="w-12 h-6 bg-gray-950 [border-radius:0.375rem]" />
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between pt-1.5">
                                        <div className="w-10 h-1 [background-color:var(--palette-4b5563)] rounded-full" />
                                        <div className="w-2 h-2 rounded-full bg-blue-600" />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}