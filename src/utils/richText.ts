export type AlignMode = 'left' | 'center' | 'right'

const BLOCK_TAGS = ['DIV', 'P', 'H1', 'H2', 'H3', 'BLOCKQUOTE', 'PRE', 'UL', 'OL', 'CENTER']
const INLINE_MARKS: Record<string, [string, string, string]> = {
    B: ['**', '**', 'strong'],
    STRONG: ['**', '**', 'strong'],
    I: ['*', '*', 'em'],
    EM: ['*', '*', 'em'],
    U: ['<u>', '</u>', 'u'],
    S: ['~~', '~~', 'del'],
    STRIKE: ['~~', '~~', 'del'],
    DEL: ['~~', '~~', 'del'],
    CODE: ['`', '`', 'code'],
}

const cleanText = (text: string) => text.replace(/​/g, '').replace(/ /g, ' ')

const escapeHtml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const wrapText = (text: string, open: string, close: string) =>
    text.split('\n').map((line) => {
        const content = line.trim()
        if (!content) return line
        const start = line.slice(0, line.indexOf(content))
        const end = line.slice(start.length + content.length)
        return `${start}${open}${content}${close}${end}`
    }).join('\n')

const inlineText = (node: Node, asHtml: boolean): string => {
    if (node.nodeType === Node.TEXT_NODE) {
        const text = cleanText(node.textContent ?? '')
        return asHtml ? escapeHtml(text) : text
    }
    if (!(node instanceof HTMLElement)) return ''
    if (node.tagName === 'BR') return '\n'
    const text = Array.from(node.childNodes).map((child) => inlineText(child, asHtml)).join('')
    const mark = INLINE_MARKS[node.tagName]
    if (mark) return asHtml ? wrapText(text, `<${mark[2]}>`, `</${mark[2]}>`) : wrapText(text, mark[0], mark[1])
    const href = node.getAttribute('href')
    if (node.tagName === 'A' && href && text.trim()) {
        const url = href.replace(/\(/g, '%28').replace(/\)/g, '%29')
        return asHtml ? `<a href="${escapeHtml(url)}">${text}</a>` : `[${text}](${url})`
    }
    return text
}

const getAlign = (element: HTMLElement): AlignMode => {
    const align = element.tagName === 'CENTER' ? 'center' : element.style.textAlign || element.getAttribute('align')
    return align === 'center' || align === 'right' ? align : 'left'
}

interface Block {
    text: string
    separate: boolean
}

const toBlocks = (root: Node, parentAlign: AlignMode): Block[] => {
    const blocks: Block[] = []
    let inline: Node[] = []

    const addLine = (nodes: Node[], align: AlignMode, heading: boolean) => {
        const asHtml = align !== 'left'
        let text = nodes.map((node) => inlineText(node, asHtml)).join('').replace(/\n$/, '')
        if (!text.trim()) {
            blocks.push({ text: '', separate: false })
            return
        }
        if (heading) text = asHtml ? `<h3>${text}</h3>` : `### ${text.replace(/\n/g, ' ')}`
        if (align === 'center') text = `<center>${text}</center>`
        if (align === 'right') text = `<div align="right">${text}</div>`
        blocks.push({ text, separate: asHtml })
    }

    const flush = () => {
        if (inline.length > 0) addLine(inline, parentAlign, false)
        inline = []
    }

    root.childNodes.forEach((node) => {
        if (!(node instanceof HTMLElement) || !BLOCK_TAGS.includes(node.tagName)) {
            inline.push(node)
            return
        }
        flush()
        const tag = node.tagName
        const ownAlign = getAlign(node)
        const align = ownAlign === 'left' ? parentAlign : ownAlign
        if (tag === 'UL' || tag === 'OL') {
            const items = Array.from(node.querySelectorAll(':scope > li'))
                .map((item) => inlineText(item, false).replace(/\n+/g, ' ').trim())
                .filter(Boolean)
            const list = items.map((item, index) => (tag === 'UL' ? `- ${item}` : `${index + 1}. ${item}`)).join('\n')
            if (list) blocks.push({ text: list, separate: true })
        } else if (tag === 'PRE') {
            const code = inlineText(node, false).replace(/`/g, '').replace(/\n$/, '')
            if (code.trim()) blocks.push({ text: `\`\`\`\n${code}\n\`\`\``, separate: true })
        } else if (tag === 'BLOCKQUOTE') {
            const quote = toBlocks(node, align).map((block) => block.text).join('\n').trim()
            if (quote) blocks.push({ text: quote.split('\n').map((line) => `> ${line}`).join('\n'), separate: true })
        } else if (Array.from(node.children).some((child) => BLOCK_TAGS.includes(child.tagName))) {
            blocks.push(...toBlocks(node, align))
        } else {
            addLine(Array.from(node.childNodes), align, tag.startsWith('H'))
        }
    })
    flush()
    return blocks
}

export const toMessageText = (root: HTMLElement) =>
    toBlocks(root, 'left')
        .map((block, index, blocks) => (block.separate && index < blocks.length - 1 ? `${block.text}\n` : block.text))
        .join('\n')
        .trim()

export const findParent = (editor: HTMLElement, tag: string) => {
    let node: Node | null = window.getSelection()?.anchorNode ?? null
    while (node && node !== editor) {
        if (node instanceof HTMLElement && node.tagName === tag) return node
        node = node.parentNode
    }
    return null
}

export const getActiveFormats = (editor: HTMLElement) => ({
    h: Boolean(findParent(editor, 'H3')),
    b: !findParent(editor, 'H3') && document.queryCommandState('bold'),
    i: document.queryCommandState('italic'),
    u: document.queryCommandState('underline'),
    s: document.queryCommandState('strikeThrough'),
    link: Boolean(findParent(editor, 'A')),
    code: Boolean(findParent(editor, 'CODE') || findParent(editor, 'PRE')),
    quote: Boolean(findParent(editor, 'BLOCKQUOTE')),
    ul: document.queryCommandState('insertUnorderedList'),
    ol: document.queryCommandState('insertOrderedList'),
})

export const getAlignMode = (): AlignMode => {
    if (document.queryCommandState('justifyCenter')) return 'center'
    if (document.queryCommandState('justifyRight')) return 'right'
    return 'left'
}

const placeCaret = (node: Node, offset: number) => {
    window.getSelection()?.collapse(node, offset)
}

const toggleCode = (editor: HTMLElement) => {
    const selection = window.getSelection()
    if (!selection || selection.rangeCount === 0) return
    const code = findParent(editor, 'CODE')
    if (code) {
        if (!cleanText(code.textContent ?? '')) {
            code.remove()
        } else if (selection.isCollapsed) {
            const after = document.createTextNode('​')
            code.after(after)
            placeCaret(after, 1)
        } else {
            code.replaceWith(...Array.from(code.childNodes))
        }
        return
    }
    if (findParent(editor, 'PRE')) {
        document.execCommand('formatBlock', false, 'div')
        return
    }
    const range = selection.getRangeAt(0)
    const text = selection.toString()
    if (text.includes('\n')) {
        document.execCommand('formatBlock', false, 'pre')
        return
    }
    const element = document.createElement('code')
    element.textContent = text || '​'
    range.deleteContents()
    range.insertNode(element)
    if (text) selection.selectAllChildren(element)
    else placeCaret(element.firstChild!, 1)
}

const toggleLink = (editor: HTMLElement) => {
    const selection = window.getSelection()
    if (!selection || selection.rangeCount === 0) return
    const link = findParent(editor, 'A')
    if (link) {
        link.replaceWith(...Array.from(link.childNodes))
        return
    }
    const range = selection.getRangeAt(0).cloneRange()
    const input = window.prompt('Nhập đường dẫn:')?.trim()
    if (!input) return
    const url = /^https?:\/\//i.test(input) ? input : `https://${input}`
    editor.focus()
    selection.removeAllRanges()
    selection.addRange(range)
    if (range.collapsed) {
        document.execCommand('insertHTML', false, `<a href="${escapeHtml(url)}">${escapeHtml(input)}</a>&nbsp;`)
    } else {
        document.execCommand('createLink', false, url)
    }
}

export const applyFormat = (editor: HTMLElement, key: string) => {
    if (!editor.contains(window.getSelection()?.anchorNode ?? null)) {
        editor.focus()
        window.getSelection()?.selectAllChildren(editor)
        window.getSelection()?.collapseToEnd()
    }
    document.execCommand('styleWithCSS', false, 'false')
    const commands: Record<string, string> = {
        b: 'bold',
        i: 'italic',
        u: 'underline',
        s: 'strikeThrough',
        ul: 'insertUnorderedList',
        ol: 'insertOrderedList',
    }
    if (commands[key]) {
        document.execCommand(commands[key])
    } else if (key === 'h') {
        document.execCommand('formatBlock', false, findParent(editor, 'H3') ? 'div' : 'h3')
    } else if (key === 'quote') {
        if (findParent(editor, 'BLOCKQUOTE')) document.execCommand('outdent')
        else document.execCommand('formatBlock', false, 'blockquote')
    } else if (key === 'align') {
        const next = { left: 'justifyCenter', center: 'justifyRight', right: 'justifyLeft' }
        document.execCommand(next[getAlignMode()])
    } else if (key === 'code') {
        toggleCode(editor)
    } else if (key === 'link') {
        toggleLink(editor)
    }
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const buildMentionPattern = (names: string[]) => {
    const alternatives = [...names].sort((a, b) => b.length - a.length).map(escapeRegExp).join('|')
    return new RegExp(`(^|[\\s(>])@(${alternatives})(?=$|[\\s.,!?;:)<*_~])`, 'giu')
}

const CODE_SEGMENT_PATTERN = /(```[\s\S]*?```|`[^`\n]*`)/

export const isUserMentioned = (text: string, userName: string) => {
    const name = userName.trim()
    return Boolean(name) && text.includes('@') && buildMentionPattern([name]).test(text)
}

export const highlightMentions = (markdown: string, memberNames: string[]) => {
    const names = memberNames.map((name) => name.trim()).filter(Boolean)
    if (names.length === 0 || !markdown.includes('@')) return markdown
    const pattern = buildMentionPattern(names)
    return markdown
        .split(CODE_SEGMENT_PATTERN)
        .map((segment, index) => (index % 2 === 1 ? segment : segment.replace(pattern, (_, before: string, name: string) => `${before}<span data-mention="true">@${name}</span>`)))
        .join('')
}
