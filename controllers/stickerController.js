const cloudinary = require('cloudinary').v2;
require('dotenv').config(); 


cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const getStickers = async (req, res) => {
  try {
   
    const data = await cloudinary.search
      .expression('asset_folder:stickers/*')
      .max_results(500)
      .execute();

    const resources = data.resources || [];
    
    
    const categoriesMap = {};

    resources.forEach((item) => {
      // 2. Parse asset_folder to extract category (e.g. "stickers/happy")
      const parts = item.asset_folder ? item.asset_folder.split('/') : [];
      
      // If the asset is in a subfolder like stickers/happy, parts will be ['stickers', 'happy']
      if (parts.length >= 2) {
        const category = parts[1]; // 'happy', 'love', 'sad'
        const name = item.filename || item.display_name || item.public_id;
        const url = item.secure_url;

        if (!categoriesMap[category]) {
          categoriesMap[category] = [];
        }

        categoriesMap[category].push({
          name: name,
          url: url
        });
      }
    });

    // 3. Format the response exactly as requested
    const formattedResponse = Object.keys(categoriesMap).map((categoryName) => ({
      category: categoryName,
      stickers: categoriesMap[categoryName],
    }));

    res.status(200).json(formattedResponse);

  } catch (error) {
    console.error("Error fetching stickers from Cloudinary:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch stickers",
      error: error.message || error,
    });
  }
};

module.exports = {
  getStickers
};
