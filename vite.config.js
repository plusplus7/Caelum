// Protect existing working copies that still have the old Vite binary installed.
// Serving the repository root would expose legacy public assets.
throw new Error('Use npm run dev or npm run preview for the isolated atlas')
