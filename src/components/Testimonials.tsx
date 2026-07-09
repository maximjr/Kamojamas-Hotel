import { OptimizedImage } from "./OptimizedImage";
import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Star, ChevronLeft, ChevronRight } from "lucide-react";

const Testimonials = () => {
  const reviews = [
    {
      name: "Sophia Montgomery",
      role: "Luxury Travel Editor",
      text: "The architectural brilliance is only matched by the warmth of their staff. KAMOJAMAS Villa isn't just a place to stay; it's a profound experience of luxury and timeless tranquility.",
      image: "https://i.pravatar.cc/150?u=a042581f4e29026704d",
      rating: 5
    },
    {
      name: "Alexander Rossi",
      role: "Tech Executive",
      text: "From the seamless airport chauffeur to the exquisite private dining in our villa, every moment was perfection. The sky villa ocean view is simply unparalleled.",
      image: "https://i.pravatar.cc/150?u=a042581f4e29026704e",
      rating: 5
    },
    {
      name: "Isabella Chen",
      role: "Global Designer",
      text: "As someone who lives for aesthetics, I was moved by the meticulous attention to detail. The integration of organic textures with modern luxury is masterfully executed.",
      image: "https://i.pravatar.cc/150?u=a042581f4e29026704f",
      rating: 5
    }
  ];

  const [currentIndex, setCurrentIndex] = useState(0);
  const [direction, setDirection] = useState(0);

  const slideVariants = {
    enter: (direction: number) => ({
      x: direction > 0 ? 1000 : -1000,
      opacity: 0,
      scale: 0.95
    }),
    center: {
      zIndex: 1,
      x: 0,
      opacity: 1,
      scale: 1
    },
    exit: (direction: number) => ({
      zIndex: 0,
      x: direction < 0 ? 1000 : -1000,
      opacity: 0,
      scale: 0.95
    })
  };

  const swipeConfidenceThreshold = 10000;
  const swipePower = (offset: number, velocity: number) => {
    return Math.abs(offset) * velocity;
  };

  const paginate = (newDirection: number) => {
    setDirection(newDirection);
    setCurrentIndex((prevIndex) => {
      let nextIndex = prevIndex + newDirection;
      if (nextIndex < 0) nextIndex = reviews.length - 1;
      if (nextIndex >= reviews.length) nextIndex = 0;
      return nextIndex;
    });
  };

  return (
    <section className="py-24 md:py-32 bg-oxblood relative overflow-hidden text-white">
      <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-10 pointer-events-none" />
      
      <div className="container mx-auto px-6 md:px-12 relative z-10">
        <div className="flex flex-col items-center text-center mb-16 md:mb-24">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="flex items-center gap-4 mb-6"
          >
            <div className="w-8 h-px bg-gold/50" />
            <span className="text-gold uppercase tracking-[0.4em] text-xs font-bold block">
              Voices of Distinction
            </span>
            <div className="w-8 h-px bg-gold/50" />
          </motion.div>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="font-serif text-4xl md:text-5xl lg:text-6xl mb-8 tracking-tight"
          >
            What Our <span className="italic font-light text-white/80">Guests Say</span>
          </motion.h2>
        </div>

        <div className="relative max-w-4xl mx-auto h-[450px] md:h-[350px]">
          <AnimatePresence initial={false} custom={direction}>
            <motion.div
              key={currentIndex}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{
                x: { type: "spring", stiffness: 300, damping: 30 },
                opacity: { duration: 0.2 }
              }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={1}
              onDragEnd={(e, { offset, velocity }) => {
                const swipe = swipePower(offset.x, velocity.x);

                if (swipe < -swipeConfidenceThreshold) {
                  paginate(1);
                } else if (swipe > swipeConfidenceThreshold) {
                  paginate(-1);
                }
              }}
              className="absolute inset-0 w-full flex flex-col items-center text-center px-4"
            >
              <div className="flex gap-1 mb-8">
                {[...Array(reviews[currentIndex].rating)].map((_, i) => (
                  <Star key={i} size={20} className="text-gold fill-current" />
                ))}
              </div>
              
              <p className="text-xl md:text-3xl font-serif italic text-white/90 leading-relaxed mb-10 max-w-3xl">
                "{reviews[currentIndex].text}"
              </p>
              
              <div className="flex flex-col items-center gap-4 mt-auto">
                <div className="relative">
                  <OptimizedImage
                    src={reviews[currentIndex].image}
                    alt={`${reviews[currentIndex].name}, verified guest review`}
                    className="w-16 h-16 md:w-20 md:h-20 object-cover ring-2 ring-gold/30 rounded-full"
                    referrerPolicy="no-referrer"
                    loading="lazy"
                  />
                </div>
                <div>
                  <h4 className="flex items-center justify-center gap-2 font-serif font-bold text-lg md:text-xl">
                    {reviews[currentIndex].name}
                    <svg className="w-5 h-5 text-gold" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                  </h4>
                  <p className="text-gold text-[10px] md:text-xs uppercase tracking-[0.2em] font-bold mt-2">
                    {reviews[currentIndex].role}
                  </p>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Carousel Controls */}
          <div className="absolute top-1/2 -translate-y-1/2 left-0 right-0 flex justify-between pointer-events-none px-2 md:px-0 z-20 hidden md:flex">
            <button
              className="pointer-events-auto bg-white/5 hover:bg-white/10 text-white p-3 md:p-4 rounded-full backdrop-blur-sm transition-all hover:scale-110 border border-white/10 -ml-12"
              onClick={() => paginate(-1)}
              aria-label="Previous testimonial"
            >
              <ChevronLeft size={24} />
            </button>
            <button
              className="pointer-events-auto bg-white/5 hover:bg-white/10 text-white p-3 md:p-4 rounded-full backdrop-blur-sm transition-all hover:scale-110 border border-white/10 -mr-12"
              onClick={() => paginate(1)}
              aria-label="Next testimonial"
            >
              <ChevronRight size={24} />
            </button>
          </div>
        </div>
        
        {/* Indicators */}
        <div className="flex justify-center gap-3 mt-12">
          {reviews.map((_, idx) => (
            <button
              key={idx}
              onClick={() => {
                setDirection(idx > currentIndex ? 1 : -1);
                setCurrentIndex(idx);
              }}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                idx === currentIndex ? "w-8 bg-gold" : "w-2 bg-white/20 hover:bg-white/40"
              }`}
              aria-label={`Go to testimonial ${idx + 1}`}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default Testimonials;
