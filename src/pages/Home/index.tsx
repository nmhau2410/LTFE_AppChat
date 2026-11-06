import HomeNavbar from './components/HomeNavbar'
import HeroSection from './components/HeroSection'
import FeaturesSection from './components/FeaturesSection'
import CtaSection from './components/CtaSection'

export default function Home() {
    return (
        <div className="min-h-screen bg-white text-slate-900">
            <HomeNavbar />
            <main className="mx-auto max-w-7xl px-6 sm:px-8">
                <HeroSection />
                <FeaturesSection />
                <CtaSection />
            </main>
        </div>
    )
}