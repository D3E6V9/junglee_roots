import React, { useState, useEffect } from 'react';
import { Users, Heart, Sprout, Award, ArrowRight, Mail, Phone, MapPin } from 'lucide-react';
import axios from '../utils/axiosConfig';
import socketService from '../services/socketService';
import './AboutUs.css';

export default function BonsaiAboutUs() {
  const [scrollY, setScrollY] = useState(0);
  const [aboutData, setAboutData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Icon mapping
  const iconMap = {
    Heart: Heart,
    Sprout: Sprout,
    Award: Award,
    Users: Users
  };

  useEffect(() => {
    const handleScroll = () => setScrollY(window.scrollY);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    fetchAboutData();

    // Listen for AboutUs updates via Socket.io
    const socket = socketService.getSocket();
    socket.on('aboutUsUpdated', (data) => {
      console.log('AboutUs updated via socket:', data);
      fetchAboutData();
    });

    return () => {
      socket.off('aboutUsUpdated');
    };
  }, []);

  // Zoom-reveal effect for Mission/Vision cards. Uses IntersectionObserver
  // Works fine with Lenis smooth-scrolling because it observes layout intersection.
  useEffect(() => {
    // Observe both .zoom-card (mission/vision) and .zoom-reveal (value cards)
    const els = Array.from(document.querySelectorAll('.zoom-card, .zoom-reveal'));
    if (els.length === 0) return;

    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('in-view'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          // use a moderate threshold so card becomes sharp near center
          if (entry.isIntersecting && entry.intersectionRatio > 0.35) {
            entry.target.classList.add('in-view');
          } else {
            entry.target.classList.remove('in-view');
          }
        });
      },
      { threshold: [0.2, 0.35, 0.55] }
    );

    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [aboutData]);

  const fetchAboutData = async () => {
    try {
      setLoading(true);
      const apiUrl = '/api/aboutus';
      console.log('Fetching AboutUs data from:', apiUrl);
      const response = await axios.get(apiUrl);
      console.log('AboutUs data received:', response.data);
      setAboutData(response.data);
      setError(null);
    } catch (err) {
      console.error('Error fetching AboutUs data:', err);
      console.error('Error details:', {
        message: err.message,
        response: err.response?.data,
        status: err.response?.status,
        config: err.config?.url
      });
      setError(`Failed to load About Us information: ${err.response?.status === 404 ? 'API endpoint not found' : err.message}`);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-cyan-50 to-emerald-50 flex items-center justify-center">
        <div className="text-slate-600">Loading...</div>
      </div>
    );
  }

  if (error || !aboutData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-cyan-50 to-emerald-50 flex items-center justify-center">
        <div className="text-red-600">{error || 'Failed to load content'}</div>
      </div>
    );
  }

  const teamMembers = aboutData.teamMembers?.sort((a, b) => a.order - b.order) || [];
  const values = aboutData.values?.sort((a, b) => a.order - b.order) || [];
  const stats = aboutData.stats?.sort((a, b) => a.order - b.order) || [];

  return (
    <div className="bg-gradient-to-br from-slate-50 via-cyan-50 to-emerald-50 text-slate-900 min-h-screen">
      {/* Hero Section */}
      <section className="relative h-screen flex items-center justify-center overflow-hidden">
        <div 
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage: `url(${aboutData.heroSection?.heroImage?.url || 'https://images.unsplash.com/photo-1545652985-5edd365b12eb?w=1920&h=1080&fit=crop'})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            transform: `translateY(${scrollY * 0.5}px)`
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-cyan-100/50 to-slate-50" />
        
        <div className="relative z-10 text-center px-4 max-w-5xl mx-auto">
          <div className="mb-8 inline-block animate-pulse">
            <Sprout className="w-20 h-20 text-emerald-600" />
          </div>
          <h1 className="text-7xl md:text-8xl font-bold mb-6 bg-clip-text text-transparent bg-gradient-to-r from-emerald-600 via-cyan-600 to-emerald-600 animate-gradient">
            {aboutData.heroSection?.title || 'Junglee Studio'}
          </h1>
          <p className="text-2xl md:text-3xl text-slate-700 mb-8 font-light">
            {aboutData.heroSection?.subtitle || 'Cultivating Tranquility, One Tree at a Time'}
          </p>
        </div>

        <div className="absolute bottom-10 left-1/2 transform -translate-x-1/2 animate-bounce">
          <div className="w-6 h-10 border-2 border-emerald-600 rounded-full flex items-start justify-center p-2">
            <div className="w-1 h-3 bg-emerald-600 rounded-full" />
          </div>
        </div>
      </section>

      {/* Mission & Vision - Zoom Reveal Sections (full-screen cards) */}
      <section className="zoom-reveal-section">
        <div className="zoom-section">
          <div className="zoom-card text-only">
            <div className="mb-6">
              <div className="icon-wrap">
                <Heart className="w-6 h-6 text-emerald-600" />
              </div>
            </div>
            <h2 className="text-4xl md:text-5xl font-bold mb-4 text-slate-800">
              {aboutData.missionVision?.mission?.title || 'Our Mission'}
            </h2>
            <p className="text-lg md:text-xl text-slate-600 leading-relaxed max-w-4xl">
              {aboutData.missionVision?.mission?.content}
            </p>
          </div>
        </div>

        <div className="zoom-section">
          <div className="zoom-card text-only">
            <div className="mb-6">
              <div className="icon-wrap">
                <Sprout className="w-6 h-6 text-cyan-600" />
              </div>
            </div>
            <h2 className="text-4xl md:text-5xl font-bold mb-4 text-slate-800">
              {aboutData.missionVision?.vision?.title || 'Our Vision'}
            </h2>
            <p className="text-lg md:text-xl text-slate-600 leading-relaxed max-w-4xl">
              {aboutData.missionVision?.vision?.content}
            </p>
          </div>
        </div>
      </section>

      {/* Values Section */}
      <section className="py-32 px-4 bg-white/40">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-5xl md:text-6xl font-bold text-center mb-4 text-slate-800">
            Our Core Values
          </h2>
          <p className="text-center text-lg text-slate-600 mb-16 max-w-3xl mx-auto">
            The principles that guide every decision and shape every bonsai we create
          </p>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {values.map((value, i) => {
              const IconComponent = iconMap[value.icon];
              return (
                <div 
                  key={i}
                  className="group"
                  style={{ animationDelay: `${i * 100}ms` }}
                >
                  <div className="bg-white/80 backdrop-blur-sm p-6 rounded-xl border border-slate-200 shadow-sm h-full transform transition-all duration-500 hover:-translate-y-2 hover:shadow-xl zoom-reveal">
                    {IconComponent && <IconComponent className="w-10 h-10 text-emerald-600 mb-3 group-hover:scale-110 transition-transform duration-300" />}
                    <h3 className="text-xl font-bold mb-2 text-slate-800">{value.title}</h3>
                    <p className="text-slate-600 text-sm">{value.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Team Section */}
      <section className="py-32 px-4">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-5xl md:text-6xl font-bold text-center mb-4 text-slate-800">
            Meet Our Masters
          </h2>
          <p className="text-center text-lg text-slate-600 mb-16 max-w-3xl mx-auto">
            Passionate artisans dedicated to the timeless craft of bonsai cultivation
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {teamMembers.length > 0 ? (
              teamMembers.map((member, i) => (
                <div 
                  key={i}
                  className="group cursor-pointer"
                >
                  <div className="relative overflow-hidden rounded-3xl mb-6 shadow-lg hover:shadow-2xl transition-all duration-500 h-96">
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 z-10" />
                    <img 
                      src={member.image?.url} 
                      alt={member.name}
                      className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-700"
                    />
                    <div className="absolute inset-0 flex items-end p-4 transform translate-y-full group-hover:translate-y-0 transition-transform duration-500 z-20">
                      <p className="text-xs text-white font-medium leading-snug">{member.bio}</p>
                    </div>
                    
                    {/* Decorative corner accent */}
                    <div className="absolute top-3 right-3 w-8 h-8 border-t-2 border-r-2 border-white/40 opacity-0 group-hover:opacity-100 transition-opacity duration-500 z-20" />
                  </div>
                  <h3 className="text-2xl font-bold text-slate-800 group-hover:text-emerald-600 transition-colors text-center">
                    {member.name}
                  </h3>
                  <p className="text-cyan-600 font-medium text-base text-center">{member.role}</p>
                </div>
              ))
            ) : (
              <div className="col-span-full text-center text-slate-600 py-12">
                <p>No team members added yet</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-24 px-4 bg-gradient-to-r from-emerald-50 to-cyan-50">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            {stats.map((stat, i) => (
              <div key={i} className="group">
                <div className="text-5xl md:text-6xl font-bold text-emerald-600 mb-2 group-hover:scale-110 transition-transform">
                  {stat.number}
                </div>
                <div className="text-base text-slate-600">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-32 px-4 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-100/30 to-cyan-100/30" />
        <div className="max-w-5xl mx-auto relative z-10 text-center">
          <h2 className="text-5xl md:text-6xl font-bold mb-6 text-slate-800">
            {aboutData.ctaSection?.heading || 'Begin Your Bonsai Journey'}
          </h2>
          <p className="text-xl text-slate-600 mb-10 max-w-3xl mx-auto">
            {aboutData.ctaSection?.description || 'Join thousands of enthusiasts who\'ve discovered peace and artistry through our curated collection'}
          </p>
          
          <div className="flex justify-center items-center mb-12">
            <button
              onClick={() => { window.location.href = '/#collections'; }}
              className="group px-10 py-4 bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-700 hover:to-cyan-700 text-white rounded-full font-bold text-lg transition-all transform hover:scale-105 hover:shadow-xl hover:shadow-emerald-500/30 flex items-center gap-3">
              {aboutData.ctaSection?.primaryButtonText || 'Shop Collection'}
              <ArrowRight className="group-hover:translate-x-2 transition-transform" />
            </button>
          </div>

          <div className="flex flex-col md:flex-row gap-6 justify-center items-center text-slate-600">
            <div className="flex items-center gap-2 hover:text-emerald-600 transition-colors cursor-pointer">
              <Mail className="w-5 h-5" />
              <span className="text-sm">{aboutData.contactInfo?.email}</span>
            </div>
            <div className="flex items-center gap-2 hover:text-emerald-600 transition-colors cursor-pointer">
              <Phone className="w-5 h-5" />
              <span className="text-sm">{aboutData.contactInfo?.phone}</span>
            </div>
            <div className="flex items-center gap-2 hover:text-emerald-600 transition-colors cursor-pointer">
              <MapPin className="w-5 h-5" />
              <span className="text-sm">{aboutData.contactInfo?.address}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-10 px-4 border-t border-slate-200 bg-white/50">
        <div className="max-w-6xl mx-auto text-center text-slate-500">
          <p>© 2024 Junglee Studio. Crafted with patience and love.</p>
        </div>
      </footer>

      <style jsx>{`
        @keyframes gradient {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }
        .animate-gradient {
          background-size: 200% 200%;
          animation: gradient 3s ease infinite;
        }
      `}</style>
    </div>
  );
}
