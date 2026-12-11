import React from 'react';

interface OurStoryProps {
  onOrder: () => void;
}

export default function OurStory({ onOrder }: OurStoryProps) {
  return (
    <div className="w-full bg-cream pb-20">
      {/* Hero */}
      <div className="max-w-7xl mx-auto px-8 py-20 flex flex-col items-center text-center">
        <h1 className="text-5xl md:text-7xl font-serif font-bold mb-6 text-dark">Our Story</h1>
        <p className="text-xl text-gray-600 max-w-2xl leading-relaxed">
          It started with a simple obsession: finding the perfect bean. We traveled across three continents, tasting hundreds of roasts, until we found the Immortal Blend.
        </p>
      </div>

      {/* Content */}
      <div className="max-w-5xl mx-auto px-8 grid md:grid-cols-2 gap-12 items-center mb-24">
        <div className="aspect-square rounded-2xl overflow-hidden shadow-2xl">
          <img src="https://images.unsplash.com/photo-1497935586351-b67a49e012bf?q=80&w=1000&auto=format&fit=crop" alt="Coffee beans" className="w-full h-full object-cover" />
        </div>
        <div>
          <h2 className="text-3xl font-serif font-bold mb-4">The Pursuit of Flavor</h2>
          <p className="text-gray-600 leading-relaxed mb-4">
            We believe coffee is more than just a morning routine—it's a ritual. Our beans are ethically sourced from high-altitude farms, where the soil and climate create a complex, robust flavor profile.
          </p>
          <p className="text-gray-600 leading-relaxed mb-8">
            Every batch is roasted in small quantities to ensure absolute perfection. No compromises, no shortcuts. Just pure, unadulterated coffee.
          </p>
          <button onClick={onOrder} className="bg-dark text-white px-8 py-3 rounded-full font-medium hover:bg-coffee transition">
            Taste the Difference
          </button>
        </div>
      </div>

      {/* Banner */}
      <div className="w-full h-96 relative">
        <img src="https://images.unsplash.com/photo-1447933601403-0c6688de566e?q=80&w=1600&auto=format&fit=crop" alt="Coffee shop" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
          <h2 className="text-white text-4xl font-serif font-bold text-center px-4">"Coffee is a language in itself."</h2>
        </div>
      </div>
    </div>
  );
}