const CLOUDINARY_CONFIG = {
    cloud_name: process.env.REACT_APP_CLOUDINARY_CLOUD_NAME || 'your_cloud_name',
    upload_preset: process.env.REACT_APP_CLOUDINARY_UPLOAD_PRESET || 'bonsai_images',
    api_key: process.env.REACT_APP_CLOUDINARY_API_KEY
};

export default CLOUDINARY_CONFIG;
