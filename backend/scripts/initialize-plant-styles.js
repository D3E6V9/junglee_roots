const PlantStyle = require('../models/mongodb/PlantStyle');

const defaultPlantStyles = [
  { displayName: 'Formal Upright', description: 'Formal Upright (Chokkan)' },
  { displayName: 'Informal Upright', description: 'Informal Upright (Moyogi)' },
  { displayName: 'Slanting', description: 'Slanting (Shakan)' },
  { displayName: 'Semi-cascade', description: 'Semi-cascade (Han-kengai)' },
  { displayName: 'Cascade', description: 'Cascade (Kengai)' },
  { displayName: 'Literati', description: 'Literati (Bunjin)' },
  { displayName: 'Forest', description: 'Forest Planting (Yose-ue)' },
  { displayName: 'Rock-grown', description: 'Rock-grown (Seki-joju)' }
];

const initializePlantStyles = async () => {
  try {
    const existingCount = await PlantStyle.countDocuments();
    
    if (existingCount === 0) {
      console.log('Initializing plant styles...');
      
      const stylesToInsert = defaultPlantStyles.map(style => ({
        name: style.displayName.toLowerCase().trim(),
        displayName: style.displayName,
        description: style.description,
        isActive: true
      }));

      await PlantStyle.insertMany(stylesToInsert);
      console.log(`✓ Initialized ${stylesToInsert.length} plant styles`);
    } else {
      console.log(`✓ Plant styles already initialized (${existingCount} styles found)`);
    }
  } catch (error) {
    console.error('Error initializing plant styles:', error);
  }
};

module.exports = { initializePlantStyles };
