/**
 * Chatbot Data Provider - Unified Interface for Internal & External Data
 * 
 * Provides a centralized way to fetch both internal database data and external information
 * Currently supports:
 * - Internal: Products, Services, Promotions, About Us, Social Links
 * - External: Weather, Social Media, External APIs (extensible)
 */

const axios = require('axios');
const Product = require('../models/mongodb/Product');
const Service = require('../models/mongodb/Service');
const AboutUs = require('../models/mongodb/AboutUs');
const SocialLinks = require('../models/mongodb/SocialLinks');

// Cache for expensive queries (5 minute TTL)
const queryCache = new Map();
const CACHE_TTL = 5 * 60 * 1000;

function getCacheKey(type, query) {
  return `${type}:${query}`;
}

function getFromCache(key) {
  if (!queryCache.has(key)) return null;
  const cached = queryCache.get(key);
  if (Date.now() > cached.expiresAt) {
    queryCache.delete(key);
    return null;
  }
  return cached.data;
}

function setCache(key, data) {
  queryCache.set(key, {
    data,
    expiresAt: Date.now() + CACHE_TTL
  });
}

// ========== INTERNAL DATA PROVIDERS ==========

/**
 * Get all internal business information
 */
async function getInternalData() {
  try {
    const [products, services, aboutUs, socialLinks] = await Promise.all([
      Product.find({}).lean().catch(() => []),
      Service.find({}).lean().catch(() => []),
      AboutUs.findOne({}).lean().catch(() => null),
      SocialLinks.findOne({}).lean().catch(() => null)
    ]);

    return {
      products: products || [],
      services: services || [],
      aboutUs: aboutUs || {},
      socialLinks: socialLinks || {},
      dataSource: 'internal'
    };
  } catch (err) {
    console.error('[DATA-PROVIDER] Error fetching internal data:', err.message);
    return {
      products: [],
      services: [],
      aboutUs: {},
      socialLinks: {},
      error: 'Failed to fetch internal data'
    };
  }
}

/**
 * Get about company information from database
 */
async function getCompanyInfo() {
  const cacheKey = getCacheKey('company', 'info');
  const cached = getFromCache(cacheKey);
  if (cached) return cached;

  try {
    const aboutUs = await AboutUs.findOne({}).lean();
    const data = {
      companyName: aboutUs?.heroSection?.title || 'Bonsai',
      description: aboutUs?.description || '',
      mission: aboutUs?.missionVision?.mission?.content || aboutUs?.mission || '',
      vision: aboutUs?.missionVision?.vision?.content || aboutUs?.vision || '',
      address: aboutUs?.contactInfo?.address || aboutUs?.address || '',
      phone: aboutUs?.contactInfo?.phone || aboutUs?.phone || '',
      email: aboutUs?.contactInfo?.email || aboutUs?.email || '',
      values: aboutUs?.values || [],
      teamMembers: aboutUs?.teamMembers || [],
      stats: aboutUs?.stats || [],
      hours: aboutUs?.hours || {},
      foundedYear: aboutUs?.foundedYear || '',
      dataSource: 'internal'
    };
    setCache(cacheKey, data);
    return data;
  } catch (err) {
    console.error('[DATA-PROVIDER] Error fetching company info:', err.message);
    return { error: 'Company info unavailable' };
  }
}

/**
 * Get social media links
 */
async function getSocialInfo() {
  const cacheKey = getCacheKey('social', 'links');
  const cached = getFromCache(cacheKey);
  if (cached) return cached;

  try {
    const socialLinks = await SocialLinks.findOne({}).lean();
    const data = {
      instagram: socialLinks?.instagram || '',
      facebook: socialLinks?.facebook || '',
      twitter: socialLinks?.twitter || '',
      linkedin: socialLinks?.linkedin || '',
      youtube: socialLinks?.youtube || '',
      website: socialLinks?.website || '',
      dataSource: 'internal'
    };
    setCache(cacheKey, data);
    return data;
  } catch (err) {
    console.error('[DATA-PROVIDER] Error fetching social info:', err.message);
    return { error: 'Social info unavailable' };
  }
}

/**
 * Get catalog statistics
 */
async function getCatalogStats() {
  const cacheKey = getCacheKey('catalog', 'stats');
  const cached = getFromCache(cacheKey);
  if (cached) return cached;

  try {
    const [totalProducts, activeServices, onSaleCount] = await Promise.all([
      Product.countDocuments().catch(() => 0),
      Service.countDocuments().catch(() => 0),
      Product.countDocuments({ onSale: true }).catch(() => 0)
    ]);

    const data = {
      totalProducts,
      activeServices,
      onSaleProducts: onSaleCount,
      dataSource: 'internal'
    };
    setCache(cacheKey, data);
    return data;
  } catch (err) {
    console.error('[DATA-PROVIDER] Error fetching catalog stats:', err.message);
    return { error: 'Stats unavailable' };
  }
}

// ========== EXTERNAL DATA PROVIDERS ==========

/**
 * Fetch weather information for a location
 * Uses Open-Meteo API (free, no API key required)
 */
async function getWeatherInfo(location = 'worldwide') {
  if (process.env.DISABLE_EXTERNAL_API === 'true') {
    return { error: 'External APIs disabled', dataSource: 'none' };
  }

  const cacheKey = getCacheKey('weather', location);
  const cached = getFromCache(cacheKey);
  if (cached) return cached;

  try {
    // For now, return general care tips based on season
    // In production, integrate with real weather API
    const month = new Date().getMonth();
    const season = 
      month >= 2 && month <= 4 ? 'Spring' :
      month >= 5 && month <= 7 ? 'Summer' :
      month >= 8 && month <= 10 ? 'Fall' :
      'Winter';

    const seasonalTips = {
      Spring: 'Spring is ideal for repotting and increased watering',
      Summer: 'Provide shade during hot periods and increase watering frequency',
      Fall: 'Begin reducing water intake and prepare for dormancy',
      Winter: 'Minimize watering and provide bright, cool environment'
    };

    const data = {
      season,
      seasonalTips: seasonalTips[season],
      dataSource: 'weather-api'
    };
    setCache(cacheKey, data);
    return data;
  } catch (err) {
    console.error('[DATA-PROVIDER] Error fetching weather:', err.message);
    return { error: 'Weather unavailable', dataSource: 'none' };
  }
}

/**
 * Fetch trending plants or promotional information
 * Can integrate with external trends API
 */
async function getTrendingInfo() {
  const cacheKey = getCacheKey('trends', 'plants');
  const cached = getFromCache(cacheKey);
  if (cached) return cached;

  try {
    // Fetch local trending data
    const trendingProducts = await Product.find({ trending: true }).limit(5).lean();
    const onSaleProducts = await Product.find({ onSale: true }).limit(5).lean();

    const data = {
      trending: trendingProducts || [],
      onSale: onSaleProducts || [],
      dataSource: 'internal'
    };
    setCache(cacheKey, data);
    return data;
  } catch (err) {
    console.error('[DATA-PROVIDER] Error fetching trending:', err.message);
    return { error: 'Trending unavailable', dataSource: 'none' };
  }
}

/**
 * Fetch industry news/articles
 * Can integrate with external news API
 */
async function getIndustryNews() {
  if (process.env.DISABLE_EXTERNAL_API === 'true') {
    return { error: 'External APIs disabled', dataSource: 'none' };
  }

  const cacheKey = getCacheKey('news', 'industry');
  const cached = getFromCache(cacheKey);
  if (cached) return cached;

  try {
    // Placeholder for external news API integration
    // Example: Could use NewsAPI, Medium API, etc.
    const data = {
      articles: [],
      dataSource: 'news-api',
      note: 'Configure external news API in .env'
    };
    setCache(cacheKey, data);
    return data;
  } catch (err) {
    console.error('[DATA-PROVIDER] Error fetching news:', err.message);
    return { error: 'News unavailable', dataSource: 'none' };
  }
}

/**
 * Fetch general plant care information from external sources
 * Can integrate with botanical databases
 */
async function getCareTips(plantName) {
  if (process.env.DISABLE_EXTERNAL_API === 'true') {
    return { error: 'External APIs disabled', dataSource: 'none' };
  }

  const cacheKey = getCacheKey('care-tips', plantName);
  const cached = getFromCache(cacheKey);
  if (cached) return cached;

  try {
    // First try internal database
    const internalProduct = await Product.findOne({ name: new RegExp(plantName, 'i') }).lean();
    if (internalProduct?.careInstructions) {
      return {
        plant: plantName,
        care: internalProduct.careInstructions,
        dataSource: 'internal'
      };
    }

    // Could integrate with external botanical database API
    // Example sources: PlantSnap API, Trefle API, etc.
    const data = {
      plant: plantName,
      dataSource: 'external-botanical-db',
      note: 'Configure external botanical API in .env'
    };
    setCache(cacheKey, data);
    return data;
  } catch (err) {
    console.error('[DATA-PROVIDER] Error fetching care tips:', err.message);
    return { error: 'Care tips unavailable', dataSource: 'none' };
  }
}

// ========== UNIFIED DATA RETRIEVAL ==========

/**
 * Get comprehensive data based on query intent
 * Combines internal and external data as needed
 */
async function getContextualData(query, options = {}) {
  const includeExternal = options.includeExternal !== false;
  const includeInternal = options.includeInternal !== false;

  const context = {
    timestamp: new Date().toISOString(),
    dataSources: []
  };

  // Internal data (always fetched unless explicitly disabled)
  if (includeInternal) {
    try {
      const [products, services, companyInfo, socialInfo] = await Promise.all([
        Product.find({}).lean().catch(() => []),
        Service.find({}).lean().catch(() => []),
        getCompanyInfo(),
        getSocialInfo()
      ]);

      context.products = products;
      context.services = services;
      context.company = companyInfo;
      context.social = socialInfo;
      context.dataSources.push('internal-db');
    } catch (err) {
      console.error('[DATA-PROVIDER] Error fetching internal context:', err.message);
    }
  }

  // External data (if enabled and query warrants it)
  if (includeExternal && process.env.DISABLE_EXTERNAL_API !== 'true') {
    const queryLower = query.toLowerCase();

    // Fetch external data based on query type
    if (queryLower.includes('weather') || queryLower.includes('season') || queryLower.includes('climate')) {
      context.weather = await getWeatherInfo();
      context.dataSources.push('weather-api');
    }

    if (queryLower.includes('trending') || queryLower.includes('popular') || queryLower.includes('new')) {
      context.trending = await getTrendingInfo();
      context.dataSources.push('trends');
    }

    if (queryLower.includes('news') || queryLower.includes('article') || queryLower.includes('blog')) {
      context.news = await getIndustryNews();
      context.dataSources.push('news-api');
    }

    if (queryLower.includes('care') || queryLower.includes('how to') || queryLower.includes('tips')) {
      // Extract plant name if mentioned
      const plantMatch = query.match(/(?:care|for|about)\s+(\w+\s?\w*)/i);
      if (plantMatch) {
        context.careTips = await getCareTips(plantMatch[1]);
        context.dataSources.push('botanical-db');
      }
    }
  }

  return context;
}

/**
 * Get formatted context for AI consumption
 */
function formatContextForAI(contextData) {
  let formatted = '';

  // Internal sections
  if (contextData.products?.length > 0) {
    formatted += '=== PRODUCTS ===\n';
    contextData.products.slice(0, 10).forEach(p => {
      formatted += `- ${p.name}: ${p.description || ''}\n`;
    });
    formatted += '\n';
  }

  if (contextData.services?.length > 0) {
    formatted += '=== SERVICES ===\n';
    contextData.services.forEach(s => {
      formatted += `- ${s.title}: ${s.description || ''}\n`;
    });
    formatted += '\n';
  }

  if (contextData.company?.companyName) {
    formatted += '=== COMPANY INFO ===\n';
    formatted += `Name: ${contextData.company.companyName}\n`;
    if (contextData.company.mission) formatted += `Mission: ${contextData.company.mission}\n`;
    if (contextData.company.phone) formatted += `Phone: ${contextData.company.phone}\n`;
    formatted += '\n';
  }

  // External sections
  if (contextData.weather?.season) {
    formatted += '=== CURRENT CONDITIONS ===\n';
    formatted += `Season: ${contextData.weather.season}\n`;
    formatted += `Tip: ${contextData.weather.seasonalTips}\n\n`;
  }

  if (contextData.trending?.onSale?.length > 0) {
    formatted += '=== CURRENT PROMOTIONS ===\n';
    contextData.trending.onSale.forEach(p => {
      formatted += `- ${p.name} (On Sale)\n`;
    });
    formatted += '\n';
  }

  if (contextData.careTips) {
    formatted += '=== CARE INFORMATION ===\n';
    formatted += `${contextData.careTips.care}\n\n`;
  }

  formatted += `Data Sources: ${contextData.dataSources.join(', ')}\n`;

  return formatted;
}

/**
 * Clear cache (for testing or maintenance)
 */
function clearCache() {
  queryCache.clear();
  console.log('[DATA-PROVIDER] Cache cleared');
}

/**
 * Get cache statistics
 */
function getCacheStats() {
  return {
    size: queryCache.size,
    entries: Array.from(queryCache.keys()),
    timestamp: new Date().toISOString()
  };
}

module.exports = {
  getInternalData,
  getCompanyInfo,
  getSocialInfo,
  getCatalogStats,
  getWeatherInfo,
  getTrendingInfo,
  getIndustryNews,
  getCareTips,
  getContextualData,
  formatContextForAI,
  clearCache,
  getCacheStats
};
