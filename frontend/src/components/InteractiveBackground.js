import React, { useEffect, useRef } from 'react';
import './InteractiveBackground.css';

const InteractiveBackground = () => {
  const canvasRef = useRef(null);
  const cursorRef = useRef(null);
  const cursorDotRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const cursor = cursorRef.current;
    const cursorDot = cursorDotRef.current;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    // Color palette from the design (fresh/energetic to corporate/serious)
    const colors = [
      '#B8E8F5', '#C5D5F7', // Light fresh colors
      '#7DD3F0', '#8BA8E8', // Medium fresh
      '#4EBFEB', '#5B87E0', // Bright energetic
      '#2FB5E8', '#3D6FD9', // Deep energetic
      '#2CA5D8', '#2F5FD4', // Transitional
      '#4A9BB8', '#2D53BE', // Medium corporate
      '#3D8BA8', '#2645B8', // Deep corporate
      '#2F7490', '#1E3A9E', // Darker corporate
      '#265A78', '#162F8A'  // Deepest serious
    ];

    let mouse = { x: canvas.width / 2, y: canvas.height / 2 };
    let targetMouse = { x: canvas.width / 2, y: canvas.height / 2 };
    let waves = [];
    let mouseHistory = [];

    class Wave {
      constructor(x, y) {
        this.x = x;
        this.y = y;
        this.radius = 0;
        this.maxRadius = 300;
        this.opacity = 0.6;
        this.speed = 3;
      }

      draw() {
        if (this.radius < this.maxRadius) {
          this.radius += this.speed;
          this.opacity -= 0.01;
        }

        if (this.opacity > 0) {
          ctx.strokeStyle = `rgba(255, 255, 255, ${this.opacity})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      isFinished() {
        return this.opacity <= 0 || this.radius >= this.maxRadius;
      }
    }

    const init = () => {
      mouseHistory = [];
      waves = [];
    };

    const animate = () => {
      // Smooth mouse movement
      mouse.x += (targetMouse.x - mouse.x) * 0.15;
      mouse.y += (targetMouse.y - mouse.y) * 0.15;

      // Create base gradient background
      const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      gradient.addColorStop(0, colors[0]);
      gradient.addColorStop(0.25, colors[2]);
      gradient.addColorStop(0.5, colors[4]);
      gradient.addColorStop(0.75, colors[6]);
      gradient.addColorStop(1, colors[colors.length - 1]);
      
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Create flowing color distortion based on mouse position
      for (let i = 0; i < 5; i++) {
        const offsetX = Math.sin(Date.now() * 0.001 + i) * 100;
        const offsetY = Math.cos(Date.now() * 0.001 + i) * 100;
        const distortGradient = ctx.createRadialGradient(
          mouse.x + offsetX, 
          mouse.y + offsetY, 
          0, 
          mouse.x + offsetX, 
          mouse.y + offsetY, 
          400
        );
        distortGradient.addColorStop(0, `rgba(${100 + i * 30}, ${150 + i * 20}, 255, 0.15)`);
        distortGradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = distortGradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      // Add mouse trail with color shift
      mouseHistory.push({ x: mouse.x, y: mouse.y });
      if (mouseHistory.length > 20) mouseHistory.shift();

      for (let i = 0; i < mouseHistory.length - 1; i++) {
        const alpha = i / mouseHistory.length;
        const colorIndex = Math.floor((i / mouseHistory.length) * colors.length);
        ctx.strokeStyle = colors[colorIndex] + Math.floor(alpha * 100).toString(16).padStart(2, '0');
        ctx.lineWidth = 8 * alpha;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(mouseHistory[i].x, mouseHistory[i].y);
        ctx.lineTo(mouseHistory[i + 1].x, mouseHistory[i + 1].y);
        ctx.stroke();
      }

      // Animate waves
      waves = waves.filter(wave => !wave.isFinished());
      waves.forEach(wave => wave.draw());

      // Add pulsing glow at mouse position
      const glowSize = 150 + Math.sin(Date.now() * 0.003) * 50;
      const mouseGlow = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, glowSize);
      mouseGlow.addColorStop(0, 'rgba(255, 255, 255, 0.3)');
      mouseGlow.addColorStop(0.5, 'rgba(200, 230, 255, 0.1)');
      mouseGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = mouseGlow;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      requestAnimationFrame(animate);
    };

    // Mouse movement handler
    let lastWaveTime = 0;
    const handleMouseMove = (e) => {
      targetMouse.x = e.clientX;
      targetMouse.y = e.clientY;

      // Create wave ripples on mouse movement
      const now = Date.now();
      if (now - lastWaveTime > 100) {
        waves.push(new Wave(e.clientX, e.clientY));
        lastWaveTime = now;
      }

      cursor.style.left = e.clientX - 20 + 'px';
      cursor.style.top = e.clientY - 20 + 'px';
      cursorDot.style.left = e.clientX - 4 + 'px';
      cursorDot.style.top = e.clientY - 4 + 'px';
    };

    // Resize handler
    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      init();
    };

    // Event listeners
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('resize', handleResize);

    init();
    animate();

    // Cleanup
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <div className="interactive-background-wrapper">
      <canvas ref={canvasRef} className="interactive-canvas"></canvas>
      <div ref={cursorRef} className="interactive-cursor"></div>
      <div ref={cursorDotRef} className="interactive-cursor-dot"></div>
    </div>
  );
};

export default InteractiveBackground;
