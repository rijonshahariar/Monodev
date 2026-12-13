import { Heart } from 'lucide-react'
import { assets } from "../assets/assets";

const Footer = () => {
    return (
        <footer className="flex flex-col relative items-center justify-center border-t border-border pt-16 pb-8 px-6 lg:px-8 w-full max-w-6xl mx-auto lg:pt-32">

            <div className="hidden lg:block absolute -top-1/3 right-0 lg:-right-10 bg-emerald-500 w-72 h-72 rounded-full -z-10 blur-[14rem] pointer-events-none"></div>

            <div className="hidden lg:block absolute bottom-0 left-0 lg:-left-10 bg-emerald-500 w-72 h-72 rounded-full -z-10 blur-[14rem] pointer-events-none"></div>

            <div className="grid gap-8 xl:grid-cols-3 xl:gap-8 w-full">

                <div className="flex flex-col items-start justify-start md:max-w-[200px]">
                    <div className="flex items-start">
                        <img
                            src={assets.logo}
                            alt="Monodev Logo"
                            className="h-5 sm:h-7"
                        />
                    </div>
                    <p className="text-muted-foreground mt-4 text-md text-start">
                        Build beautiful, functional websites, without writing code
                    </p>
                    <span className="mt-4 text-neutral-200 text-md flex items-center">
                        Made by <a href="https://github.com/rijonshahariar" className="text-emerald-500 mx-1 hover:text-foreground transition-all duration-300"> Rijon </a> with
                        <Heart className="w-3.5 h-3.5 ml-1 fill-primary text-primary" />
                    </span>
                </div>

                <div className="grid-cols-2 gap-8 grid mt-16 xl:col-span-2 xl:mt-0">
                    <div className="md:grid md:grid-cols-2 md:gap-8">
                        <div className="">
                            <h3 className="text-base font-medium text-white">
                                Product
                            </h3>
                            <ul className="mt-4 text-md text-muted-foreground">
                                <li className="mt-2">
                                    <a href="" className="hover:text-foreground transition-all duration-300">
                                        Features
                                    </a>
                                </li>
                                <li className="mt-2">
                                    <a href="" className="hover:text-foreground transition-all duration-300">
                                        Pricing
                                    </a>
                                </li>
                                <li className="mt-2">
                                    <a href="" className="hover:text-foreground transition-all duration-300">
                                        Testimonials
                                    </a>
                                </li>
                                <li className="mt-2">
                                    <a href="" className="hover:text-foreground transition-all duration-300">
                                        Integration
                                    </a>
                                </li>
                            </ul>
                        </div>
                        <div className="mt-10 md:mt-0 flex flex-col">
                            <h3 className="text-base font-medium text-white">
                                Integrations
                            </h3>
                            <ul className="mt-4 text-md text-muted-foreground">
                                <li className="">
                                    <a href="" className="hover:text-foreground transition-all duration-300">
                                        Facebook
                                    </a>
                                </li>
                                <li className="mt-2">
                                    <a href="" className="hover:text-foreground transition-all duration-300">
                                        Instagram
                                    </a>
                                </li>
                                <li className="mt-2">
                                    <a href="" className="hover:text-foreground transition-all duration-300">
                                        Twitter
                                    </a>
                                </li>
                                <li className="mt-2">
                                    <a href="" className="hover:text-foreground transition-all duration-300">
                                        LinkedIn
                                    </a>
                                </li>
                            </ul>
                        </div>
                    </div>
                    <div className="md:grid md:grid-cols-2 md:gap-8">
                        <div className="">
                            <h3 className="text-base font-medium text-white">
                                Resources
                            </h3>
                            <ul className="mt-4 text-md text-muted-foreground">
                                <li className="mt-2">
                                    <a href="" className="hover:text-foreground transition-all duration-300">
                                        Blog
                                    </a>
                                </li>
                                <li className="mt-2">
                                    <a href="" className="hover:text-foreground transition-all duration-300">
                                        Case Studies
                                    </a>
                                </li>
                                <li className="mt-2">
                                    <a href="" className="hover:text-foreground transition-all duration-300">
                                        Support
                                    </a>
                                </li>
                            </ul>
                        </div>
                        <div className="mt-10 md:mt-0 flex flex-col">
                            <h3 className="text-base font-medium text-white">
                                Company
                            </h3>
                            <ul className="mt-4 text-md text-muted-foreground">
                                <li className="">
                                    <a href="" className="hover:text-foreground transition-all duration-300">
                                        About Us
                                    </a>
                                </li>
                                <li className="mt-2">
                                    <a href="" className="hover:text-foreground transition-all duration-300">
                                        Privacy Policy
                                    </a>
                                </li>
                                <li className="mt-2">
                                    <a href="" className="hover:text-foreground transition-all duration-300">
                                        Terms & Conditions
                                    </a>
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>

            </div>

            <div className="mt-8 border-t border-border/40 pt-4 md:pt-8 w-full">
                <div className="flex flex-wrap sm:flex-row items-center justify-between gap-y-4 gap-x-2 relative z-10">
                    <p className='text-sm text-white/60'>© 2026 Monodev - AI Website Builder. All rights reserved.</p>
                    <div className="flex items-center gap-6 text-right">
                        <a href='/terms' className='text-sm text-white/60 hover:text-white transition-colors'>Terms & Conditions</a>
                        <div className='w-px h-4 bg-white/20'></div>
                        <a href='/privacy' className='text-sm text-white/60 hover:text-white transition-colors'>Privacy Policy</a>
                    </div>
                </div>
            </div>
        </footer>
    )
}

export default Footer