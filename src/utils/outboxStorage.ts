const DB_NAME = 'yumechat'
const DB_VERSION = 1
const OUTBOX_STORE = 'outbox'
const OWNER_INDEX = 'owner'

export interface StoredOutgoingMessage {
    id: number
    owner: string
    to: string
    type: 0 | 1
    createAt: string
    text: string
    images: File[]
    videos?: File[]
    files: File[]
    sendFailed: boolean
    sentAt?: number
}

let databasePromise: Promise<IDBDatabase> | null = null

const openDatabase = () => {
    if (!databasePromise) {
        databasePromise = new Promise<IDBDatabase>((resolve, reject) => {
            const request = indexedDB.open(DB_NAME, DB_VERSION)
            request.onupgradeneeded = () => {
                const store = request.result.createObjectStore(OUTBOX_STORE, { keyPath: 'id' })
                store.createIndex(OWNER_INDEX, OWNER_INDEX)
            }
            request.onsuccess = () => resolve(request.result)
            request.onerror = () => reject(request.error)
        })
        databasePromise.catch(() => {
            databasePromise = null
        })
    }
    return databasePromise
}

const runOutboxRequest = async <T,>(mode: IDBTransactionMode, operate: (store: IDBObjectStore) => IDBRequest<T>) => {
    const database = await openDatabase()
    return new Promise<T>((resolve, reject) => {
        const transaction = database.transaction(OUTBOX_STORE, mode)
        const request = operate(transaction.objectStore(OUTBOX_STORE))
        transaction.oncomplete = () => resolve(request.result)
        transaction.onerror = () => reject(transaction.error)
        transaction.onabort = () => reject(transaction.error)
    })
}

export const saveOutgoingMessage = async (message: StoredOutgoingMessage) => {
    await runOutboxRequest('readwrite', (store) => store.put(message))
}

export const deleteOutgoingMessage = async (id: number) => {
    await runOutboxRequest('readwrite', (store) => store.delete(id))
}

export const loadOutgoingMessage = (id: number) =>
    runOutboxRequest<StoredOutgoingMessage | undefined>('readonly', (store) => store.get(id))

export const loadOutgoingMessages = (owner: string) =>
    runOutboxRequest<StoredOutgoingMessage[]>('readonly', (store) => store.index(OWNER_INDEX).getAll(owner))

export const clearOutgoingMessages = async (owner: string) => {
    const messages = await loadOutgoingMessages(owner)
    await Promise.all(messages.map((message) => deleteOutgoingMessage(message.id)))
}
