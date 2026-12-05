import HomeNavbar from './components/HomeNavbar'
import HeroSection from './components/HeroSection'
import FeaturesSection from './components/FeaturesSection'
import CtaSection from './components/CtaSection'
import HomeFooter from './components/HomeFooter'

export default function Home() {
    return (
        <div className="flex min-h-screen flex-col bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100">
            <HomeNavbar />
            <main className="mx-auto w-full max-w-7xl flex-1 px-6 sm:px-8">
                <HeroSection />
                <FeaturesSection />
                <CtaSection />
            </main>
            <HomeFooter />
        </div>
    )
}