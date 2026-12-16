import { useState } from 'react'
import { createPortal } from 'react-dom'
import { useAppSelector } from '@/store/hooks'
import { getDisplayName } from '@/store/slices/uiSlice'
import type { PollData } from '@/utils/messageUtil'

export interface PollVoter {
    displayName: string
    choices: number[]
}

interface PollCardProps {
    poll: PollData
    creator: string
    createdTime: string
    voters: PollVoter[]
    myChoices: number[]
    isClosed: boolean
    canEnd: boolean
    onVote: (choices: number[]) => void
    onEnd: () => void
}

interface PollVotersModalProps {
    poll: PollData
    voters: PollVoter[]
    initialOptionIndex: number
    onClose: () => void
}

function PollVotersModal({ poll, voters, initialOptionIndex, onClose }: PollVotersModalProps) {
    const nicknames = useAppSelector((state) => state.ui.nicknames)
    const [selectedOptionIndex, setSelectedOptionIndex] = useState(initialOptionIndex)
    const selectedVoters = voters.filter((voter) => voter.choices.includes(selectedOptionIndex))

    return createPortal(<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
            <div role="dialog" aria-modal="true" aria-labelledby="poll-voters-title" className="w-full max-w-md max-h-[80vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl shadow-xl" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-3">
                    <div className="min-w-0">
                        <h3 id="poll-voters-title" className="text-lg font-bold text-slate-900 dark:text-slate-100">Kết quả bình chọn</h3>
                        <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400 break-words">{poll.question}</p>
                    </div>
                    <button type="button" onClick={onClose} className="w-8 h-8 shrink-0 rounded-full border-0 bg-transparent text-slate-500 dark:text-slate-400 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Đóng">
                        <i className="fa-solid fa-xmark" aria-hidden="true" />
                    </button>
                </div>
                <div role="tablist" className="flex gap-2 px-5 pb-3 overflow-x-auto border-b border-slate-200 dark:border-slate-800">
                    {poll.options.map((option, index) => {
                        const isSelected = index === selectedOptionIndex
                        const voteCount = voters.filter((voter) => voter.choices.includes(index)).length
                        return (
                            <button key={index} type="button" role="tab" aria-selected={isSelected} onClick={() => setSelectedOptionIndex(index)} className={`shrink-0 max-w-[12rem] flex items-center gap-1.5 px-3 py-1.5 rounded-full border-0 text-xs font-medium cursor-pointer transition ${isSelected ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'}`}>
                                <span className="truncate">{option}</span>
                                <span className={isSelected ? 'text-blue-100' : 'text-slate-400'}>{voteCount}</span>
                            </button>
                        )
                    })}
                </div>
                <div role="tabpanel" className="flex-1 overflow-y-auto px-3 py-2">
                    {selectedVoters.length === 0 ? (
                        <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">Chưa có ai chọn phương án này</p>
                    ) : (
                        <ul className="flex flex-col">
                            {selectedVoters.map((voter) => (
                                <li key={voter.displayName} className="flex items-center gap-3 px-2 py-2 rounded-xl">
                                    <span className="w-9 h-9 shrink-0 rounded-full flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold text-sm">{getDisplayName(nicknames, voter.displayName).charAt(0).toUpperCase()}</span>
                                    <span className="flex-1 min-w-0 truncate text-sm font-medium text-slate-800 dark:text-slate-100">{getDisplayName(nicknames, voter.displayName)}</span>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>
        </div>, document.body)
}

export default function PollCard({ poll, creator, createdTime, voters, myChoices, isClosed, canEnd, onVote, onEnd }: PollCardProps) {
    const nicknames = useAppSelector((state) => state.ui.nicknames)
    const [votersModalOptionIndex, setVotersModalOptionIndex] = useState<number | null>(null)
    const [isConfirmingEnd, setIsConfirmingEnd] = useState(false)
    const activeVoters = voters.filter((voter) => voter.choices.length > 0)

    const handleSelectOption = (index: number) => {
        if (isClosed) return
        const isChosen = myChoices.includes(index)
        if (poll.multi) {
            onVote(isChosen ? myChoices.filter((choice) => choice !== index) : [...myChoices, index].sort((a, b) => a - b))
            return
        }
        onVote(isChosen ? [] : [index])
    }

    return (<div className="w-full flex justify-center my-3">
            <div className="w-full max-w-sm px-4 py-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <i className="fa-solid fa-square-poll-vertical text-blue-600 dark:text-blue-400" aria-hidden="true" />
                    <span className="truncate">{getDisplayName(nicknames, creator)} tạo bình chọn · {createdTime}</span>
                </div>
                <p className="mt-1.5 text-sm font-semibold text-slate-800 dark:text-slate-100 break-words">{poll.question}</p>
                {isClosed && (
                    <span className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        <i className="fa-solid fa-lock text-[10px]" aria-hidden="true" />
                        Đã kết thúc
                    </span>
                )}
                <p className="mt-0.5 text-[11px] text-slate-400">
                    {poll.anonymous && <span className="mr-1"><i className="fa-solid fa-user-secret mr-1" aria-hidden="true" />Ẩn danh ·</span>}
                    {poll.multi ? 'Được chọn nhiều phương án' : 'Chọn một phương án'} · {activeVoters.length} người đã bình chọn
                </p>
                <div className="mt-3 flex flex-col gap-2">
                    {poll.options.map((option, index) => {
                        const optionVoteCount = activeVoters.filter((voter) => voter.choices.includes(index)).length
                        const percent = activeVoters.length > 0 ? Math.round((optionVoteCount / activeVoters.length) * 100) : 0
                        const isChosen = myChoices.includes(index)
                        return (
                            <div key={index} className="flex items-center gap-2">
                                <button type="button" onClick={() => handleSelectOption(index)} disabled={isClosed} aria-pressed={isChosen} className={`relative flex-1 min-w-0 overflow-hidden flex items-center gap-2 px-3 py-2 rounded-xl border text-left cursor-pointer transition disabled:cursor-default ${isChosen ? 'border-blue-400 dark:border-blue-500' : `border-slate-200 dark:border-slate-700 ${isClosed ? '' : 'hover:border-blue-300'}`}`}>
                                    <span className="absolute inset-y-0 left-0 bg-blue-50 dark:bg-blue-950/50 transition-all" style={{ width: `${percent}%` }} aria-hidden="true" />
                                    <i className={`relative ${poll.multi ? (isChosen ? 'fa-solid fa-square-check' : 'fa-regular fa-square') : (isChosen ? 'fa-solid fa-circle-check' : 'fa-regular fa-circle')} ${isChosen ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400'}`} aria-hidden="true" />
                                    <span className="relative flex-1 min-w-0 text-sm text-slate-800 dark:text-slate-100 break-words">{option}</span>
                                    <span className="relative text-xs font-semibold text-slate-500 dark:text-slate-400">{percent}%</span>
                                </button>
                                {poll.anonymous ? (
                                    <span className="shrink-0 min-w-[3.5rem] px-2 py-1 text-center text-xs text-slate-400">{optionVoteCount} phiếu</span>
                                ) : (
                                    <button type="button" onClick={() => setVotersModalOptionIndex(index)} className="shrink-0 min-w-[3.5rem] px-2 py-1 rounded-lg border-0 bg-transparent text-xs text-blue-600 dark:text-blue-400 cursor-pointer hover:bg-blue-50 dark:hover:bg-blue-950/40" title="Xem ai đã chọn">
                                        {optionVoteCount} phiếu
                                    </button>
                                )}
                            </div>
                        )
                    })}
                </div>
                {!poll.anonymous && activeVoters.length > 0 && (
                    <button type="button" onClick={() => setVotersModalOptionIndex(0)} className="mt-3 w-full py-1.5 rounded-xl border-0 bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700">
                        Xem tất cả người bình chọn
                    </button>
                )}
                {!isClosed && myChoices.length > 0 && <p className="mt-2.5 text-[11px] text-slate-400">Bấm lại lựa chọn để đổi hoặc bỏ phiếu</p>}
                {canEnd && !isClosed && (isConfirmingEnd ? (
                    <div className="mt-3 flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-red-50 dark:bg-red-950/30">
                        <span className="text-xs text-red-700 dark:text-red-300">Kết thúc thì không ai bình chọn được nữa?</span>
                        <div className="flex shrink-0 gap-1.5">
                            <button type="button" onClick={() => setIsConfirmingEnd(false)} className="px-2.5 py-1 rounded-lg border-0 bg-white dark:bg-slate-800 text-xs text-slate-600 dark:text-slate-300 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700">Hủy</button>
                            <button type="button" onClick={() => { setIsConfirmingEnd(false); onEnd() }} className="px-2.5 py-1 rounded-lg border-0 bg-red-600 text-xs text-white cursor-pointer hover:bg-red-700">Kết thúc</button>
                        </div>
                    </div>
                ) : (
                    <button type="button" onClick={() => setIsConfirmingEnd(true)} className="mt-2 w-full py-1.5 rounded-xl border-0 bg-transparent text-xs font-medium text-red-600 dark:text-red-400 cursor-pointer hover:bg-red-50 dark:hover:bg-red-950/30">
                        Kết thúc bình chọn
                    </button>
                ))}
            </div>
            {!poll.anonymous && votersModalOptionIndex !== null && (
                <PollVotersModal poll={poll} voters={activeVoters} initialOptionIndex={votersModalOptionIndex} onClose={() => setVotersModalOptionIndex(null)} />
            )}
        </div>)
}
