# Product image delivery

Uploads, ownership checks and original URLs stay in Supabase. Set up ImageKit with a Web Folder origin pointing to the public bucket base URL `<SUPABASE_URL>/storage/v1/object/public/kebbimart-images`. Associate that origin with a dedicated delivery endpoint. Keep automatic format selection enabled.

Set `NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT` on the Vercel preview to the public endpoint, for example `https://ik.imagekit.io/your_id/shop`. Never put a private key in this setting. Rebuild and compare the network response and dimensions for a thumbnail, a catalogue card and a large product image. Check original fallback with the endpoint disabled. Enable the same endpoint on production only after the preview images work.

The app requests widths of 200, 640 and 1200 pixels. Only known, public image paths pass through this helper. Local assets and temporary file previews keep their original source.
