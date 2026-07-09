import { motion } from "motion/react";

const MapLocation = () => {
  return (
    <section className="py-24 md:py-32 bg-paper border-t border-gray-100">
      <div className="container mx-auto px-6 md:px-12">
        <div className="flex flex-col items-center text-center mb-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="flex items-center gap-4 mb-6"
          >
             <div className="w-8 h-px bg-gold/50" />
             <span className="text-gold uppercase tracking-[0.4em] text-xs font-bold block">Location</span>
             <div className="w-8 h-px bg-gold/50" />
          </motion.div>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-oxblood font-serif text-4xl md:text-5xl lg:text-6xl mb-6 tracking-tight"
          >
            Find <span className="italic font-light text-oxblood/80">Us</span>
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-gray-500 font-light max-w-2xl text-sm md:text-base leading-relaxed"
          >
            Nestled in exclusivity, KAMOJAMAS Villa offers a private escape just moments from the city's highest points of interest. 
          </motion.p>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
          className="w-full h-[450px] md:h-[600px] border-[8px] border-white shadow-2xl relative bg-gray-100 group"
        >
          <iframe
            src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3964.673995166016!2d8.1393636!3d6.3117939!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x105c9f92ab89c3a9%3A0xbc5b2663e5a97f20!2sKamojama%20Villa!5e0!3m2!1sen!2sng!4v1700000000000!5m2!1sen!2sng"
            className="absolute top-0 left-0 w-full h-full border-0 transition-all duration-[2s]"
            allowFullScreen
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            title="Google Maps Location"
          ></iframe>
          
          <div className="absolute bottom-6 right-6 md:bottom-8 md:right-8 opacity-0 group-hover:opacity-100 transition-opacity duration-500">
             <a 
               href="https://maps.app.goo.gl/bfsCB5TTtmNNy5pz6" 
               target="_blank" 
               rel="noopener noreferrer"
               className="bg-oxblood text-white px-6 py-3 text-sm font-medium uppercase tracking-wider hover:bg-oxblood/90 transition-colors shadow-lg flex items-center gap-2"
             >
               Open Details in Maps
             </a>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default MapLocation;
