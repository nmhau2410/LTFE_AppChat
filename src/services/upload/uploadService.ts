export interface OptimizeImageOptions {
    maxWidth?: number
    maxHeight?: number
    quality?: number
}
export interface UploadImageOptions extends OptimizeImageOptions {
    skipOptimization?: boolean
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
    const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
        {
            method: 'POST',
            body: formData,
        }
    )
    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        const errorMessage = errorData.error?.message || `Lỗi tải ảnh (${response.status})`
        throw new Error(errorMessage)
    }
    const data = await response.json()
    return data.secure_url
}
export const uploadMultipleImages = async (files: File[], options?: UploadImageOptions): Promise<string[]> => {
    return Promise.all(files.map((file) => uploadImageToCloudinary(file, options)))
}
export const uploadVideoToCloudinary = async (file: File): Promise<string> => {
    const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME
    const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET
    const formData = new FormData()
    formData.append('file', file)
    formData.append('upload_preset', uploadPreset)
    const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/video/upload`, {
        method: 'POST',
        body: formData,
    })
    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        const errorMessage = errorData.error?.message || `Lỗi tải video (${response.status})`
        throw new Error(errorMessage)
    }
    const data = await response.json()
    return data.secure_url
}
export const uploadMultipleVideos = async (files: File[]): Promise<string[]> => {
    return Promise.all(files.map((file) => uploadVideoToCloudinary(file)))
}
export interface UploadedFileInfo {
    url: string
    name: string
    size: number
    format?: string
}
export const uploadRawFileToCloudinary = async (file: File): Promise<UploadedFileInfo> => {
    const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME
    const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET
    const formData = new FormData()
    formData.append('file', file)
    formData.append('upload_preset', uploadPreset)
    const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`, {
        method: 'POST',
        body: formData,
    })
    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        const errorMessage = errorData.error?.message || `Lỗi tải tệp tin (${response.status})`
        throw new Error(errorMessage)
    }
    const data = await response.json()
    return {
        url: data.secure_url,
        name: file.name,
        size: file.size,
        format: data.format,
    }
}
export const uploadMultipleFiles = async (files: File[]): Promise<UploadedFileInfo[]> => {
    return Promise.all(files.map((file) => uploadRawFileToCloudinary(file)))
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