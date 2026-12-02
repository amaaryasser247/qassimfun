# qassim.study

React + Vite. الصور والفيديو في `public/media`، والنصوص في `src/config.js`.

```bash
npm install
npm run dev      # تجربة محلية
npm run build    # الناتج في dist/
```

## النشر على qassim.study
1. ارفع المشروع على GitHub.
2. على Vercel أو Netlify أو Cloudflare Pages: Import من GitHub (Framework: Vite، Build: `npm run build`، Output: `dist`).
3. من إعدادات الـ Project أضف الدومين `qassim.study`، وانسخ سجلات الـ DNS اللي يطلبها عند مزود الدومين.
