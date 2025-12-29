const express = require('express');
const axios = require('axios');
const router = express.Router();
const Product = require('../models/mongodb/Product');
const Promotion = require('../models/mongodb/Promotion');
const Service = require('../models/mongodb/Service');
const ChatbotInfo = require('../models/mongodb/ChatbotInfo');
const { formatPrice } = require('../utils/currency');
const { decryptText } = require('../utils/encryption');
const chatbotConfig = require('../config/chatbot');
const { chatLimiter } = require('../middleware/rateLimiter');
const dataProvider = require('../services/chatbotDataProvider');

// ========== SERVICE: Product Data Fetcher (Converted from TypeScript) ==========
/**
 * Fetch all public products with complete information
 * Including: name, description, price, careInstructions, size, features, images, etc.
 */
async function getPublicProducts() {
  try {
    const products = await Product.find({}).lean();
    return products.map((p) => ({
      name: p.name,
      description: p.description,
      price: p.price,
      originalPrice: p.originalPrice,
      stock: p.stock,
      status: p.status,
      featured: p.featured,
      newArrival: p.newArrival,
      onSale: p.onSale,
      age: p.age,
      plantSize: p.plantSize,
      careInstructions: p.careInstructions,
      features: p.features || [],
      colors: p.colors || [],
      size: p.size || [],
      sizeOptions: p.sizeOptions || [],
      images: (p.images || []).map((img) => ({
        url: img.url,
        alt: img.alt,
        title: img.title,
        sourceType: img.sourceType,
        cloudinaryPublicId: img.cloudinaryPublicId,
        thumbnail: img.thumbnail,
        order: img.order,
      })),
      primaryImageIndex: p.primaryImageIndex,
      image_url: p.image_url ? '[image data]' : undefined,
      badges: p.badges || [],
      notification: p.notification && p.notification.active ? {
        message: p.notification.message,
        type: p.notification.type,
        active: p.notification.active
      } : undefined
    }));
  } catch (err) {
    console.error('[CHAT SERVICE] Error fetching public products:', err.message);
    return [];
  }
}

/**
 * Search products by name with complete information
 */
async function getPublicProductByName(name) {
  try {
    const doc = await Product.findOne({ name }).lean();
    if (!doc) return null;

    return {
      name: doc.name,
      description: doc.description,
      price: doc.price,
      originalPrice: doc.originalPrice,
      stock: doc.stock,
      status: doc.status,
      featured: doc.featured,
      newArrival: doc.newArrival,
      onSale: doc.onSale,
      age: doc.age,
      plantSize: doc.plantSize,
      careInstructions: doc.careInstructions,
      features: doc.features || [],
      colors: doc.colors || [],
      size: doc.size || [],
      sizeOptions: doc.sizeOptions || [],
      images: (doc.images || []).map((img) => ({
        url: img.url,
        alt: img.alt,
        title: img.title,
        sourceType: img.sourceType,
        cloudinaryPublicId: img.cloudinaryPublicId,
        thumbnail: img.thumbnail,
        order: img.order,
      })),
      primaryImageIndex: doc.primaryImageIndex,
      image_url: doc.image_url ? '[image data]' : undefined,
      badges: doc.badges || [],
      notification: doc.notification && doc.notification.active ? {
        message: doc.notification.message,
        type: doc.notification.type,
        active: doc.notification.active
      } : undefined
    };
  } catch (err) {
    console.error('[CHAT SERVICE] Error fetching product by name:', err.message);
    return null;
  }
}

/**
 * Search products by query (regex search)
 */
async function searchProducts(query, limit = 6) {
  try {
    if (!query || !query.trim()) {
      return [];
    }

    const q = String(query).trim();
    const products = await Product.find({
      $or: [
        { name: { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } },
        { careInstructions: { $regex: q, $options: 'i' } },
        { features: { $regex: q, $options: 'i' } },
        { badges: { $regex: q, $options: 'i' } },
      ],
    })
      .limit(limit)
      .lean();

    return products.map((p) => ({
      name: p.name,
      description: p.description,
      price: p.price,
      originalPrice: p.originalPrice,
      stock: p.stock,
      status: p.status,
      featured: p.featured,
      newArrival: p.newArrival,
      onSale: p.onSale,
      age: p.age,
      plantSize: p.plantSize,
      careInstructions: p.careInstructions,
      features: p.features || [],
      colors: p.colors || [],
      size: p.size || [],
      sizeOptions: p.sizeOptions || [],
      images: (p.images || []).map((img) => ({
        url: img.url,
        alt: img.alt,
        title: img.title,
        sourceType: img.sourceType,
        cloudinaryPublicId: img.cloudinaryPublicId,
        thumbnail: img.thumbnail,
        order: img.order,
      })),
      primaryImageIndex: p.primaryImageIndex,
      image_url: p.image_url ? '[image data]' : undefined,
      badges: p.badges || [],
      notification: p.notification && p.notification.active ? {
        message: p.notification.message,
        type: p.notification.type,
        active: p.notification.active
      } : undefined
    }));
  } catch (err) {
    console.error('[CHAT SERVICE] Error searching products:', err.message);
    return [];
  }
}

/**
 * Get public services with complete information
 */
async function getPublicServices() {
  try {
    const services = await Service.find({ is_visible: true }).lean();
    return services.map((s) => ({
      title: s.title,
      description: s.description,
      icon_url: s.icon_url,
      image_url: s.image_url,
      order: s.order,
    }));
  } catch (err) {
    console.error('[CHAT SERVICE] Error fetching public services:', err.message);
    return [];
  }
}

/**
 * Format product for chat display with all details
 */
function formatProductForChat(product) {
  let details = `${product.name}`;

  if (product.price) {
    details += ` - ${formatPrice(product.price)}`;
  }

  if (product.originalPrice && product.originalPrice !== product.price) {
    details += ` (was ${formatPrice(product.originalPrice)})`;
  }

  if (product.notification && product.notification.active && product.notification.message) {
    const notificationIcon = {
      'offer': '🎁',
      'discount': '🏷️',
      'warning': '⚠️',
      'info': 'ℹ️'
    }[product.notification.type] || 'ℹ️';
    details += `\n  📢 ${notificationIcon} Promotion: ${product.notification.message}`;
  }

  if (product.description) {
    details += `\n  Description: ${product.description}`;
  }

  if (product.careInstructions) {
    details += `\n  Care Instructions: ${product.careInstructions}`;
  }

  if (product.plantSize) {
    details += `\n  Plant Size: ${product.plantSize}cm`;
  }

  if (product.features && product.features.length > 0) {
    details += `\n  Features: ${product.features.join(', ')}`;
  }

  if (product.size && product.size.length > 0) {
    details += `\n  Available Sizes: ${product.size.join(', ')}`;
  }

  if (product.colors && product.colors.length > 0) {
    details += `\n  Available Colors: ${product.colors.join(', ')}`;
  }

  if (product.stock !== undefined) {
    const stockStatus =
      product.stock > 0 ? `${product.stock} in stock` : 'Out of stock';
    details += `\n  Stock: ${stockStatus}`;
  }

  return details;
}

/**
 * Fetch active chatbot instructions set by administrator
 * Returns the decrypted prompt/instructions or null if none are active
 */
async function getActiveChatbotInstructions() {
  try {
    const activeChatbot = await ChatbotInfo.findOne({ isActive: true }).lean();
    if (!activeChatbot) {
      console.log('[CHAT] No active chatbot instructions found');
      return null;
    }
    
    const decryptedPrompt = decryptText(activeChatbot.promptEncrypted);
    console.log('[CHAT] Active chatbot instructions loaded:', activeChatbot.title);
    return {
      title: activeChatbot.title,
      prompt: decryptedPrompt,
      tone: activeChatbot.tone,
      description: activeChatbot.description
    };
  } catch (err) {
    console.error('[CHAT] Error fetching active chatbot instructions:', err.message);
    return null;
  }
}

// ========== END SERVICE DEFINITIONS ==========

// Helper function to call OpenRouter API (DeepSeek via OpenRouter)
async function callDeepSeekAPI(message, fullContext, chatbotInstructions = null) {
  try {
    const apiKey = process.env.OPENROUTER_API_KEY;
    const apiUrl = process.env.OPENROUTER_API_URL;

    if (!apiKey || !apiUrl) {
      console.log('[CHAT] OpenRouter API credentials not configured, using fallback response');
      return null;
    }

    // Get AI configuration (from instruction-specific config or global defaults)
    const aiConfig = chatbotConfig.getInstructionConfig(chatbotInstructions?.aiConfig);
    
    // Truncate context if needed
    const truncatedContext = chatbotConfig.truncateContext(fullContext);

    // Build the system prompt with base instructions and admin-configured instructions
    // Prompt behavior depends on ALLOW_EXTERNAL_KNOWLEDGE setting
    let systemPrompt = `You are a helpful customer service chatbot for Bonsai, an e-commerce plant store.
  You have access to the following authoritative facts about Bonsai products and services:
  ${truncatedContext}`;

    if (chatbotConfig.ALLOW_EXTERNAL_KNOWLEDGE) {
      // Allow DeepSeek to use its own knowledge for questions beyond platform scope
      systemPrompt += `

  RESPONSE STRATEGY:
  1. For questions about Bonsai products/services: Use ONLY the facts provided above
  2. For general gardening/plant care questions: You may use your own knowledge
  3. For questions about business operations, company history, or general topics: You may use your own knowledge
  
  When answering:
  - Prioritize Bonsai platform information when available
  - If Bonsai info is insufficient, supplement with your general knowledge
  - Always be honest about what comes from Bonsai vs. general knowledge
  - If uncertain about general knowledge, acknowledge the uncertainty
  - For numeric calculations about Bonsai prices/promotions, compute using provided data`;
    } else {
      // Restrict to platform data only (original strict mode)
      systemPrompt += `

  IMPORTANT: Use ONLY the facts provided above. Do NOT use external knowledge.
  
  When answering:
  - Answer ONLY using the facts listed above
  - If information is not in the provided context, say "I don't have that information available"
  - Never invent or assume information beyond what is provided
  - If the user asks about services offered by Bonsai, refer to the SERVICES section above
  - For numeric calculations about Bonsai, compute using the provided prices and promotions`;
    }

    systemPrompt += `

  Keep responses concise (1-3 sentences) and helpful.`;

    // Append admin-configured instructions if available and enabled
    if (chatbotInstructions && chatbotInstructions.prompt && aiConfig.enabled) {
      systemPrompt += `

  ---- ADDITIONAL COMMUNICATION GUIDELINES (Set by Administrator) ----
  Title: ${chatbotInstructions.title}
  Tone: ${chatbotInstructions.tone}
  ${chatbotInstructions.description ? `Description: ${chatbotInstructions.description}` : ''}
  
  Instructions:
  ${chatbotInstructions.prompt}
  ----`;
      console.log('[CHAT] Using admin-configured chatbot instructions:', chatbotInstructions.title);
    }

    if (chatbotConfig.DEBUG_MODE) {
      console.log('[CHAT] AI Configuration:', {
        model: aiConfig.model,
        temperature: aiConfig.temperature,
        maxTokens: aiConfig.maxTokens,
        contextLength: truncatedContext.length,
        instructionsApplied: !!chatbotInstructions?.prompt
      });
    }

    console.log('[CHAT] Calling OpenRouter API...');
    
    const response = await axios.post(
      apiUrl,
      {
        model: aiConfig.model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: message }
        ],
        temperature: aiConfig.temperature,
        max_tokens: aiConfig.maxTokens
      },
      {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'http://localhost:3001',
          'X-Title': 'Bonsai Chatbot'
        },
        timeout: aiConfig.timeout
      }
    );

    const aiResponse = response.data?.choices?.[0]?.message?.content;
    
    if (!chatbotConfig.validateResponse(aiResponse)) {
      console.warn('[CHAT] Invalid response format from OpenRouter API');
      return null;
    }
    
    console.log('[CHAT] OpenRouter response received successfully');
    return aiResponse;
  } catch (err) {
    console.error('[CHAT] OpenRouter API error:', err.message);
    if (err.response?.status === 401) {
      console.error('[CHAT] Authentication failed - check your API key');
    } else if (err.response?.status === 429) {
      console.error('[CHAT] Rate limit exceeded on OpenRouter API');
    } else if (err.code === 'ECONNABORTED') {
      console.error('[CHAT] Request timeout - API took too long to respond');
    }
    return null; // Fall back to database response
  }
}

// Chat query endpoint - searches products and uses DeepSeek for intelligent responses
// Rate limited: 30 requests per 15 minutes per IP address
// Fetches both internal database and external information
router.post('/query', chatLimiter, async (req, res) => {
  try {
    const { message, sessionId, includeExternalData = true } = req.body || {};
    if (!message || !String(message).trim()) {
      return res.status(400).json({ message: 'message is required' });
    }

    const q = String(message).trim().toLowerCase();
    console.log(`[CHAT] Query received: "${q}"`);

    // Fetch comprehensive data (internal + external)
    const comprehensiveData = await dataProvider.getContextualData(q, {
      includeExternal: includeExternalData !== false,
      includeInternal: true
    });

    // Extract data from provider
    const products = comprehensiveData.products || [];
    const services = comprehensiveData.services || [];
    const totalProductCount = products.length;

    console.log(`[CHAT] Data sources: ${comprehensiveData.dataSources.join(', ')}`);
    console.log(`[CHAT] Found ${products.length} products, ${services.length} services`);

    // Build product context (internal data)
    const productContext =
      products.length > 0
        ? products
            .map((p) => formatProductForChat(p))
            .join('\n\n')
        : `We have products available. Popular categories include indoor plants, outdoor plants, bonsai trees, and succulents.`;

    // Build services context (internal data)
    const servicesContext =
      services.length > 0
        ? 'SERVICES:\n' +
          services.map((s) => `- ${s.title}: ${s.description}`).join('\n')
        : 'No services information available.';

    // Build external data context if available
    let externalContext = '';
    if (comprehensiveData.weather) {
      externalContext += `WEATHER & SEASONAL INFO:\n${comprehensiveData.weather.seasonalTips}\n\n`;
    }
    if (comprehensiveData.company) {
      externalContext += `ABOUT US & COMPANY INFO:\n`;
      if (comprehensiveData.company.companyName) externalContext += `Company Name: ${comprehensiveData.company.companyName}\n`;
      if (comprehensiveData.company.mission) externalContext += `Mission: ${comprehensiveData.company.mission}\n`;
      if (comprehensiveData.company.vision) externalContext += `Vision: ${comprehensiveData.company.vision}\n`;
      if (comprehensiveData.company.description) externalContext += `Description: ${comprehensiveData.company.description}\n`;
      
      if (comprehensiveData.company.values && comprehensiveData.company.values.length > 0) {
        externalContext += `Core Values:\n`;
        comprehensiveData.company.values.forEach(v => {
          externalContext += `  - ${v.title}: ${v.description}\n`;
        });
      }
      
      if (comprehensiveData.company.teamMembers && comprehensiveData.company.teamMembers.length > 0) {
        externalContext += `Team Members:\n`;
        comprehensiveData.company.teamMembers.forEach(m => {
          externalContext += `  - ${m.name}: ${m.role}${m.bio ? ' - ' + m.bio : ''}\n`;
        });
      }
      
      if (comprehensiveData.company.stats && comprehensiveData.company.stats.length > 0) {
        externalContext += `Key Statistics:\n`;
        comprehensiveData.company.stats.forEach(s => {
          externalContext += `  - ${s.number} ${s.label}\n`;
        });
      }
      
      if (comprehensiveData.company.phone || comprehensiveData.company.email || comprehensiveData.company.address) {
        externalContext += `Contact Information:\n`;
        if (comprehensiveData.company.phone) externalContext += `  Phone: ${comprehensiveData.company.phone}\n`;
        if (comprehensiveData.company.email) externalContext += `  Email: ${comprehensiveData.company.email}\n`;
        if (comprehensiveData.company.address) externalContext += `  Address: ${comprehensiveData.company.address}\n`;
      }
      externalContext += '\n';
    }
    if (comprehensiveData.social && (comprehensiveData.social.instagram || comprehensiveData.social.facebook || comprehensiveData.social.twitter || comprehensiveData.social.linkedin || comprehensiveData.social.youtube || comprehensiveData.social.website)) {
      externalContext += `SOCIAL MEDIA & CONTACT:\n`;
      if (comprehensiveData.social.instagram) externalContext += `Instagram: ${comprehensiveData.social.instagram}\n`;
      if (comprehensiveData.social.facebook) externalContext += `Facebook: ${comprehensiveData.social.facebook}\n`;
      if (comprehensiveData.social.twitter) externalContext += `Twitter: ${comprehensiveData.social.twitter}\n`;
      if (comprehensiveData.social.linkedin) externalContext += `LinkedIn: ${comprehensiveData.social.linkedin}\n`;
      if (comprehensiveData.social.youtube) externalContext += `YouTube: ${comprehensiveData.social.youtube}\n`;
      if (comprehensiveData.social.website) externalContext += `Website: ${comprehensiveData.social.website}\n`;
      externalContext += '\n';
    }
    if (comprehensiveData.trending?.onSale?.length > 0) {
      externalContext += `CURRENT PROMOTIONS:\n${comprehensiveData.trending.onSale.map(p => `- ${p.name}`).join('\n')}\n\n`;
    }
    if (comprehensiveData.careTips) {
      externalContext += `CARE INFORMATION:\n${comprehensiveData.careTips.care}\n\n`;
    }

    // Combine all context: internal + external
    const combinedContext = `PRODUCTS:\n${productContext}\n\n${servicesContext}\n\n${externalContext}`;

    // Fetch active chatbot instructions set by administrator
    const chatbotInstructions = await getActiveChatbotInstructions();

    // Try to get AI response from DeepSeek (pass products + services + external context)
    // If the user asks about savings, compute it server-side for deterministic results
    const savingsKeywords = [
      'saving',
      'savings',
      'how much will i save',
      'what will i save',
      'save',
      'discount',
    ];
    const servicesKeywords = [
      'service',
      'services',
      'offer',
      'offerings',
      'what do you offer',
      'what do you provide',
      'help',
      'support',
      'assist',
    ];
    const careKeywords = [
      'care',
      'instructions',
      'how to care',
      'care for',
      'maintain',
      'maintenance',
      'water',
      'light',
      'humidity',
      'temperature',
    ];
    const socialKeywords = [
      'social',
      'instagram',
      'facebook',
      'twitter',
      'youtube',
      'linkedin',
      'follow',
      'connect',
      'links',
      'media',
    ];
    const aboutUsKeywords = [
      'about',
      'who are you',
      'about us',
      'company',
      'mission',
      'vision',
      'team',
      'history',
      'founded',
      'contact',
      'address',
      'phone',
      'values',
    ];

    const wantsSavings = savingsKeywords.some((k) => q.includes(k));
    const wantsServices = servicesKeywords.some((k) => q.includes(k));
    const wantsCare = careKeywords.some((k) => q.includes(k));
    const wantsSocial = socialKeywords.some((k) => q.includes(k));
    const wantsAboutUs = aboutUsKeywords.some((k) => q.includes(k));

    console.log('[CHAT] Query classification:', { wantsSocial, wantsServices, wantsCare, wantsSavings, wantsAboutUs });
    console.log('[CHAT] Social data available:', !!comprehensiveData.social);
    console.log('[CHAT] Company data available:', !!comprehensiveData.company);

    let answer = null;

    // Handle social links queries (use direct handler for social links)
    if (wantsSocial && comprehensiveData.social) {
      const socialLinks = comprehensiveData.social;
      const availableLinks = [];
      
      if (socialLinks.instagram) availableLinks.push(`Instagram: ${socialLinks.instagram}`);
      if (socialLinks.facebook) availableLinks.push(`Facebook: ${socialLinks.facebook}`);
      if (socialLinks.twitter) availableLinks.push(`Twitter: ${socialLinks.twitter}`);
      if (socialLinks.youtube) availableLinks.push(`YouTube: ${socialLinks.youtube}`);
      if (socialLinks.linkedin) availableLinks.push(`LinkedIn: ${socialLinks.linkedin}`);
      if (socialLinks.website) availableLinks.push(`Website: ${socialLinks.website}`);
      
      console.log('[CHAT] Social links handler triggered. Available links:', availableLinks);
      
      if (availableLinks.length > 0) {
        answer = `You can connect with us on:\n${availableLinks.join('\n')}`;
      } else {
        answer = 'I don\'t have our social media links available at the moment. Please try again later.';
      }
    }
    // Handle savings queries
    else if (wantsSavings) {
      const matched = products.find((p) =>
        q.includes(String(p.name).toLowerCase())
      );
      if (matched) {
        // Check if the product has an active promotion notification
        if (matched.notification && matched.notification.active && matched.notification.message) {
          answer = `The ${matched.name} is priced at ${formatPrice(matched.price)}. ${matched.notification.message}`;
        } else {
          answer = `The ${matched.name} is priced at ${formatPrice(matched.price)}.`;
        }
      } else {
        answer = await callDeepSeekAPI(message, combinedContext, chatbotInstructions);
      }
    }
    // Handle service queries
    else if (wantsServices && services.length > 0) {
      const servicesList = services
        .map((s) => `${s.title}: ${s.description}`)
        .join('\n- ');
      answer = `We offer the following services:\n- ${servicesList}`;
    }
    // Handle care instruction queries
    else if (wantsCare) {
      const matched = products.find((p) =>
        q.includes(String(p.name).toLowerCase())
      );
      if (matched && matched.careInstructions) {
        answer = `Care instructions for ${matched.name}: ${matched.careInstructions}`;
      } else {
        answer = await callDeepSeekAPI(message, combinedContext, chatbotInstructions);
      }
    } else {
      answer = await callDeepSeekAPI(message, combinedContext, chatbotInstructions);
    }

    // Fallback to database-driven response if DeepSeek fails
    if (!answer) {
      console.log('[CHAT] Using fallback database response');
      // Check if user asked about services
      if (wantsServices && services.length > 0) {
        const servicesList = services
          .map((s) => `${s.title}: ${s.description}`)
          .join('\n- ');
        answer = `We offer the following services:\n- ${servicesList}`;
      } else if (totalProductCount === 0) {
        answer = 'Our catalog is currently being set up. Please check back soon!';
      } else if (
        q.includes('how many') ||
        q.includes('total') ||
        q.includes('count')
      ) {
        answer = `We have ${totalProductCount} products available in our catalog.`;
        if (products.length > 0) {
          answer += ` Here are some of our products: ${products
            .map((p) => p.name)
            .join(', ')}.`;
        }
      } else if (products.length > 0) {
        answer =
          `I found ${products.length} product(s) matching your query. Here are the details:\n\n` +
          products.map((p) => formatProductForChat(p)).join('\n\n');
      } else {
        answer = `I didn't find specific matches for "${q}", but we have ${totalProductCount} total products. Try asking about specific plant types, prices, care instructions, or our promotions!`;
      }
    }

    // Format product response (including notification if available)
    const formattedProducts = products.map((p) => ({
      id: p._id,
      name: p.name,
      price: p.price,
      originalPrice: p.originalPrice || null,
      stock: p.stock,
      description: p.description,
      careInstructions: p.careInstructions,
      plantSize: p.plantSize,
      features: p.features || [],
      colors: p.colors || [],
      size: p.size || [],
      sizeOptions: p.sizeOptions || [],
      badges: p.badges || [],
      images: p.images || [],
      notification: p.notification && p.notification.active ? {
        type: p.notification.type || 'info',
        message: p.notification.message,
        active: true
      } : null
    }));

    // Format services response
    const formattedServices = services.map((s) => ({
      title: s.title,
      description: s.description,
      icon_url: s.icon_url,
      image_url: s.image_url,
    }));

    console.log(
      `[CHAT] Sending response: ${answer.substring(0, 50)}...`
    );

    return res.json({
      answer,
      products: formattedProducts,
      services: formattedServices,
      meta: {
        source: 'deepseek-with-fallback',
        sessionId: sessionId || null,
        timestamp: new Date().toISOString(),
        totalProductsInCatalog: totalProductCount,
      },
    });
  } catch (err) {
    console.error('[CHAT] Unhandled error:', err.message, err.stack);
    res.status(500).json({
      message: 'Failed to process query',
      error: process.env.NODE_ENV === 'development' ? err.message : undefined,
    });
  }
});

module.exports = router;
