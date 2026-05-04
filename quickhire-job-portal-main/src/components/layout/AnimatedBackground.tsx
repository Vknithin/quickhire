import React from 'react';

export function AnimatedBackground() {
  return (
    <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
      {/* Multi-layered mesh gradient background */}
      <div className="absolute inset-0 bg-mesh-gradient-vibrant" />
      
      {/* Animated mesh gradient layers */}
      <div className="absolute top-0 left-0 w-[800px] h-[800px] rounded-full bg-gradient-to-br from-primary/20 via-transparent to-transparent blur-3xl animate-mesh-1" />
      <div className="absolute bottom-0 right-0 w-[700px] h-[700px] rounded-full bg-gradient-to-tl from-secondary/25 via-transparent to-transparent blur-3xl animate-mesh-2" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-gradient-to-r from-accent/15 via-tertiary/10 to-transparent blur-3xl animate-mesh-3" />
      
      {/* Organic floating shapes */}
      <OrganicShapes />
    </div>
  );
}

function OrganicShapes() {
  return (
    <>
      {/* Large purple blob - top left */}
      <div className="absolute top-[10%] left-[5%] w-64 h-64 animate-float-slow">
        <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
          <path 
            fill="hsl(var(--primary) / 0.15)" 
            d="M44.7,-76.4C58.8,-69.2,71.8,-59.1,79.6,-45.8C87.4,-32.6,90,-16.3,88.5,-0.9C87,14.6,81.4,29.2,73.1,42.8C64.8,56.4,53.8,69,40.1,76.8C26.4,84.6,10,87.6,-5.3,85.9C-20.6,84.2,-34.8,77.8,-48.4,69.8C-62,61.8,-75,52.2,-82.6,39.1C-90.2,26,-92.4,9.4,-89.8,-5.9C-87.2,-21.2,-79.8,-35.2,-70.1,-47.4C-60.4,-59.6,-48.4,-70,-34.8,-76.8C-21.2,-83.6,-6,-86.8,7.5,-84.3C21,-81.8,30.6,-83.6,44.7,-76.4Z" 
            transform="translate(100 100)" 
          />
        </svg>
      </div>

      {/* Medium turquoise blob - top right */}
      <div className="absolute top-[5%] right-[10%] w-48 h-48 animate-float opacity-80">
        <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
          <path 
            fill="hsl(var(--secondary) / 0.2)" 
            d="M39.5,-65.9C51.4,-58.5,61.5,-48.3,68.4,-36.2C75.3,-24.1,79,-10.1,78.8,4.1C78.6,18.3,74.5,32.7,66.8,44.6C59.1,56.5,47.8,65.9,35.2,71.2C22.6,76.5,8.7,77.7,-4.9,75.8C-18.5,73.9,-31.7,68.9,-43.6,61.9C-55.5,54.9,-66.1,45.9,-72.4,34.2C-78.7,22.5,-80.7,8.1,-79.1,-5.7C-77.5,-19.5,-72.3,-32.7,-64.2,-44.2C-56.1,-55.7,-46.1,-65.5,-34.6,-73.2C-23.1,-80.9,-10.1,-86.5,1.8,-84.9C13.7,-83.3,27.6,-73.3,39.5,-65.9Z" 
            transform="translate(100 100)" 
          />
        </svg>
      </div>

      {/* Small pink circle - middle left */}
      <div className="absolute top-[40%] left-[8%] w-32 h-32 animate-float-reverse">
        <div className="w-full h-full rounded-full bg-gradient-to-br from-accent/25 to-accent/10 animate-pulse-glow" />
      </div>

      {/* Medium yellow blob - bottom left */}
      <div className="absolute bottom-[15%] left-[15%] w-40 h-40 animate-float-slow">
        <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
          <path 
            fill="hsl(var(--tertiary) / 0.18)" 
            d="M47.3,-79.4C61.8,-71.8,74.4,-59.4,81.5,-44.8C88.6,-30.2,90.2,-13.4,87.8,2.5C85.4,18.4,79,36.2,69.8,50.8C60.6,65.4,48.6,76.8,34.8,82.4C21,88,5.4,87.8,-9.7,85.1C-24.8,82.4,-39.4,77.2,-52.6,69.4C-65.8,61.6,-77.6,51.2,-84.3,38C-91,24.8,-92.6,8.8,-89.4,-5.7C-86.2,-20.2,-78.2,-33.2,-68.8,-45.2C-59.4,-57.2,-48.6,-68.2,-35.6,-76.6C-22.6,-85,-9.2,-90.8,3.5,-89.8C16.2,-88.8,32.8,-87,47.3,-79.4Z" 
            transform="translate(100 100)" 
          />
        </svg>
      </div>

      {/* Large orange blob - bottom right */}
      <div className="absolute bottom-[10%] right-[5%] w-56 h-56 animate-float">
        <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
          <path 
            fill="hsl(var(--quaternary) / 0.15)" 
            d="M41.3,-71.8C54.4,-64.3,66.3,-54.8,74.2,-42.6C82.1,-30.4,86,-15.5,85.3,-0.9C84.6,13.7,79.3,27.9,71.4,40.6C63.5,53.3,53,64.5,40.5,71.4C28,78.3,13.5,80.9,-1.2,79.8C-15.9,78.7,-31.2,73.9,-44.4,66.7C-57.6,59.5,-68.7,49.9,-76.3,37.9C-83.9,25.9,-88,11.5,-87.2,-2.5C-86.4,-16.5,-80.7,-30.1,-72.3,-42.3C-63.9,-54.5,-52.8,-65.3,-40.1,-73.1C-27.4,-80.9,-13.7,-85.7,0.3,-84.6C14.3,-83.5,28.2,-79.3,41.3,-71.8Z" 
            transform="translate(100 100)" 
          />
        </svg>
      </div>

      {/* Small accent circle - top center */}
      <div className="absolute top-[20%] left-[45%] w-24 h-24 animate-float-reverse">
        <div className="w-full h-full rounded-full bg-gradient-to-tr from-accent/20 to-primary/15 animate-pulse-glow" style={{ animationDelay: '1s' }} />
      </div>

      {/* Medium secondary blob - middle right */}
      <div className="absolute top-[50%] right-[12%] w-44 h-44 animate-float-slow" style={{ animationDelay: '2s' }}>
        <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
          <path 
            fill="hsl(var(--secondary) / 0.15)" 
            d="M36.5,-63.5C48.1,-56.8,59.1,-49.3,66.8,-39.1C74.5,-28.9,78.9,-16,80.4,-2.8C81.9,10.4,80.5,23.9,74.8,35.8C69.1,47.7,59.1,58,47.3,65.2C35.5,72.4,21.9,76.5,8.2,78.1C-5.5,79.7,-19.3,78.8,-31.7,74.2C-44.1,69.6,-55.1,61.3,-63.8,50.8C-72.5,40.3,-79,27.6,-81.2,14.1C-83.4,0.6,-81.3,-13.7,-75.4,-26.2C-69.5,-38.7,-59.8,-49.4,-48.4,-56.3C-37,-63.2,-24,-66.3,-11.7,-67.9C0.6,-69.5,24.9,-70.2,36.5,-63.5Z" 
            transform="translate(100 100)" 
          />
        </svg>
      </div>

      {/* Rotating ring accent - center */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] animate-rotate-slow opacity-10">
        <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
          <circle cx="100" cy="100" r="80" fill="none" stroke="hsl(var(--primary))" strokeWidth="0.5" />
          <circle cx="100" cy="100" r="90" fill="none" stroke="hsl(var(--secondary))" strokeWidth="0.3" />
          <circle cx="100" cy="100" r="70" fill="none" stroke="hsl(var(--accent))" strokeWidth="0.4" />
        </svg>
      </div>
    </>
  );
}
