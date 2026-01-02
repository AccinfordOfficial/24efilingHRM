import React, { useState, useEffect } from 'react';
import type { ModalType } from '../types';
import {
    CheckCircle2, ArrowRight, Star, Globe, Shield, Zap,
    Users, Briefcase, BarChart3, ChevronRight, Play, Menu, X
} from 'lucide-react';

interface LandingPageProps {
    onLoginClick: (type: ModalType) => void;
}

const Logo = () => (
    <div className="flex items-center gap-2 group cursor-pointer">
        <img src="/logo-blue.png" alt="24eFiling Logo" className="h-12 w-auto object-contain transition-transform duration-300 group-hover:scale-105" />
    </div>
);

const NavLink = ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a
        href={href}
        className="text-sm font-medium text-gray-600 hover:text-blue-600 transition-colors relative group py-2"
    >
        {children}
        <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-blue-600 transition-all duration-300 group-hover:w-full opacity-0 group-hover:opacity-100"></span>
    </a>
);

export const LandingPage: React.FC<LandingPageProps> = ({ onLoginClick }) => {
    const [scrolled, setScrolled] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    useEffect(() => {
        const handleScroll = () => setScrolled(window.scrollY > 20);
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    return (
        <div className="min-h-screen bg-white font-sans selection:bg-blue-100 selection:text-blue-900">
            {/* Navigation */}
            <header
                className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 border-b ${scrolled ? 'bg-white/80 backdrop-blur-md border-gray-100 py-3 shadow-sm' : 'bg-transparent border-transparent py-5'
                    }`}
            >
                <div className="container mx-auto px-6 flex justify-between items-center">
                    <Logo />

                    {/* Desktop Nav */}
                    <nav className="hidden md:flex items-center gap-8">
                        <NavLink href="#product">Product</NavLink>
                        <NavLink href="#solutions">Solutions</NavLink>
                        <NavLink href="#pricing">Pricing</NavLink>
                        <NavLink href="#about">Company</NavLink>
                    </nav>

                    {/* Auth Buttons */}
                    <div className="hidden md:flex items-center gap-4">
                        <button
                            onClick={() => onLoginClick('employeeLogin')}
                            className="text-sm font-semibold text-gray-700 hover:text-blue-600 transition-colors"
                        >
                            Log in
                        </button>
                        <button
                            onClick={() => onLoginClick('adminLogin')}
                            className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-full shadow-lg shadow-blue-500/20 transition-all hover:shadow-blue-500/30 hover:-translate-y-0.5 active:translate-y-0"
                        >
                            Admin Portal
                        </button>
                    </div>

                    {/* Mobile Menu Toggle */}
                    <button
                        className="md:hidden text-gray-600"
                        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                    >
                        {mobileMenuOpen ? <X /> : <Menu />}
                    </button>
                </div>

                {/* Mobile Menu */}
                {mobileMenuOpen && (
                    <div className="absolute top-full left-0 right-0 bg-white border-b border-gray-100 p-6 md:hidden shadow-xl animate-in fade-in slide-in-from-top-4">
                        <nav className="flex flex-col gap-4">
                            <a href="#" className="text-gray-600 font-medium p-2 hover:bg-gray-50 rounded-lg">Product</a>
                            <a href="#" className="text-gray-600 font-medium p-2 hover:bg-gray-50 rounded-lg">Solutions</a>
                            <a href="#" className="text-gray-600 font-medium p-2 hover:bg-gray-50 rounded-lg">Pricing</a>
                            <hr className="border-gray-100" />
                            <div className="grid gap-3">
                                <button
                                    onClick={() => onLoginClick('employeeLogin')}
                                    className="w-full py-3 text-center font-semibold text-gray-700 border border-gray-200 rounded-xl hover:bg-gray-50"
                                >
                                    Employee Login
                                </button>
                                <button
                                    onClick={() => onLoginClick('adminLogin')}
                                    className="w-full py-3 text-center font-semibold text-white bg-blue-600 rounded-xl shadow-lg shadow-blue-500/20"
                                >
                                    Admin Portal
                                </button>
                            </div>
                        </nav>
                    </div>
                )}
            </header>

            <main className="pt-24 lg:pt-32">
                {/* Hero Section */}
                <section className="relative overflow-hidden pb-20 lg:pb-32">
                    {/* Background Blobs */}
                    <div className="absolute -top-40 -right-40 w-[600px] h-[600px] bg-blue-100/50 rounded-full blur-3xl opacity-50 pointer-events-none animate-pulse-slow"></div>
                    <div className="absolute top-20 -left-20 w-[400px] h-[400px] bg-purple-100/50 rounded-full blur-3xl opacity-50 pointer-events-none"></div>

                    <div className="container mx-auto px-6 relative z-10">
                        <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-20">
                            <div className="lg:w-1/2 space-y-8 text-center lg:text-left">
                                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-100 text-blue-600 text-xs font-semibold uppercase tracking-wide">
                                    <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse"></span>
                                    New: AI-Powered Recruitment
                                </div>
                                <h1 className="text-5xl lg:text-7xl font-extrabold text-gray-900 leading-[1.1] tracking-tight">
                                    People first, <br />
                                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">everything else second.</span>
                                </h1>
                                <p className="text-xl text-gray-600 leading-relaxed max-w-2xl mx-auto lg:mx-0">
                                    The all-in-one HR platform that automates the busywork so you can focus on building a world-class culture.
                                </p>
                                <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
                                    <button onClick={() => onLoginClick('employeeLogin')} className="w-full sm:w-auto px-8 py-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xl shadow-blue-500/20 transition-all hover:scale-105 active:scale-95 flex items-center justify-center gap-2">
                                        Employee Portal
                                        <ArrowRight className="w-5 h-5" />
                                    </button>
                                    <button className="w-full sm:w-auto px-8 py-4 bg-white hover:bg-gray-50 text-gray-700 font-bold border border-gray-200 rounded-xl transition-all hover:border-gray-300 flex items-center justify-center gap-2">
                                        <Play className="w-5 h-5 fill-current" />
                                        Watch Democracy
                                    </button>
                                </div>
                                <div className="pt-4 flex items-center justify-center lg:justify-start gap-6 text-sm text-gray-500 font-medium">
                                    <div className="flex items-center gap-2">
                                        <CheckCircle2 className="w-5 h-5 text-green-500" />
                                        Free 14-day trial
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <CheckCircle2 className="w-5 h-5 text-green-500" />
                                        No credit card required
                                    </div>
                                </div>
                            </div>

                            <div className="lg:w-1/2 relative">
                                <div className="relative rounded-2xl overflow-hidden shadow-2xl border border-gray-200 bg-white">
                                    <div className="absolute top-0 inset-x-0 h-11 bg-gray-50 border-b border-gray-100 flex items-center gap-2 px-4">
                                        <div className="w-3 h-3 rounded-full bg-red-400"></div>
                                        <div className="w-3 h-3 rounded-full bg-yellow-400"></div>
                                        <div className="w-3 h-3 rounded-full bg-green-400"></div>
                                    </div>
                                    <img
                                        src="https://images.unsplash.com/photo-1531403009284-440f080d1e12?ixlib=rb-4.0.3&auto=format&fit=crop&w=2000&q=80"
                                        alt="Platform Dashboard"
                                        className="w-full h-auto mt-11 opacity-90 hover:opacity-100 transition-opacity duration-500"
                                    />
                                    {/* Float Card 1 */}
                                    <div className="absolute -left-12 top-24 bg-white p-4 rounded-xl shadow-xl border border-gray-100 hidden md:flex items-center gap-4 animate-bounce-slow">
                                        <div className="bg-green-100 p-2 rounded-lg">
                                            <CheckCircle2 className="w-6 h-6 text-green-600" />
                                        </div>
                                        <div>
                                            <p className="font-bold text-gray-900">Payroll Run</p>
                                            <p className="text-xs text-green-600 font-semibold">Success • Just now</p>
                                        </div>
                                    </div>
                                    {/* Float Card 2 */}
                                    <div className="absolute -right-8 bottom-24 bg-white p-4 rounded-xl shadow-xl border border-gray-100 hidden md:block animate-pulse-slow">
                                        <div className="flex -space-x-3">
                                            {[1, 2, 3].map(i => (
                                                <div key={i} className={`w-10 h-10 rounded-full border-2 border-white bg-gray-200 flex items-center justify-center text-xs font-bold text-gray-500 shadow-sm z-${10 - i}`}>
                                                    <Users className="w-5 h-5" />
                                                </div>
                                            ))}
                                            <div className="w-10 h-10 rounded-full border-2 border-white bg-blue-600 flex items-center justify-center text-xs font-bold text-white shadow-sm z-10">
                                                +12
                                            </div>
                                        </div>
                                        <p className="text-xs text-gray-500 mt-2 font-medium text-center">New Hires this week</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Social Proof */}
                <section className="py-12 border-y border-gray-100 bg-gray-50/50">
                    <div className="container mx-auto px-6">
                        <p className="text-center text-sm font-semibold text-gray-500 uppercase tracking-widest mb-8">Trusted by 4,000+ forward-thinking companies</p>
                        <div className="flex flex-wrap justify-center items-center gap-12 opacity-60 grayscale hover:grayscale-0 transition-all duration-500">
                            {/* Mock Logos */}
                            {['Acme Corp', 'Global Dynamics', 'Nebula', 'Circle', 'FoxRun', 'Trellis'].map(name => (
                                <div key={name} className="text-xl font-bold font-serif text-gray-400 hover:text-gray-800 transition-colors cursor-default">
                                    {name}
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Features Grid */}
                <section id="solutions" className="py-24 bg-white">
                    <div className="container mx-auto px-6">
                        <div className="text-center max-w-3xl mx-auto mb-20">
                            <h2 className="text-3xl lg:text-4xl font-extrabold text-gray-900 mb-6">Everything you need to manage your people</h2>
                            <p className="text-xl text-gray-600">From hiring to retiring, we've got the tools to make your workflow smoother and your employees happier.</p>
                        </div>

                        <div className="grid md:grid-cols-3 gap-8">
                            <FeatureCard
                                icon={Users}
                                title="Recruitment & Onboarding"
                                desc="Automate your hiring pipeline and give new hires a magical first day experience."
                                color="bg-blue-100 text-blue-600"
                            />
                            <FeatureCard
                                icon={Briefcase}
                                title="Time & Attendance"
                                desc="Track hours, manage leave, and sync with payroll seamlessly. No spreadsheets."
                                color="bg-purple-100 text-purple-600"
                            />
                            <FeatureCard
                                icon={BarChart3}
                                title="People Analytics"
                                desc="Understand your workforce with real-time insights on retention, performance, and more."
                                color="bg-pink-100 text-pink-600"
                            />
                            <FeatureCard
                                icon={Shield}
                                title="Compliance & Docs"
                                desc="Store documents securely and stay compliant with local labor laws automatically."
                                color="bg-green-100 text-green-600"
                            />
                            <FeatureCard
                                icon={Zap}
                                title="Performance Reviews"
                                desc="Run 360° reviews that actually help employees grow, without the paperwork pain."
                                color="bg-yellow-100 text-yellow-600"
                            />
                            <FeatureCard
                                icon={Globe}
                                title="Remote Management"
                                desc="Tools designed for distributed teams. Manage assets, expenses, and access anywhere."
                                color="bg-orange-100 text-orange-600"
                            />
                        </div>
                    </div>
                </section>

                {/* Modern CTA */}
                <section className="py-24">
                    <div className="container mx-auto px-6">
                        <div className="bg-blue-600 rounded-3xl overflow-hidden shadow-2xl relative">
                            {/* Pattern */}
                            <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:20px_20px]"></div>

                            <div className="relative md:flex items-center justify-between p-12 lg:p-20">
                                <div className="md:w-1/2 text-white space-y-6">
                                    <h2 className="text-3xl md:text-5xl font-bold">Ready to modernize your HR?</h2>
                                    <p className="text-blue-100 text-lg max-w-md">Join thousands of companies creating better workplaces today. Start your free trial.</p>
                                    <div className="flex flex-col sm:flex-row gap-4 pt-4">
                                        <button className="px-8 py-3.5 bg-white text-blue-600 font-bold rounded-xl shadow-lg hover:bg-gray-100 transition-colors">
                                            Start Free Trial
                                        </button>
                                        <button onClick={() => onLoginClick('employeeLogin')} className="px-8 py-3.5 bg-blue-700 text-white font-bold rounded-xl border border-blue-500 hover:bg-blue-800 transition-colors">
                                            Login to Portal
                                        </button>
                                    </div>
                                </div>
                                <div className="hidden md:block md:w-1/3">
                                    {/* Abstract Graphic */}
                                    <div className="bg-white/10 backdrop-blur-lg p-8 rounded-2xl border border-white/20 transform rotate-3">
                                        <div className="flex items-center gap-4 mb-4">
                                            <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center text-blue-600 font-bold text-xl">
                                                JD
                                            </div>
                                            <div>
                                                <div className="h-4 w-32 bg-white/80 rounded mb-2"></div>
                                                <div className="h-3 w-20 bg-white/50 rounded"></div>
                                            </div>
                                        </div>
                                        <div className="space-y-3">
                                            <div className="h-3 w-full bg-white/30 rounded"></div>
                                            <div className="h-3 w-full bg-white/30 rounded"></div>
                                            <div className="h-3 w-2/3 bg-white/30 rounded"></div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
            </main>

            {/* Footer */}
            <footer className="bg-gray-900 border-t border-gray-800 text-gray-400 py-16">
                <div className="container mx-auto px-6">
                    <div className="grid md:grid-cols-4 gap-12 mb-12">
                        <div className="col-span-1 md:col-span-1">
                            <div className="flex items-center gap-2 mb-6">
                                <div className="w-8 h-8 flex items-center justify-center bg-gray-800 rounded-lg text-white font-bold">24</div>
                                <span className="text-xl font-bold text-white">eFiling</span>
                            </div>
                            <p className="text-sm">Building the operating system for the modern workplace.</p>
                        </div>
                        <div>
                            <h4 className="text-white font-semibold mb-4">Product</h4>
                            <ul className="space-y-2 text-sm">
                                <li><a href="#" className="hover:text-blue-400 transition-colors">Features</a></li>
                                <li><a href="#" className="hover:text-blue-400 transition-colors">Pricing</a></li>
                                <li><a href="#" className="hover:text-blue-400 transition-colors">Integrations</a></li>
                                <li><a href="#" className="hover:text-blue-400 transition-colors">Changelog</a></li>
                            </ul>
                        </div>
                        <div>
                            <h4 className="text-white font-semibold mb-4">Company</h4>
                            <ul className="space-y-2 text-sm">
                                <li><a href="#" className="hover:text-blue-400 transition-colors">About Us</a></li>
                                <li><a href="#" className="hover:text-blue-400 transition-colors">Careers</a></li>
                                <li><a href="#" className="hover:text-blue-400 transition-colors">Blog</a></li>
                                <li><a href="#" className="hover:text-blue-400 transition-colors">Contact</a></li>
                            </ul>
                        </div>
                        <div>
                            <h4 className="text-white font-semibold mb-4">Legal</h4>
                            <ul className="space-y-2 text-sm">
                                <li><a href="#" className="hover:text-blue-400 transition-colors">Privacy</a></li>
                                <li><a href="#" className="hover:text-blue-400 transition-colors">Terms</a></li>
                                <li><a href="#" className="hover:text-blue-400 transition-colors">Security</a></li>
                            </ul>
                        </div>
                    </div>
                    <div className="pt-8 border-t border-gray-800 flex flex-col md:flex-row justify-between items-center text-sm">
                        <p>&copy; {new Date().getFullYear()} 24 eFiling Inc. All rights reserved.</p>
                        <div className="flex gap-6 mt-4 md:mt-0">
                            <a href="#" className="hover:text-white transition-colors">Twitter</a>
                            <a href="#" className="hover:text-white transition-colors">LinkedIn</a>
                            <a href="#" className="hover:text-white transition-colors">GitHub</a>
                        </div>
                    </div>
                </div>
            </footer>
        </div>
    );
};

// Feature Card Component
const FeatureCard = ({ icon: Icon, title, desc, color }: any) => (
    <div className="group p-8 rounded-2xl bg-white border border-gray-100 hover:border-blue-100 shadow-sm hover:shadow-xl hover:shadow-blue-500/10 transition-all duration-300">
        <div className={`w-14 h-14 rounded-xl ${color} flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300`}>
            <Icon className="w-7 h-7" />
        </div>
        <h3 className="text-xl font-bold text-gray-900 mb-3 group-hover:text-blue-600 transition-colors">{title}</h3>
        <p className="text-gray-600 leading-relaxed">
            {desc}
        </p>
        <div className="mt-6 flex items-center gap-2 text-sm font-semibold text-blue-600 opacity-0 group-hover:opacity-100 transform translate-y-2 group-hover:translate-y-0 transition-all">
            Learn more <ChevronRight className="w-4 h-4" />
        </div>
    </div>
);