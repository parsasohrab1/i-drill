# CORS Fix Applied

## مشکل
Frontend روی پورت 3001 اجرا می‌شود اما backend آن را در allowed origins نداشت.

## راه‌حل
در حالت development، همیشه `localhost:3001` و سایر default origins به لیست CORS اضافه می‌شوند، حتی اگر متغیر محیطی `ALLOWED_ORIGINS` تنظیم شده باشد.

## راه‌اندازی مجدد
برای اعمال تغییرات، backend را restart کنید:

```powershell
cd "C:\Users\asus\Documents\companies\ithub\AI\products\clones\i drill\src\backend"
python start_server.py
```

## Default CORS Origins (Development)
- http://localhost:3000
- http://localhost:3001 ✅
- http://localhost:5173
- http://127.0.0.1:3000
- http://127.0.0.1:3001 ✅
- http://127.0.0.1:5173

## بررسی
بعد از restart، در لاگ backend باید این خط را ببینید:
```
🌐 CORS configured for origins: http://localhost:3000, http://localhost:3001, ...
```

