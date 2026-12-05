import featureChat from '@/assets/home/feature-chat.png'
import featureCommunity from '@/assets/home/feature-community.png'
import featureShare from '@/assets/home/feature-share.png'

interface FeatureItem {
    id: number
    title: string
    description: string
    image: string
}

export default function FeaturesSection() {
    const featureList: FeatureItem[] = [
        {id: 1,
            title: 'Tán gẫu cùng hội bạn thân',
            description:'Tạo không gian riêng tư theo lời mời, nơi mọi bí mật và niềm vui thường nhật chỉ thuộc về nhóm của bạn.',
            image: featureChat,},
        {id: 2,title: 'Xây dựng cộng đồng gắn kết',
            description:
                'Thiết lập thế giới thực thuộc về chính bạn với phân quyền kênh linh hoạt cho lớp học hay nhóm dự án.',
            image: featureCommunity,},
        {id: 3,title: 'Chia sẻ mọi thứ dễ dàng',
            description:
                'Truyền tải hình ảnh chất lượng cao, tệp tin tức thì và gắn kết mọi thành viên trong tích tắc.',
            image: featureShare,},]
    return (
        <section className="py-12 sm:py-16">
            <div className="mx-auto max-w-3xl text-center">
                <h2 className="text-xl font-bold tracking-tight text-[#0a388a] dark:text-blue-300 sm:text-2xl">
                    Không gian chuyện trò được kiến tạo cho bạn</h2>
                <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400 sm:text-sm">
                    Khám phá môi trường giao tiếp liền mạch, an toàn và ngập tràn niềm vui cùng hội bạn thân thiết.
                </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3 lg:gap-8">
                {featureList.map((item) => (
                    <div key={item.id}
                        className="flex flex-col items-center rounded-3xl bg-[#eff5ff] dark:bg-slate-900 p-6 text-center transition-transform duration-200 hover:-translate-y-1 sm:p-8">
                        <div className="mb-6 flex h-40 w-full items-center justify-center">
                            <img src={item.image} alt={item.title} className="max-h-full max-w-full object-contain"/>
                        </div>
                        <h3 className="text-base font-bold text-[#0a388a] dark:text-blue-300 sm:text-lg">{item.title}</h3>
                        <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">{item.description}</p>
                    </div>
                ))}
            </div>
        </section>
    )
}

