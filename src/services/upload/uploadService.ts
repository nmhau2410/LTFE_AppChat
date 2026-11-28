import axios, { type AxiosProgressEvent } from 'axios'
export interface OptimizeImageOptions {
    maxWidth?: number
    maxHeight?: number
    quality?: number
}
export interface UploadImageOptions extends OptimizeImageOptions {
    skipOptimization?: boolean
    onProgress?: (loaded: number, total: number) => void
}
const getErrorMessage = (err: unknown, defaultPrefix: string): string => {
    if (axios.isAxiosError(err)) {
        const errorData = err.response?.data as { error?: { message?: string } } | undefined
        const status = err.response?.status
        return errorData?.error?.message || (status ? `${defaultPrefix} (${status})` : err.message || defaultPrefix)
    }
    return err instanceof Error ? err.message : defaultPrefix
}
export const optimizeImageToWebp = (file: File, options?: OptimizeImageOptions): Promise<File> => {
    return new Promise((resolve) => {
        if (file.type === 'image/gif' || file.type === 'image/svg+xml') {
            return resolve(file)
        }
        const img = new Image()
        const objectUrl = URL.createObjectURL(file)
        img.onload = () => {
            URL.revokeObjectURL(objectUrl)
            let { width, height } = img
            const maxWidth = options?.maxWidth ?? 1920
            const maxHeight = options?.maxHeight ?? 1920
            if (width > maxWidth || height > maxHeight) {
                const ratio = Math.min(maxWidth / width, maxHeight / height)
                width = Math.round(width * ratio)
                height = Math.round(height * ratio)
            }
            const canvas = document.createElement('canvas')
            canvas.width = width
            canvas.height = height
            const ctx = canvas.getContext('2d')
            if (!ctx) {
                return resolve(file)
            }
            ctx.drawImage(img, 0, 0, width, height)
            const quality = options?.quality ?? 0.8
            canvas.toBlob((blob) => {
                    if (!blob) {
                        return resolve(file)
                    }
                    const originalNameWithoutExt = file.name.substring(0, file.name.lastIndexOf('.')) || file.name
                    const webpFile = new File([blob], `${originalNameWithoutExt}.webp`, {
                        type: 'image/webp',
                        lastModified: Date.now(),
                    })
                    resolve(webpFile)
                }, 'image/webp', quality
            )
        }
        img.onerror = () => {
            URL.revokeObjectURL(objectUrl)
            resolve(file)
        }
        img.src = objectUrl
    })
}
export const uploadImageToCloudinary = async (file: File, options?: UploadImageOptions): Promise<string> => {
    const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME
    const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET
    let fileToUpload: File = file
    if (!options?.skipOptimization) {
        try {
            fileToUpload = await optimizeImageToWebp(file, options)
        } catch (error) {
            console.warn(error)
            fileToUpload = file
        }
    }
    const formData = new FormData()
    formData.append('file', fileToUpload)
    formData.append('upload_preset', uploadPreset)
    try {
        const response = await axios.post(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, formData, {
            onUploadProgress: (progressEvent: AxiosProgressEvent) => {
                if (options?.onProgress && progressEvent.total) {
                    options.onProgress(progressEvent.loaded, progressEvent.total)
        }
            },
        })
        return response.data.secure_url
    } catch (err: unknown) {
        throw new Error(getErrorMessage(err, 'Lỗi tải ảnh'))
    }
}
export const uploadMultipleImages = async (files: File[], options?: UploadImageOptions): Promise<string[]> => {
    return Promise.all(files.map((file) => uploadImageToCloudinary(file, options)))
}
export const uploadVideoToCloudinary = async (file: File, onProgress?: (loaded: number, total: number) => void,): Promise<string> => {
    const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME
    const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET
    const formData = new FormData()
    formData.append('file', file)
    formData.append('upload_preset', uploadPreset)
    try {
        const response = await axios.post(`https://api.cloudinary.com/v1_1/${cloudName}/video/upload`, formData, {
            onUploadProgress: (progressEvent: AxiosProgressEvent) => {
                if (onProgress && progressEvent.total) {
                    onProgress(progressEvent.loaded, progressEvent.total)
                }
            },
    })
        return response.data.secure_url
    } catch (err: unknown) {
        throw new Error(getErrorMessage(err, 'Lỗi tải video'))
    }
}
export const uploadMultipleVideos = async (files: File[], onProgressItem?: (index: number, loaded: number, total: number) => void,): Promise<string[]> => {
    return Promise.all(files.map((file, idx) => uploadVideoToCloudinary(file, (loaded, total) => onProgressItem?.(idx, loaded, total)),),)
}
export interface UploadedFileInfo {
    url: string
    name: string
    size: number
    format?: string
}
export const uploadRawFileToCloudinary = async (file: File, onProgress?: (loaded: number, total: number) => void,): Promise<UploadedFileInfo> => {
    const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME
    const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET
    const formData = new FormData()
    formData.append('file', file)
    formData.append('upload_preset', uploadPreset)
    try {
        const response = await axios.post(`https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`, formData, {
            onUploadProgress: (progressEvent: AxiosProgressEvent) => {
                if (onProgress && progressEvent.total) {
                    onProgress(progressEvent.loaded, progressEvent.total)
    }
            },
        })
    const data = response.data
    return {
        url: data.secure_url,
        name: file.name,
        size: file.size,
        format: data.format,
    }
    } catch (err: unknown) {
        throw new Error(getErrorMessage(err, 'Lỗi tải tệp tin'))
}
}
export const uploadMultipleFiles = async (files: File[], onProgressItem?: (index: number, loaded: number, total: number) => void,): Promise<UploadedFileInfo[]> => {
    return Promise.all(files.map((file, idx) => uploadRawFileToCloudinary(file, (loaded, total) => onProgressItem?.(idx, loaded, total)),),)
}
export const uploadService = {
    optimizeImageToWebp,
    uploadImage: uploadImageToCloudinary,
    uploadMultipleImages,
    uploadVideo: uploadVideoToCloudinary,
    uploadMultipleVideos,
    uploadFile: uploadRawFileToCloudinary,
    uploadMultipleFiles,
}
export default uploadService