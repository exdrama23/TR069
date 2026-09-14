import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { motion, type Variants } from "framer-motion";
import { Loader2 } from "lucide-react";
import { cn } from "../../lib/utils";

const cardVariants = cva(
  "relative flex flex-col justify-between w-full p-6 overflow-hidden rounded-2xl bg-white border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.03)] transition-all duration-300 ease-in-out group cursor-pointer",
  {
    variants: {
      variant: {
        default: "hover:border-[#c76236]/30 text-[#c76236]",
        red: "hover:border-rose-300 text-rose-600",
        blue: "hover:border-blue-300 text-blue-600",
        gray: "hover:border-gray-300 text-gray-700",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface ServiceCardProps
  extends VariantProps<typeof cardVariants> {
  title: string;
  description: string;
  icon: React.ReactNode;
  imgSrc?: string;
  isLoading?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  className?: string;
}

const cardAnimation: Variants = {
  hover: {
    scale: 1.02,
    transition: { duration: 0.3 },
  },
};

const imageAnimation: Variants = {
  hover: {
    scale: 1.1,
    rotate: 3,
    x: 10,
    transition: { duration: 0.4, ease: "easeInOut" as const },
  },
};

const ServiceCard = React.forwardRef<HTMLButtonElement, ServiceCardProps>(
  ({ className, variant, title, description, icon, imgSrc, isLoading, disabled, onClick }, ref) => {
    return (
      <motion.button
        className={cn(
          cardVariants({ variant, className }),
          (disabled || isLoading) && "opacity-50 cursor-not-allowed"
        )}
        ref={ref}
        variants={cardAnimation}
        whileHover={disabled || isLoading ? undefined : "hover"}
        disabled={disabled || isLoading}
        onClick={onClick}
        type="button"
      >
        <div className="relative z-10 flex flex-col h-full text-left w-full">
          <h3 className="text-[15px] font-bold text-gray-800 mb-1.5">{title}</h3>
          <p className="text-xs text-gray-500 leading-relaxed flex-1">{description}</p>

          <div className="mt-4 flex items-center gap-2 text-[11px] font-bold tracking-wider group-hover:underline opacity-70 group-hover:opacity-100 uppercase bg-transparent">
            {isLoading ? <Loader2 size={16} className="animate-spin" /> : icon}
            <span>{isLoading ? 'Executando...' : 'Executar'}</span>
          </div>
        </div>
        
        {imgSrc && (
          <motion.img
            src={imgSrc}
            alt=""
            className="absolute -right-4 -bottom-4 w-32 h-32 object-contain opacity-10 group-hover:opacity-20"
            variants={imageAnimation}
          />
        )}
      </motion.button>
    );
  }
);
ServiceCard.displayName = "ServiceCard";

export { ServiceCard };
