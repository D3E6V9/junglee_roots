const mongoose = require('mongoose');

const SocialLinksSchema = new mongoose.Schema(
  {
    instagram: {
      type: String,
      default: 'https://instagram.com'
    },
    facebook: {
      type: String,
      default: 'https://facebook.com'
    },
    youtube: {
      type: String,
      default: 'https://youtube.com'
    },
    linkedin: {
      type: String,
      default: 'https://linkedin.com'
    },
    tiktok: {
      type: String,
      default: 'https://tiktok.com'
    }
  },
  { timestamps: true }
);

// Ensure only one document exists (singleton pattern)
SocialLinksSchema.statics.getLinks = async function() {
  let links = await this.findOne({});
  if (!links) {
    links = await this.create({});
  }
  return links;
};

SocialLinksSchema.statics.updateLinks = async function(data) {
  let links = await this.findOne({});
  if (!links) {
    links = await this.create(data);
  } else {
    Object.assign(links, data);
    await links.save();
  }
  return links;
};

module.exports = mongoose.model('SocialLinks', SocialLinksSchema);
