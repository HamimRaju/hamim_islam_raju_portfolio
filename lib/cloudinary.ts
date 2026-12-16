import { v2 as cloudinary } from "cloudinary";

/* Cloudinary configured from .env
   (CLOUDINARY_CLOUD_NAME / CLOUDINARY_API_KEY / CLOUDINARY_API_SECRET).
   Server-side only — the secret key never reaches the browser because
   uploads go through /api/admin/upload. */
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

export { cloudinary };
