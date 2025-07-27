import FutureBoard from "./FutureBoard";
import Image from "next/image";
import FutureboardLogo from "../images/Futureboard_bw.svg";
import { ArrowRight } from "lucide-react";

const Hero = () => {
  return (
    <section id="company" className="w-full h-screen flex items-center justify-center relative overflow-hidden">
      <div className="absolute inset-0 w-full h-full bg-gradient-to-b from-[#FBFFE9] to-[#FBFFE9]/80 z-0"></div>
      <div className="absolute top-3 sm:top-6 left-3 sm:left-6 z-20 flex flex-col items-start gap-1 sm:gap-2">
        <Image
          src={FutureboardLogo}
          alt="Futureboard Logo"
          width={200}
          height={50}
          className="w-auto h-8 sm:h-12 md:h-14"
        />
        {/* <p className="text-black text-lg font-medium">CREATING A BETTER TMR</p> */}
      </div>
      <div className="absolute top-3 sm:top-6 right-3 sm:right-6 z-20 flex flex-col sm:flex-row gap-2 sm:gap-3">
        <button className="flex items-center justify-center gap-1 sm:gap-2 px-2 sm:px-3 py-1.5 sm:py-2 bg-[#111827] text-[#E6FF74] rounded-lg hover:bg-[#1F2937] transition-colors text-xs sm:text-sm md:text-base touch-target">
          <a href="https://kraijai.futureboard.xyz/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 sm:gap-2">
            <span>KraiJai</span>
            <ArrowRight className="w-3 h-3 sm:w-4 sm:h-4" />
          </a>
        </button>
        <button className="flex items-center justify-center gap-1 sm:gap-2 px-2 sm:px-3 py-1.5 sm:py-2 bg-[#111827] text-[#E6FF74] rounded-lg hover:bg-[#1F2937] transition-colors text-xs sm:text-sm md:text-base touch-target">
          <a href="https://jobseekr.futureboard.xyz/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 sm:gap-2">
            <span>Job Seeker</span>
            <ArrowRight className="w-3 h-3 sm:w-4 sm:h-4" />
          </a>
        </button>
      </div>
      <div className="w-full h-full relative">
        <FutureBoard />
      </div>
    </section>
  );
};

export default Hero; 