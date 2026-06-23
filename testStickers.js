require('dotenv').config();
const cloudinary = require('cloudinary').v2;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

async function test() {
  try {
    console.log("Cloud Name:", process.env.CLOUDINARY_CLOUD_NAME);

    // Test 1: Search with asset_folder (Dynamic Folders mode)
    console.log("\n--- Test 1: asset_folder:stickers/* ---");
    const data1 = await cloudinary.search
      .expression('asset_folder:stickers/*')
      .max_results(20)
      .execute();
    console.log("Results:", data1.total_count);
    if (data1.resources && data1.resources.length > 0) {
      data1.resources.slice(0, 3).forEach(r => {
        console.log("  public_id:", r.public_id, "| asset_folder:", r.asset_folder, "| url:", r.secure_url);
      });
    }

    // Test 2: Search with folder:stickers/happy (exact subfolder)
    console.log("\n--- Test 2: asset_folder=stickers/happy ---");
    const data2 = await cloudinary.search
      .expression('asset_folder=stickers/happy')
      .max_results(20)
      .execute();
    console.log("Results:", data2.total_count);
    if (data2.resources && data2.resources.length > 0) {
      data2.resources.slice(0, 3).forEach(r => {
        console.log("  public_id:", r.public_id, "| asset_folder:", r.asset_folder, "| url:", r.secure_url);
      });
    }

    // Test 3: resources_by_asset_folder API
    console.log("\n--- Test 3: resources_by_asset_folder('stickers/happy') ---");
    try {
      const data3 = await cloudinary.api.resources_by_asset_folder('stickers/happy', { max_results: 20 });
      console.log("Results:", data3.resources.length);
      if (data3.resources && data3.resources.length > 0) {
        data3.resources.slice(0, 3).forEach(r => {
          console.log("  public_id:", r.public_id, "| asset_folder:", r.asset_folder, "| url:", r.secure_url);
        });
      }
    } catch(e) {
      console.log("resources_by_asset_folder error:", e.message);
    }

    // Test 4: Check first random asset for asset_folder field
    console.log("\n--- Test 4: Check random asset's full metadata ---");
    const data4 = await cloudinary.search
      .expression('')
      .max_results(1)
      .execute();
    if (data4.resources && data4.resources.length > 0) {
      const r = data4.resources[0];
      console.log("  Keys:", Object.keys(r).join(', '));
      console.log("  public_id:", r.public_id);
      console.log("  folder:", r.folder);
      console.log("  asset_folder:", r.asset_folder);
    }

  } catch (err) {
    console.error("Error:", err.message || err);
  }
}

test();
