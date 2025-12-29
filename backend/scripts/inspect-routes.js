const social = require('../routes/social-links');

console.log('Social-links router stack:');
if (social && social.stack) {
  social.stack.forEach((layer) => {
    if (layer.route && layer.route.path) {
      console.log(layer.route.stack.map(s => s.method.toUpperCase()).join(','), layer.route.path);
    } else if (layer.name === 'router') {
      console.log('Nested router layer');
    } else {
      console.log('Layer:', layer.name || layer);
    }
  });
} else {
  console.log('No stack available on social router');
}
